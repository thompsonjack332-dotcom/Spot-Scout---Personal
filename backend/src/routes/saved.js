const express = require("express");
const { randomUUID } = require("node:crypto");
const { GetSessionUser } = require("../auth/loginSystems");
const { getData, updateData } = require("../storage/jsonStorage");

const router = express.Router();

// Identify the logged-in student
function getUser(req) {
  const cookies = req.headers.cookie || "";

  const sessionCookie = cookies
    .split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("session="));

  if (!sessionCookie) return null;

  const token = sessionCookie.slice("session=".length);
  return GetSessionUser(token)?.email ?? null;
}

// GET: Retrieve the student's saved parking spots
router.get("/", async (req, res) => {
  const user = getUser(req);

  if (!user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  try {
    const data = await getData();
    res.json(data.saved[user] || []);
  } catch (error) {
    console.error("Error retrieving saved spots:", error);
    res.status(500).json({
      message: "Unable to retrieve saved spots"
    });
  }
});

// POST: Save a parking spot
router.post("/", async (req, res) => {
  const user = getUser(req);

  if (!user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const { spotId, name } = req.body || {};

  if (
    typeof spotId !== "string" ||
    !spotId.trim() ||
    typeof name !== "string" ||
    !name.trim()
  ) {
    return res.status(400).json({
      message: "A valid spot ID and name are required"
    });
  }

  try {
    const result = await updateData(data => {
      if (!data.saved[user]) {
        data.saved[user] = [];
      }

      const alreadySaved = data.saved[user].some(
        spot => spot.spotId === spotId.trim()
      );

      if (alreadySaved) return null;

      const savedSpot = {
        id: randomUUID(),
        spotId: spotId.trim(),
        name: name.trim(),
        savedAt: new Date().toISOString()
      };

      data.saved[user].push(savedSpot);
      return savedSpot;
    });

    if (!result) {
      return res.status(409).json({
        message: "Parking spot already saved"
      });
    }

    res.status(201).json(result);
  } catch (error) {
    console.error("Error saving parking spot:", error);
    res.status(500).json({
      message: "Unable to save parking spot"
    });
  }
});

// DELETE: Remove a saved parking spot
router.delete("/:id", async (req, res) => {
  const user = getUser(req);

  if (!user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  try {
    const removed = await updateData(data => {
      const savedSpots = data.saved[user] || [];

      const index = savedSpots.findIndex(
        spot => spot.id === req.params.id
      );

      if (index === -1) return false;

      savedSpots.splice(index, 1);
      return true;
    });

    if (!removed) {
      return res.status(404).json({
        message: "Saved parking spot not found"
      });
    }

    res.json({
      message: "Saved parking spot deleted"
    });
  } catch (error) {
    console.error("Error deleting saved spot:", error);
    res.status(500).json({
      message: "Unable to delete saved spot"
    });
  }
});

module.exports = router;
