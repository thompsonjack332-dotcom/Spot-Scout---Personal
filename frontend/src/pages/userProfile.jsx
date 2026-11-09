import { NavLink, Link } from "react-router-dom";
import "./mainPage.css";
import "./userProfile.css";
import { useState, useEffect } from "react";
import OwnerReportsView from "../features/userSpot/OwnerReportsView.jsx";
import { reportServices } from "../features/userSpot/reportServices.js";

function UserProfile({ user }) {
  const [theme, setTheme] = useState("light");

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setName(user?.name ?? "");
    setPhone(user?.phone ?? "");
  }, [user?.name, user?.phone]);

    const handleSaveProfile = async () => {
    if (!name.trim() || !phone.trim()) {
      setMessage("Please enter your name and phone number.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/auth/profile", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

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
  <label htmlFor="profile-name">Name</label>
  <input
    id="profile-name"
    type="text"
    className="profile-value"
    value={name}
    onChange={(e) => setName(e.target.value)}
    maxLength={100}
    placeholder="Enter your name"
    required
  />
</div>

<div className="profile-field">
  <label htmlFor="profile-phone">Phone Number</label>
  <input
    id="profile-phone"
    type="tel"
    className="profile-value"
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    maxLength={20}
    placeholder="Enter your phone number"
    required
  />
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
  <button
    type="button"
    className="preferences-button"
    onClick={handleSaveProfile}
    disabled={saving || !user}
  >
    {saving ? "Saving..." : "Save Profile"}
  </button>

  <Link to="/preferences" className="preferences-button">
    Preferences
  </Link>
</div>

{message && <p role="status">{message}</p>}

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