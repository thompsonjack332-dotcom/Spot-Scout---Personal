
import express from 'express';
import pool from '../config/database.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();
const permitTypes = ['standard', 'commuter', 'residential', 'accessible'];

// Get the logged-in user's preferences.
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT preferred_max_rate, max_walk_time, permit_type, favorite_lot_ids
       FROM preferences WHERE user_id = ?`,
      [req.user.id]
    );

    const saved = rows[0];
    let favorites = saved?.favorite_lot_ids ?? [];

    if (typeof favorites === 'string') {
      favorites = JSON.parse(favorites);
    }

    res.json({
      budget: Number(saved?.preferred_max_rate ?? 0),
      maxWalkTime: saved?.max_walk_time ?? 0,
      permitType: saved?.permit_type ?? 'standard',
      favoriteLotIds: Array.isArray(favorites) ? favorites : []
    });
  } catch (err) {
    console.error('Error loading preferences:', err);
    res.status(500).json({ error: 'Failed to load preferences' });
  }
});

// Save the logged-in user's preferences.
router.put('/', authMiddleware, async (req, res) => {
  const { budget, maxWalkTime, permitType, favoriteLotIds } = req.body ?? {};

  // Validate inputs before saving.
  if (
    typeof budget !== 'number' ||
    !Number.isFinite(budget) ||
    budget < 0 ||
    budget > 999999.99 ||
    Math.round(budget * 100) / 100 !== budget ||
    !Number.isInteger(maxWalkTime) ||
    maxWalkTime < 0 ||
    !permitTypes.includes(permitType) ||
    !Array.isArray(favoriteLotIds) ||
    favoriteLotIds.length > 5 ||
    favoriteLotIds.some(id => !Number.isSafeInteger(id) || id < 1) ||
    new Set(favoriteLotIds).size !== favoriteLotIds.length
  ) {
    return res.status(400).json({ error: 'Invalid preferences' });
  }

  try {
    // Create or update the user's saved preferences.
    await pool.execute(
      `INSERT INTO preferences
       (user_id, preferred_max_rate, max_walk_time, permit_type, favorite_lot_ids)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       preferred_max_rate = VALUES(preferred_max_rate),
       max_walk_time = VALUES(max_walk_time),
       permit_type = VALUES(permit_type),
       favorite_lot_ids = VALUES(favorite_lot_ids)`,
      [req.user.id, budget, maxWalkTime, permitType, JSON.stringify(favoriteLotIds)]
    );

    res.json({ message: 'Preferences saved successfully' });
  } catch (err) {
    console.error('Error saving preferences:', err);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
});

export default router;
/*
This code was made using AI and Maverick looked over it to make sure there were
no errors or bugs
*/