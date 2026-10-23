import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import Signup from "./components/Signup";
import MainPage from "./pages/mainPage";
import UserProfile from "./pages/userProfile";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);

  return (
    <BrowserRouter>
      <Routes>
        {/* Login Page / Main Page */}
        <Route
          path="/"
          element={
            loggedIn ? (
              <MainPage />
            ) : (
              <Login onLogin={() => setLoggedIn(true)} />
            )
          }
        />

        {/* Signup Page */}
        <Route
          path="/signup"
          element={
            loggedIn ? (
              <Navigate to="/" replace />
            ) : (
              <Signup />
            )
          }
        />

        {/* User Profile Page */}
        <Route
          path="/profile"
          element={
            loggedIn ? (
              <UserProfile />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Redirect unknown URLs to the Main Page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

// This code was made using AI and Maverick looked over it
// to make sure there were no errors or bugs.
