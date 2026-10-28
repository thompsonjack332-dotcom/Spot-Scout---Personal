
const express = require("express");
const { randomUUID } = require("node:crypto");
const { getData, updateData } = require("../storage/jsonStorage");

const router = express.Router();

// GET: Retrieve all shared parking spots
router.get("/", async (req, res) => {
  try {
    const data = await getData();

    res.json(data.spots);
  } catch (error) {
    console.error("Error retrieving spots:", error);
    res.status(500).json({
      message: "Unable to retrieve parking spots"
    });
  }
});

// POST: Add a shared parking spot
router.post("/", async (req, res) => {
  const { name, lat, lng } = req.body || {};

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    lat < -90 || lat > 90 ||
    typeof lng !== "number" ||
    !Number.isFinite(lng) ||
    lng < -180 || lng > 180
  ) {
    return res.status(400).json({
      message: "A valid name, latitude, and longitude are required"
    });
  }

  try {
    const spot = {
      id: randomUUID(),
      name: name.trim(),
      lat,
      lng,
      createdAt: new Date().toISOString()
    };

    await updateData(data => {
      data.spots.push(spot);
    });

    res.status(201).json(spot);
  } catch (error) {
    console.error("Error saving spot:", error);
    res.status(500).json({
      message: "Unable to save parking spot"
    });
  }
});

module.exports = router;
