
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
import parkingLots from "./data/parkingLots";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Verify existing session when the application loads.
  useEffect(() => {
    async function verifyAuth() {
      try {
        const response = await fetch(`${API_URL}/auth/test`, {
          credentials: "include",
        });

        // Teacher's API returns 2xx for a valid session.
        setAuthenticated(response.ok);
      } catch (err) {
        console.error("Session check failed:", err);
        setAuthenticated(false);
      } finally {
        setCheckingAuth(false);
      }
    }

    verifyAuth();
  }, []);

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
              <Login setAuthenticated={setAuthenticated} />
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
              <HomePage setAuthenticated={setAuthenticated} />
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
              <UserProfile />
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
// bugs and errors were fixed by maverick
