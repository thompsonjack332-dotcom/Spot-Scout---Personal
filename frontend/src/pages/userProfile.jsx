import { NavLink, Link } from "react-router-dom";
import "./mainPage.css";
import "./userProfile.css";
import OwnerReportsView from "../features/userSpot/OwnerReportsView.jsx";
import { reportServices } from "../features/userSpot/reportServices.js";
import { useLogout } from "../utils/useLogout";

function UserProfile({ user, theme, onThemeChange, onLoggedOut }) {
  const handleLogout = useLogout(onLoggedOut);

  return (
    <main className="profile-page">
      <header className="top-bar">
        <h1 className="logo">Spot Scout</h1>

        <nav className="top-navigation" aria-label="Main navigation">
          <NavLink
            to="/home"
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

          {/* Signed-in user chip: same as the main page */}
          <div className="user-chip" title={`Logged in as ${user?.email ?? ""}`}>
            <span className="user-avatar" aria-hidden="true">
              {(user?.username ?? user?.email ?? "?").charAt(0).toUpperCase()}
            </span>
            <span className="user-email">{user?.email}</span>
          </div>

          <button type="button" className="logout-button" onClick={handleLogout}>
            Logout
          </button>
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
        
        <div className="profile-fields">
          <div className="profile-field">
            <label>Username</label>
            <div className="profile-value">
              {user?.username ?? "Not provided"}
            </div>
          </div>

          <div className="profile-field">
            <label>Email</label>
            <div className="profile-value">
              {user?.email ?? "Not provided"}
            </div>
          </div>

          <div className="profile-field">
            <label>Phone Number</label>
            <div className="profile-value">
              {user?.phone ?? "Not provided"}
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
              onChange={(e) => onThemeChange(e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="pink">Pink</option>
            </select>

            {theme === "pink" && (
              <p className="theme-warning" role="status">
                ✨ Heads up: Pink mode has glitter! Glitter will pop out every
                time you click anywhere.
              </p>
            )}
          </div>
        </div>

        <div className="profile-bottom">
          <Link to="/preferences" className="preferences-button">
            Preferences
          </Link>
        </div>

        {/* Show reports for the logged-in spot owner */}
        {user && (
          <OwnerReportsView
            user={user}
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