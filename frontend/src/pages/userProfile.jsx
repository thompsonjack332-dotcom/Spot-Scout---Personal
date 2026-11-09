import { NavLink, Link } from "react-router-dom";
import "./mainPage.css";
import "./userProfile.css";
import { useState, useEffect } from "react";
import OwnerReportsView from "../features/userSpot/OwnerReportsView.jsx";
import { reportServices } from "../features/userSpot/reportServices.js";
import { useLogout } from "../utils/useLogout";

function UserProfile({ user, theme, onThemeChange, onLoggedOut }) {
  const handleLogout = useLogout(onLoggedOut);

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
            <label htmlFor="profile-name">Name</label>
            <input
              id="profile-name"
              type="text"
              className="profile-value"