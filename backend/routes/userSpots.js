/**
 * routes/userSpots.js
 *
 * Parking spots shared by users, mounted at /api/spots in app.js:
 *   GET  /api/spots              approved shared spots (anyone can read)
 *   POST /api/spots              share a new spot (logged-in users only)
 *   POST /api/spots/:id/report   report a spot (logged-in users only)
 *
 * Every new spot goes through the automatic checks in services/spotModeration.js.
 * A spot that passes is approved and shown right away; one that doesn't is
 * hidden and waits for an admin (routes/admin.js). When REPORTS_TO_HIDE
 * different users report an approved spot, it is hidden and goes back to the
 * admin queue too.
 *
 * The JSON shape matches what frontend/src/features/userSpot/userSpotServices.js
 * reads: { spotID, name, location: { lat, lng }, price, hours, createdBy }.
 */
import express from 'express';
import pool from '../config/database.js';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  MAX_SPOTS_PER_DAY,
  REPORTS_TO_HIDE,
  countRecentSpots,
  reviewNewSpot,
} from '../services/spotModeration.js';

const router = express.Router();

const MAX_NAME = 100;
const MAX_HOURS = 100;
const MAX_PRICE = 10000;
const MAX_REPORT_REASON = 500;

/**
 * Checks a spot sent by the browser. Never trust it: anyone can change it.
 * @returns {{ spot: object } | { error: string }}
 */
export function validateSpot(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Spot details are required' };
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name === '' || name.length > MAX_NAME) {
    return { error: `Name is required (${MAX_NAME} characters or fewer)` };
  }

  const lat = body.location?.lat;
  const lng = body.location?.lng;
  const validLocation =
    typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180;
  if (!validLocation) {
    return { error: 'A valid location is required' };
  }

  const price = body.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > MAX_PRICE) {
    return { error: `Price must be a number from 0 to ${MAX_PRICE}` };
  }

  let hours = '';
  if (body.hours != null) {
    if (typeof body.hours !== 'string' || body.hours.trim().length > MAX_HOURS) {
      return { error: `Hours must be text of ${MAX_HOURS} characters or fewer` };
    }
    hours = body.hours.trim();
  }

  return { spot: { name, lat, lng, price: Math.round(price * 100) / 100, hours } };
}

/** Turns a user_spots row into the JSON shape the frontend expects. */
export function toSpotJson(row) {
  return {
    spotID: row.id,
    name: row.name,
    location: { lat: Number(row.latitude), lng: Number(row.longitude) },
    price: Number(row.price),
    hours: row.hours ?? '',
    createdBy: row.user_id,
    status: row.status,
    createdAt: row.created_at,
  };
}

/** Reads :id as a positive integer, or null if it isn't one. */
export function spotIdParam(req) {
  const id = Number(req.params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Only approved spots are public: flagged ones stay hidden until an admin decides
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, user_id, name, latitude, longitude, price, hours, status, created_at
       FROM user_spots WHERE status = 'approved' ORDER BY created_at DESC`
    );
    res.json(rows.map(toSpotJson));
  } catch (error) {
    console.error('Error loading user spots:', error);
    res.status(500).json({ error: 'Failed to load spots' });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  const { spot, error } = validateSpot(req.body);
  if (error) return res.status(400).json({ error });

  try {
    // The one hard limit: stops a single account from flooding the map
    if ((await countRecentSpots(req.user.id)) >= MAX_SPOTS_PER_DAY) {
      return res.status(429).json({
        error: `You can share up to ${MAX_SPOTS_PER_DAY} spots per day. Please try again tomorrow.`,
      });
    }

    const reasons = await reviewNewSpot(spot);
    const status = reasons.length === 0 ? 'approved' : 'pending';
    const flagReason = reasons.length === 0 ? null : reasons.join('; ').slice(0, 500);

    // The owner comes from the login cookie, never from the request body
    const [result] = await pool.execute(
      `INSERT INTO user_spots (user_id, name, latitude, longitude, price, hours, status, flag_reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, spot.name, spot.lat, spot.lng, spot.price, spot.hours, status, flagReason]
    );

    const spotID = result.insertId;
    res.status(201).json({
      spotID,
      status,
      // Shown to the user; the reasons themselves are only shown to admins
      message: status === 'approved'
        ? 'Your spot is now on the map.'
        : 'Thanks! Your spot will appear on the map after a quick review.',
      spot: toSpotJson({
        id: spotID,
        user_id: req.user.id,
        name: spot.name,
        latitude: spot.lat,
        longitude: spot.lng,
        price: spot.price,
        hours: spot.hours,
        status,
        created_at: new Date().toISOString(),
      }),
    });
  } catch (err) {
    console.error('Error saving user spot:', err);
    res.status(500).json({ error: 'Failed to save spot' });
  }
});

router.post('/:id/report', authMiddleware, async (req, res) => {
  const id = spotIdParam(req);
  if (!id) return res.status(400).json({ error: 'Invalid spot id' });

  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (reason === '' || reason.length > MAX_REPORT_REASON) {
    return res.status(400).json({ error: `A reason is required (${MAX_REPORT_REASON} characters or fewer)` });
  }

  try {
    const [spots] = await pool.execute('SELECT id, status FROM user_spots WHERE id = ?', [id]);
    if (!spots[0]) return res.status(404).json({ error: 'Spot not found' });
    if (spots[0].status !== 'approved') {
      return res.json({ message: 'Thanks! This spot is already waiting for an admin to review it.', hidden: true });
    }

    try {
      await pool.execute(
        'INSERT INTO spot_reports (spot_id, user_id, reason) VALUES (?, ?, ?)',
        [id, req.user.id, reason]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'You have already reported this spot.' });
      }
      throw err;
    }

    const [counts] = await pool.execute(
      'SELECT COUNT(*) AS n FROM spot_reports WHERE spot_id = ?',
      [id]
    );
    const reports = Number(counts[0]?.n ?? 0);

    let hidden = false;
    if (reports >= REPORTS_TO_HIDE) {
      const [result] = await pool.execute(
        `UPDATE user_spots SET status = 'pending', flag_reason = ?
         WHERE id = ? AND status = 'approved'`,
        [`Reported by ${reports} users`, id]
      );
      hidden = result.affectedRows > 0;
    }

    res.status(201).json({
      message: hidden
        ? 'Thanks! This spot has been hidden until an admin reviews it.'
        : 'Thanks! Your report was sent to the admins.',
      hidden,
    });
  } catch (err) {
    console.error('Error reporting spot:', err);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

export default router;
