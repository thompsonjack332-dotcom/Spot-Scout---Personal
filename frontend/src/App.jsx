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
import { parkingLots } from "./data/parkingLots";
import { getSavedTheme, applyTheme } from "./utils/theme";
import { enableGlitter } from "./utils/glitter";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

// Ask the backend who is logged in. Returns the user, or null if not logged in.
async function fetchSessionUser() {
  try {
    const response = await fetch(`${API_URL}/auth/test`, {
      credentials: "include",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.user;
  } catch (err) {
    console.error("Session check failed:", err);
    return null;
  }
}

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [theme, setTheme] = useState(getSavedTheme);

  // Apply the theme to the whole app whenever it changes.
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Pink mode only: glitter pops out wherever you click.
  useEffect(() => {
    if (theme !== "pink") return;
    return enableGlitter();
  }, [theme]);

  // Verify existing session when the application loads.
  useEffect(() => {
    fetchSessionUser().then((sessionUser) => {
      setUser(sessionUser);
      setCheckingAuth(false);
    });
  }, []);

  // Called by the Login page after a successful login.
  // Returns true if the session could be loaded.
  async function loadSession() {
    const sessionUser = await fetchSessionUser();
    setUser(sessionUser);
    return sessionUser !== null;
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
              <HomePage user={user} onLoggedOut={() => setUser(null)} />
            ) : (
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
                onThemeChange={setTheme}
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
                key={user.id}
                student={user.id}
                parkingLots={parkingLots}
              />
            ) : (
              <Navigate to="/login" replace />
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
