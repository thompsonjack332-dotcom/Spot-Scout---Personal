
import express from "express";
import pool from "../config/database.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Every saved-locations endpoint requires a logged-in user.
router.use(authMiddleware);

function validSpotKey(key) {
  return (
    typeof key === "string" &&
    key.length <= 191 &&
    (
      /^official:[^\r\n]+$/.test(key) ||
      /^user:[1-9]\d*$/.test(key)
    )
  );
}

// GET /api/saved-locations
// Return only the logged-in user's saved parking spots.
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT spot_key
       FROM saved_locations
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      savedKeys: rows.map((row) => row.spot_key)
    });
  } catch (error) {
    console.error("Failed to load saved locations:", error);
    res.status(500).json({
      error: "Could not load saved locations"
    });
  }
});

// POST /api/saved-locations
// Bookmark an official or approved user-created spot.
router.post("/", async (req, res) => {
  const { spotKey } = req.body ?? {};

  if (!validSpotKey(spotKey)) {
    return res.status(400).json({
      error: "Invalid parking spot identifier"
    });
  }

  try {
    // User-created spots must exist and be approved.
    if (spotKey.startsWith("user:")) {
      const spotId = Number(spotKey.slice(5));

      if (!Number.isSafeInteger(spotId)) {
        return res.status(400).json({
          error: "Invalid user spot ID"
        });
      }

      const [spots] = await pool.execute(
        `SELECT id FROM user_spots
         WHERE id = ? AND status = 'approved'`,
        [spotId]
      );

      if (spots.length === 0) {
        return res.status(404).json({
          error: "Parking spot is unavailable"
        });
      }
    }

    // Ignore duplicates so saving twice doesn't create two entries.
    const [result] = await pool.execute(
      `INSERT IGNORE INTO saved_locations
       (user_id, spot_key)
       VALUES (?, ?)`,
      [req.user.id, spotKey]
    );

    res.status(result.affectedRows ? 201 : 200).json({
      saved: true,
      spotKey
    });
  } catch (error) {
    console.error("Failed to save location:", error);
    res.status(500).json({
      error: "Could not save location"
    });
  }
});

// DELETE /api/saved-locations/:spotKey
router.delete("/:spotKey", async (req, res) => {
  const { spotKey } = req.params;

  if (!validSpotKey(spotKey)) {
    return res.status(400).json({
      error: "Invalid parking spot identifier"
    });
  }

  try {
    const [result] = await pool.execute(
      `DELETE FROM saved_locations
       WHERE user_id = ? AND spot_key = ?`,
      [req.user.id, spotKey]
    );

    res.json({
      removed: result.affectedRows > 0
    });
  } catch (error) {
    console.error("Failed to remove saved location:", error);
    res.status(500).json({
      error: "Could not remove saved location"
    });
  }
});

export default router;
//this code was made using AI and maverick checked it for bugs