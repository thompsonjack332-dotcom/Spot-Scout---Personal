/**
 * routes/admin.js
 *
 * Moderation of user-shared spots, mounted at /api/admin in app.js.
 * Every route requires a logged-in ADMIN (authMiddleware + requireAdmin).
 *
 *   GET    /api/admin/spots              every shared spot with who posted it, why it
 *                                        was flagged, and any user reports
 *                                        (?status=pending or ?status=approved to filter)
 *   PATCH  /api/admin/spots/:id/approve  mark a spot as reviewed and real
 *   DELETE /api/admin/spots/:id          remove a fake or abusive spot
 *
 * Most spots never reach an admin: services/spotModeration.js approves the
 * ones that pass every automatic check. "pending" spots are the ones a person
 * needs to look at (flagged by a check, or reported by several users).
 *
 * To make an account an admin: npm run make-admin -- <username>
 */
import express from 'express';
import pool from '../config/database.js';
import authMiddleware from '../middleware/authMiddleware.js';
import requireAdmin from '../middleware/requireAdmin.js';
import { toSpotJson, spotIdParam } from './userSpots.js';

const router = express.Router();
const STATUSES = ['pending', 'approved'];

router.use(authMiddleware, requireAdmin);

/** User reports for the given spot ids, grouped by spot id. */
async function loadReports(spotIds) {
  const bySpot = new Map();
  if (spotIds.length === 0) return bySpot;

  const [rows] = await pool.execute(
    `SELECT r.spot_id, r.reason, r.created_at, u.username
     FROM spot_reports r
     JOIN users u ON u.id = r.user_id
     WHERE r.spot_id IN (${spotIds.map(() => '?').join(', ')})
     ORDER BY r.created_at DESC`,
    spotIds
  );
  for (const row of rows) {
    if (!bySpot.has(row.spot_id)) bySpot.set(row.spot_id, []);
    bySpot.get(row.spot_id).push({ reason: row.reason, reportedBy: row.username, reportedAt: row.created_at });
  }
  return bySpot;
}

router.get('/spots', async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }

  try {
    // Pending spots first (they still need a decision), newest first within each group
    const [rows] = await pool.execute(
      `SELECT s.id, s.user_id, s.name, s.latitude, s.longitude, s.price, s.hours,
              s.status, s.flag_reason, s.created_at, s.reviewed_by, s.reviewed_at,
              u.username AS created_by_username, u.email AS created_by_email,
              r.username AS reviewed_by_username
       FROM user_spots s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN users r ON r.id = s.reviewed_by
       ${status ? 'WHERE s.status = ?' : ''}
       ORDER BY (s.status = 'pending') DESC, s.created_at DESC`,
      status ? [status] : []
    );

    const reports = await loadReports(rows.map((row) => row.id));

    res.json(rows.map((row) => ({
      ...toSpotJson(row),
      createdByUsername: row.created_by_username,
      createdByEmail: row.created_by_email,
      // Why the automatic checks (or user reports) sent it to an admin
      flagReasons: row.flag_reason ? row.flag_reason.split('; ') : [],
      reports: reports.get(row.id) ?? [],
      // Approved by the automatic checks rather than by a person
      autoApproved: row.status === 'approved' && row.reviewed_by == null,
      reviewedAt: row.reviewed_at ?? null,
      reviewedBy: row.reviewed_by_username ?? null,
    })));
  } catch (error) {
    console.error('Error loading spots for review:', error);
    res.status(500).json({ error: 'Failed to load spots' });
  }
});

router.patch('/spots/:id/approve', async (req, res) => {
  const id = spotIdParam(req);
  if (!id) return res.status(400).json({ error: 'Invalid spot id' });

  try {
    const [result] = await pool.execute(
      `UPDATE user_spots
       SET status = 'approved', flag_reason = NULL, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [req.user.id, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Spot not found' });

    // The admin has dealt with these reports; new ones start counting from zero
    await pool.execute('DELETE FROM spot_reports WHERE spot_id = ?', [id]);

    res.json({ message: 'Spot approved', spotID: id });
  } catch (error) {
    console.error('Error approving spot:', error);
    res.status(500).json({ error: 'Failed to approve spot' });
  }
});

router.delete('/spots/:id', async (req, res) => {
  const id = spotIdParam(req);
  if (!id) return res.status(400).json({ error: 'Invalid spot id' });

  try {
    // Its reports are removed with it (ON DELETE CASCADE)
    const [result] = await pool.execute('DELETE FROM user_spots WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Spot not found' });

    // Leave a trace in the server log of who removed what
    console.log(`Admin ${req.user.username} (id ${req.user.id}) deleted user spot ${id}`);
    res.json({ message: 'Spot deleted', spotID: id });
  } catch (error) {
    console.error('Error deleting spot:', error);
    res.status(500).json({ error: 'Failed to delete spot' });
  }
});

export default router;
