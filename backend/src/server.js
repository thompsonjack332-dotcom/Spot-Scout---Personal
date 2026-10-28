const express = require("express");
const spotsRouter = require("./routes/spots");
const preferencesRouter = require("./routes/preferences");
const savedRouter = require("./routes/saved");

const {
    LoginSystem,
    RegisterUser,
    ValidateSession,
    LogoutUser
} = require("./auth/loginSystems");

// TEST: Check if RegisterUser is imported correctly
console.log("RegisterUser:", typeof RegisterUser);

const app = express();
const PORT = 5175;

app.use(express.json());

app.use("/api/spots", spotsRouter);
app.use("/api/preferences", preferencesRouter);
app.use("/api/saved", savedRouter);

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

  res.json({ message: "Login successful" });
});

// Check if the user is authenticated
app.get("/api/session", (req, res) => {
  const token = readSessionCookie(req);

  res.json({
    authenticated: !!token && ValidateSession(token)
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
