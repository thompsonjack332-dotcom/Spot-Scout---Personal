import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import MainPage from "./pages/mainPage";
import UserProfile from "./pages/userProfile";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);

  return (
    <BrowserRouter>
      {!loggedIn ? (
        <Login onLogin={() => setLoggedIn(true)} />
      ) : (
        <Routes>
          {/* Main Page */}
          <Route path="/" element={<MainPage />} />

          {/* User Profile Page */}
          <Route path="/profile" element={<UserProfile />} />

          {/* Redirect unknown URLs to the Main Page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}

export default App;

// This code was made using AI and Maverick looked over it
// to make sure there were no errors or bugs.
