const express = require("express");
const reportRoutes = require("./reports/reportRoutes");
const preferencesRouter = require("./routes/preferences");
const savedRouter = require("./routes/saved");
const {
    OpenStreetMapParkingProvider
} = require("./preferences/parkingProvider");

const {
    LoginSystem,
    RegisterUser,
    ValidateSession,
    LogoutUser,
    GetSessionUser
} = require("./auth/loginSystems");
const { createSpotsRouter } = require("./routes/spots");

const app = express();
const parkingProvider = new OpenStreetMapParkingProvider();
const PORT = 3001;

app.use(express.json());
app.use("/api/reports", reportRoutes);
app.use("/api/preferences", preferencesRouter);
app.use("/api/saved", savedRouter);


app.get("/api/lots", async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Number(req.query.radius) || 3000;

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 || lat > 90 ||
        lng < -180 || lng > 180
    ) {
        return res.status(400).json({
            message: "Valid lat and lng coordinates are required."
        });
    }

    try {
        const lots = await parkingProvider.getLotsNearDestination(
            { lat, lng },
            radius
        );

        res.json(lots);
    } catch (error) {
        console.error(
            "Failed to fetch parking lots:",
            error.message
        );

        res.status(502).json({
            message: "Unable to fetch parking lots from OpenStreetMap."
        });
    }
});


// Temporary demonstration account
RegisterUser("student@example.com", "Password123!");

// Login endpoint
app.post("/api/login", (req, res) => {
    const result = LoginSystem(req.body || {});

    if (!result.session) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    res.cookie("session", result.session, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 60 * 1000,
        path: "/"
    });

    res.json({
        message: "Login successful",
        user: GetSessionUser(result.session)
    });
});

// Check if the user is authenticated
app.get("/api/session", (req, res) => {
    const token = readSessionCookie(req);
    const user = token ? GetSessionUser(token) : null;

    res.json({
        authenticated: user !== null,
        user: user
    });
});

// Logout endpoint
app.post("/api/logout", (req, res) => {
    const token = readSessionCookie(req);

    if (token) {
        LogoutUser(token);
    }

    res.clearCookie("session", {
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    });

    res.json({ message: "Logout successful" });
});

// Rejects requests that do not have a valid login session
function requireLogin(req, res, next) {
    const token = readSessionCookie(req);

    if (token && ValidateSession(token)) {
        return next();
    }

    res.status(401).json({ message: "Please log in" });
}

// Shared User Spots: GET /api/spots (anyone), POST /api/spots (logged in)
app.use("/api/spots", createSpotsRouter(requireLogin, { dataFile: process.env.SPOTS_FILE }));

// Pull the session token out of the Cookie header
function readSessionCookie(req) {
    const cookies = req.headers.cookie || "";
    const item = cookies.split(";").map(c => c.trim())
        .find(c => c.startsWith("session="));

    return item ? item.slice("session=".length) : null;
}

// Only start the server when run directly (node src/server.js),
// not when imported by the tests.
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Backend running on http://localhost:${PORT}`);
    });
}

module.exports = app;