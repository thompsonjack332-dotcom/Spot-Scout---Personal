
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Signup from "./components/Signup";
import MainPage from "./pages/mainPage";
import UserProfile from "./pages/userProfile";
import StudentPreferences from "./features/preferences/preferencesPage";
import parkingLots from "./data/parkingLots";

function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch("/api/session", {
          credentials: "same-origin",
        });

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (data.authenticated && data.user) {
          setUser(data.user);
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  if (checkingSession) {
    return <p>Loading...</p>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              <MainPage user={user} />
            ) : (
              <Login onLogin={setUser} />
            )
          }
        />

        <Route
          path="/signup"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : (
              <Signup />
            )
          }
        />

        <Route
          path="/profile"
          element={
            user ? (
              <UserProfile user={user} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/preferences"
          element={
            user ? (
              <StudentPreferences
                key={user.email}
                student={user}
                parkingLots={parkingLots}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
