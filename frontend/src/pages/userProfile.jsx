import { NavLink, Link } from "react-router-dom";
import "./mainPage.css";
import "./userProfile.css";
import { useState } from "react";

function UserProfile({ user }) {
  const [theme, setTheme] = useState("light");
  const [authenticated, setAuthenticated] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // Placeholder information until the account system is connected.
  const user = {
    name: "Not provided",
    email: "Not provided",
    phone: "Not provided",
  };

  // Prefer the fresh session data, fall back to the user passed in as a prop
  const profile = currentUser ?? user;

  return (
    <main className={`profile-page ${theme === "dark" ? "dark" : ""}`}>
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