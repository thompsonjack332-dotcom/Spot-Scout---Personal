/**
 * routes/userSpots.js
 *
 * Parking spots shared by users, mounted at /api/spots in app.js:
 *   GET  /api/spots   every shared spot (anyone can read)
 *   POST /api/spots   share a new spot (logged-in users only)
 *
 * New spots start as 'pending' until an admin reviews them (routes/admin.js).
 * The JSON shape matches what frontend/src/features/userSpot/userSpotServices.js
 * reads: { spotID, name, location: { lat, lng }, price, hours, createdBy }.
 */
import express from 'express';
import pool from '../config/database.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

const MAX_NAME = 100;
const MAX_HOURS = 100;
const MAX_PRICE = 10000;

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

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, user_id, name, latitude, longitude, price, hours, status, created_at
      FROM user_spots
       WHERE status = 'approved'
       ORDER BY created_at DESC`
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
    // The owner comes from the login cookie, never from the request body
    const [result] = await pool.execute(
      'INSERT INTO user_spots (user_id, name, latitude, longitude, price, hours) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, spot.name, spot.lat, spot.lng, spot.price, spot.hours]
    );

    const spotID = result.insertId;
    res.status(201).json({
      spotID,
      spot: toSpotJson({
        id: spotID,
        user_id: req.user.id,
        name: spot.name,
        latitude: spot.lat,
        longitude: spot.lng,
        price: spot.price,
        hours: spot.hours,
        status: 'pending',
        created_at: new Date().toISOString(),
      }),
    });
  } catch (err) {
    console.error('Error saving user spot:', err);
    res.status(500).json({ error: 'Failed to save spot' });
  }
});

export default router;
