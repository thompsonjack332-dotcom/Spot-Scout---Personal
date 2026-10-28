import { NavLink, Link } from "react-router-dom";
import "./mainPage.css";
import "./userProfile.css";
import { useEffect, useState } from "react";
import OwnerReportsView from "../features/userSpot/OwnerReportsView.jsx";
import { reportServices } from "../features/userSpot/reportServices.js";

function UserProfile({ user }) {
  const [theme, setTheme] = useState("light");
  const [authenticated, setAuthenticated] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch("/api/session", {
          credentials: "same-origin",
        });

        if (!response.ok) {
          throw new Error("Session request failed");
        }

        const data = await response.json();
        setAuthenticated(data.authenticated === true);

        // /api/session returns { authenticated, user: { id, name, email } }.
        // OwnerReportsView expects userID, so add it alongside the other fields.
        setCurrentUser(
          data.authenticated && data.user
            ? { ...data.user, userID: data.user.id }
            : null
        );
      } catch (error) {
        console.error("Error checking session:", error);
        setAuthenticated(false);
        setCurrentUser(null);
      }
    }

    checkSession();
  }, []);

  // Prefer the fresh session data, fall back to the user passed in as a prop
  const profile = currentUser ?? user;

  return (
    <main className={`profile-page ${theme === "dark" ? "dark" : ""}`}>
      <header className="top-bar">
        <h1 className="logo">Spot Scout</h1>

        <nav className="top-navigation" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Main Page
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            User Profile
          </NavLink>

          <NavLink
            to="/preferences"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Preferences
          </NavLink>
        </nav>
      </header>

      <section className="profile-content">
        <div className="profile-heading">
          <h2>User Profile</h2>

          <div
            className="profile-picture"
            aria-label="Profile picture placeholder"
          >
            <span>?</span>
          </div>
        </div>

        {/* Check whether the user is logged in */}
        {authenticated === null ? (
          <p>Checking your session...</p>
        ) : authenticated ? (
          <p>You are currently logged in.</p>
        ) : (
          <p>Please log in to view your account.</p>
        )}

        <div className="profile-fields">
          <div className="profile-field">
            <label>Name</label>
            <div className="profile-value">
              {profile?.name ?? "Not provided"}
            </div>
          </div>

          <div className="profile-field">
            <label>Email</label>
            <div className="profile-value">
              {profile?.email ?? "Not provided"}
            </div>
          </div>

          <div className="profile-field">
            <label>Phone Number</label>
            <div className="profile-value">
              {profile?.phone ?? "Not provided"}
            </div>
          </div>

          <div className="profile-field">
            <label>Password</label>
            <div className="profile-value">
              Hidden for security
            </div>
          </div>

          <div className="profile-field">
            <label htmlFor="profile-theme">Theme</label>
            <select
              id="profile-theme"
              className="profile-theme-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>

        <div className="profile-bottom">
          <Link to="/preferences" className="preferences-button">
            Preferences
          </Link>
        </div>

        {/* Show reports for the logged-in spot owner */}
        {authenticated && currentUser && (
          <OwnerReportsView
            user={currentUser}
            services={reportServices}
          />
        )}
      </section>
    </main>
  );
}

export default UserProfile;

/*
this code was made using AI and Maverick looked over it to make sure there were no errors
or bugs
*/