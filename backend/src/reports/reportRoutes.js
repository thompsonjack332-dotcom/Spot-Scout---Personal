
const express = require("express");
const { randomUUID } = require("node:crypto");
const { GetSessionUser } = require("../auth/loginSystems");
const { getStore, updateStore } = require("./reportStorage");

const router = express.Router();

// Identify the authenticated student from their session cookie.
function getUser(req) {
  const cookie = (req.headers.cookie || "")
    .split(";")
    .map(part => part.trim())
    .find(part => part.startsWith("session="));

  if (!cookie) return null;

  return GetSessionUser(cookie.slice("session=".length))?.email ?? null;
}

// Register a new user-shared spot with its actual owner.
router.post("/spots", async (req, res) => {
  const ownerId = getUser(req);

  if (!ownerId) {
    return res.status(401).json({
      message: "Login required"
    });
  }

  const { name, location, price, hours } = req.body || {};

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !location ||
    typeof location.lat !== "number" ||
    !Number.isFinite(location.lat) ||
    location.lat < -90 ||
    location.lat > 90 ||
    typeof location.lng !== "number" ||
    !Number.isFinite(location.lng) ||
    location.lng < -180 ||
    location.lng > 180 ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    return res.status(400).json({
      message: "Invalid parking spot details"
    });
  }

  try {
    const spot = await updateStore(data => {
      const created = {
        spotID: randomUUID(),
        name: name.trim(),
        location,
        price,
        hours: typeof hours === "string" ? hours : "",
        ownerId
      };

      data.spots.push(created);
      return created;
    });

    res.status(201).json(spot);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not create parking spot"
    });
  }
});

// Submit a report about an existing user-shared spot.
router.post("/", async (req, res) => {
  const { spotID, reason } = req.body || {};

  if (
    typeof spotID !== "string" ||
    !spotID.trim() ||
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.length > 1000
  ) {
    return res.status(400).json({
      message: "A valid spot ID and reason are required"
    });
  }

  try {
    const report = await updateStore(data => {
      const spot = data.spots.find(
        item => item.spotID === spotID
      );

      if (!spot) return null;

      return (() => {
        const created = {
          reportID: randomUUID(),
          spotID: spot.spotID,
          spotName: spot.name,
          ownerId: spot.ownerId,
          reason: reason.trim(),
          reportedBy: getUser(req),
          reportedAt: new Date().toISOString(),
          status: "open"
        };

        data.reports.push(created);
        return created;
      })();
    });

    if (!report) {
      return res.status(404).json({
        message: "Parking spot not found"
      });
    }

    res.status(201).json({
      message: "Report submitted",
      reportID: report.reportID
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not submit report"
    });
  }
});

// List reports for spots belonging to the logged-in student.
router.get("/", async (req, res) => {
  const ownerId = getUser(req);

  if (!ownerId) {
    return res.status(401).json({
      message: "Login required"
    });
  }

  try {
    const data = await getStore();

    res.json(
      data.reports.filter(
        report => report.ownerId === ownerId
      )
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not retrieve reports"
    });
  }
});

// Mark one of the student's own reports resolved.
router.patch("/:id", async (req, res) => {
  const ownerId = getUser(req);

  if (!ownerId) {
    return res.status(401).json({
      message: "Login required"
    });
  }

  try {
    const result = await updateStore(data => {
      const report = data.reports.find(
        item =>
          item.reportID === req.params.id &&
          item.ownerId === ownerId
      );

      if (!report) return null;

      report.status = "resolved";
      return report;
    });

    if (!result) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not resolve report"
    });
  }
});

module.exports = router;
