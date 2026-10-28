/*
 * Shared User Spots (card #64)
 *
 *   GET  /api/spots   -> array of every saved spot (anyone can read)
 *   POST /api/spots   -> saves a new spot (logged-in users only)
 *
 * Spots are kept in backend/data/spots.json so they are still there after the
 * server restarts. Do not commit that file: it is data, not code.
 *
 * Code written with help from Claude (Anthropic). Nathan Dursa
 */

const express = require("express");
const fs = require("fs");
const path = require("path");

const DEFAULT_DATA_FILE = path.join(__dirname, "..", "..", "data", "spots.json");
const MAX_SPOTS = 1000; // stops one user from filling the disk
const MAX_PRICE = 10000;

// Check what the browser sent. Never trust it: it can be changed by anyone.
// Returns { spot } with clean values, or { error } with a message.
function validateSpot(body) {
  if (!body || typeof body !== "object") {
    return { error: "Spot details are required" };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name === "" || name.length > 100) {
    return { error: "Name is required (100 characters or fewer)" };
  }

  const lat = body.location?.lat;
  const lng = body.location?.lng;
  const validLocation =
    typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    typeof lng === "number" && Number.isFinite(lng) && lng >= -180 && lng <= 180;
  if (!validLocation) {
    return { error: "A valid location is required" };
  }

  const price = body.price;
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0 || price > MAX_PRICE) {
    return { error: "Price must be a number from 0 to " + MAX_PRICE };
  }

  let hours = "";
  if (body.hours != null) {
    if (typeof body.hours !== "string" || body.hours.trim().length > 100) {
      return { error: "Hours must be text of 100 characters or fewer" };
    }
    hours = body.hours.trim();
  }

  // Informational only: the server does not know which account a session belongs to yet
  const createdBy =
    typeof body.createdBy === "string" && body.createdBy.length <= 100 ? body.createdBy : null;

  return { spot: { name, location: { lat, lng }, price, hours, createdBy } };
}

/**
 * @param {Function} requireLogin  Express middleware that rejects users who are not logged in
 * @param {object}   [options]
 * @param {string}   [options.dataFile]  where to keep the spots (tests use a temporary file)
 */
function createSpotsRouter(requireLogin, options = {}) {
  const dataFile = options.dataFile || DEFAULT_DATA_FILE;
  const router = express.Router();

  function loadSpots() {
    try {
      const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
      return Array.isArray(data) ? data : [];
    } catch {
      return []; // no file yet, or it is unreadable: start empty
    }
  }

  // Write to a temporary file first so a crash can't leave half a file behind
  function saveSpots(spots) {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const temp = dataFile + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(spots, null, 2));
    fs.renameSync(temp, dataFile);
  }

  router.get("/", (req, res) => {
    res.json(loadSpots());
  });

  router.post("/", requireLogin, (req, res) => {
    const { spot, error } = validateSpot(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const spots = loadSpots();
    if (spots.length >= MAX_SPOTS) {
      return res.status(507).json({ message: "Spot limit reached" });
    }

    const spotID = spots.reduce((max, s) => Math.max(max, Number(s.spotID) || 0), 0) + 1;
    const saved = { spotID, ...spot, createdAt: new Date().toISOString() };

    try {
      saveSpots([...spots, saved]);
    } catch {
      return res.status(500).json({ message: "Could not save spot" });
    }

    res.status(201).json({ spotID, spot: saved });
  });

  return router;
}

module.exports = { createSpotsRouter, validateSpot };