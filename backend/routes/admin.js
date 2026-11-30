/**
 * routes/admin.js
 *
 * Moderation of user-shared spots, mounted at /api/admin in app.js.
 * Every route requires a logged-in ADMIN (authMiddleware + requireAdmin).
 *
 *   GET    /api/admin/spots              every shared spot with who posted it
 *                                        (?status=pending or ?status=approved to filter)
 *   PATCH  /api/admin/spots/:id/approve  mark a spot as reviewed and real
 *   DELETE /api/admin/spots/:id          remove a fake or abusive spot
 *
 * To make an account an admin: npm run make-admin -- <username>
 */
import express from 'express';
import pool from '../config/database.js';
import authMiddleware from '../middleware/authMiddleware.js';
import requireAdmin from '../middleware/requireAdmin.js';
import { toSpotJson } from './userSpots.js';

const router = express.Router();
const STATUSES = ['pending', 'approved'];

router.use(authMiddleware, requireAdmin);

/** Reads :id as a positive integer, or null if it isn't one. */
function spotId(req) {
  const id = Number(req.params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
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
              s.status, s.created_at, s.reviewed_at,
              u.username AS created_by_username, u.email AS created_by_email,
              r.username AS reviewed_by_username
       FROM user_spots s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN users r ON r.id = s.reviewed_by
       ${status ? 'WHERE s.status = ?' : ''}
       ORDER BY (s.status = 'pending') DESC, s.created_at DESC`,
      status ? [status] : []
    );

    res.json(rows.map((row) => ({
      ...toSpotJson(row),
      createdByUsername: row.created_by_username,
      createdByEmail: row.created_by_email,
      reviewedAt: row.reviewed_at ?? null,
      reviewedBy: row.reviewed_by_username ?? null,
    })));
  } catch (error) {
    console.error('Error loading spots for review:', error);
    res.status(500).json({ error: 'Failed to load spots' });
  }
});

router.patch('/spots/:id/approve', async (req, res) => {
  const id = spotId(req);
  if (!id) return res.status(400).json({ error: 'Invalid spot id' });

  try {
    const [result] = await pool.execute(
      `UPDATE user_spots SET status = 'approved', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [req.user.id, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Spot not found' });
    res.json({ message: 'Spot approved', spotID: id });
  } catch (error) {
    console.error('Error approving spot:', error);
    res.status(500).json({ error: 'Failed to approve spot' });
  }
});

router.delete('/spots/:id', async (req, res) => {
  const id = spotId(req);
  if (!id) return res.status(400).json({ error: 'Invalid spot id' });

  try {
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
