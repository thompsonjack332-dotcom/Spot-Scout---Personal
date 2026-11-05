
const express = require("express");
const { GetSessionUser } = require("../auth/loginSystems");
const { getData, updateData } = require("../storage/jsonStorage");

const router = express.Router();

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

const defaultPreferences = {
  budget: 0,
  maxWalkTime: 0,
  permitType: "standard"
};

// GET: Retrieve the logged-in user's preferences
router.get("/", async (req, res) => {
  const user = getUser(req);



  if (!user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  try {
    const data = await getData();

    res.json(
      data.preferences[user] || defaultPreferences
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to retrieve preferences"
    });
  }
});

// PUT: Update the logged-in user's preferences
router.put("/", async (req, res) => {
  const user = getUser(req);

  if (!user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const { budget, maxWalkTime, permitType } = req.body || {};

  if (
    typeof budget !== "number" ||
    !Number.isFinite(budget) ||
    budget < 0 ||
    !Number.isInteger(maxWalkTime) ||
    maxWalkTime < 0 ||
    typeof permitType !== "string" ||
    !permitType.trim()
  ) {
    return res.status(400).json({
      message: "Invalid parking preferences"
    });
  }

  const preferences = {
    budget,
    maxWalkTime,
    permitType: permitType.trim()
  };

  try {
    await updateData(data => {
      data.preferences[user] = preferences;
    });

    res.json(preferences);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to save preferences"
    });
  }
});

module.exports = router;
