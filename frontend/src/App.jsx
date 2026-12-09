import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import HomePage from "./pages/HomePage";
import UserProfile from "./pages/userProfile";
import StudentPreferences from "./features/preferences/preferencesPage";
import AdminPage from "./pages/AdminPage";
import { parkingLots } from "./data/parkingLots";
import { getSavedTheme, applyTheme } from "./utils/theme";
import { enableGlitter } from "./utils/glitter";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

// Ask the backend who is logged in.
// Returns { user, serverError }: user is null if not logged in, and
// serverError is true when the backend itself failed (5xx or unreachable),
// so callers can tell "not logged in" apart from "the server broke".
async function fetchSessionUser() {
  try {
    const response = await fetch(`${API_URL}/auth/test`, {
      credentials: "include",
    });
    if (!response.ok) {
      return { user: null, serverError: response.status >= 500 };
    }
    const data = await response.json();
    return { user: data.user, serverError: false };
  } catch (err) {
    console.error("Session check failed:", err);
    return { user: null, serverError: true };
  }
}

// Read one user's saved preferences from localStorage (null if none or unreadable).
function loadSavedPreferences(userId) {
  try {
    const saved = localStorage.getItem(`parkingPreferences:${userId}`);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [theme, setTheme] = useState("light"); 
  // Preferences saved during this visit, by user id (overrides what is in localStorage)
  const [savedThisVisit, setSavedThisVisit] = useState({});

  // Read the logged-in user's saved preferences (derived, not copied into state).
  // (The React Compiler in this project handles the memoizing for us.)
  const userPreferences = user?.id
    ? (savedThisVisit[user.id] ?? loadSavedPreferences(user.id))
    : null;

  // Save preferences when the user clicks Save Preferences.
  function saveUserPreferences(preferences) {
    localStorage.setItem(
      `parkingPreferences:${user.id}`,
      JSON.stringify(preferences)
    );
    setSavedThisVisit((current) => ({ ...current, [user.id]: preferences }));
  }

  // Load the correct theme whenever the logged-in account changes.
// If no user is logged in, use the default light theme.
useEffect(() => {
  const savedTheme = getSavedTheme(user?.id);

  setTheme(savedTheme);
  applyTheme(savedTheme, user?.id);
}, [user?.id]);

// Called when the user selects a different theme in their profile.
function handleThemeChange(selectedTheme) {
  setTheme(selectedTheme);
  applyTheme(selectedTheme, user?.id);
}

  // Pink mode only: glitter pops out wherever you click.
  useEffect(() => {
    if (theme !== "pink") return;
    return enableGlitter();
  }, [theme]);

  // Verify existing session when the application loads.
  useEffect(() => {
    fetchSessionUser().then(({ user: sessionUser }) => {
      setUser(sessionUser);
      setCheckingAuth(false);
    });
  }, []);

  // Called by the Login page after a successful login.
  // Returns "ok", "no-session" (cookie missing, e.g. blocked),
  // or "server-error" (the backend failed while loading the user).
  async function loadSession() {
    const { user: sessionUser, serverError } = await fetchSessionUser();
    setUser(sessionUser);
    if (sessionUser) return "ok";
    return serverError ? "server-error" : "no-session";
  }

  const authenticated = user !== null;

  // Wait for the backend before displaying a route.
  if (checkingAuth) {
    return <p>Checking your session...</p>;
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route
          path="/"
          element={
            <Navigate
              to={authenticated ? "/home" : "/login"}
              replace
            />
          }
        />

        {/* Login Page */}
        <Route
          path="/login"
          element={
            authenticated ? (
              <Navigate to="/home" replace />
            ) : (
              <Login onLogin={loadSession} />
            )
          }
        />

        {/* Registration Page */}
        <Route
          path="/register"
          element={
            authenticated ? (
              <Navigate to="/home" replace />
            ) : (
              <Register />
            )
          }
        />

        {/* Main Page - Protected */}
        <Route
          path="/home"
          element={
            authenticated ? (
            <HomePage
              user={user}
              userPreferences={userPreferences}
              onLoggedOut={() => setUser(null)}
            />
            )  : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* User Profile - Protected */}
        <Route
          path="/profile"
          element={
            authenticated ? (
              <UserProfile
                user={user}
                theme={theme}
                onThemeChange={handleThemeChange}
                onLoggedOut={() => setUser(null)}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* User Preferences - Protected */}
        <Route
          path="/preferences"
          element={
            authenticated ? (              
           <StudentPreferences
              key={`${user.id}-${userPreferences ? "saved" : "default"}`}
              student={user.id}
              parkingLots={parkingLots}
              preferences={userPreferences}
              onSave={saveUserPreferences}
            />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Admin review of shared spots - admins only (the server checks too) */}
        <Route
          path="/admin"
          element={
            user?.isAdmin ? (
              <AdminPage user={user} onLoggedOut={() => setUser(null)} />
            ) : (
              <Navigate to={authenticated ? "/home" : "/login"} replace />
            )
          }
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick and Adriana