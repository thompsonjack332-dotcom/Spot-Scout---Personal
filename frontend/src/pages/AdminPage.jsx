/*
 * Admin page: review the parking spots users have shared.
 * Approve real spots; delete fake ones or ones with hateful or abusive text.
 * Only reachable by admins (see App.jsx); the server enforces it too.
 */
import { useCallback, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { approveSpot, deleteSpot, fetchSpotsForReview } from "../features/admin/adminServices.js";
import { useLogout } from "../utils/useLogout";
import "./mainPage.css";
import "./userProfile.css";
import "./adminPage.css";

const FILTERS = [
  { value: "pending", label: "Needs review" },
  { value: "approved", label: "Approved" },
  { value: "", label: "All" },
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function formatPrice(price) {
  return price === 0 ? "Free" : `$${price.toFixed(2)}`;
}

function mapLink({ lat, lng }) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

function AdminPage({ user, onLoggedOut }) {
  const handleLogout = useLogout(onLoggedOut);

  const [filter, setFilter] = useState("pending");
  const [spots, setSpots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");

  // State is only set after the request finishes (setLoading(true) happens
  // where the filter changes), so this is safe to call from an effect.
  const loadSpots = useCallback(
    () =>
      fetchSpotsForReview(filter || undefined)
        .then(setSpots, (error) => {
          setMessage(error.message);
          setSpots([]);
        })
        .finally(() => setLoading(false)),
    [filter]
  );

  useEffect(() => {
    loadSpots();
  }, [loadSpots]);

  async function handleApprove(spot) {
    setBusyId(spot.spotID);
    setMessage("");
    try {
      await approveSpot(spot.spotID);
      setMessage(`Approved "${spot.name}".`);
      await loadSpots();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(spot) {
    if (!window.confirm(`Delete "${spot.name}" posted by ${spot.createdByUsername}? This cannot be undone.`)) {
      return;
    }
    setBusyId(spot.spotID);
    setMessage("");
    try {
      await deleteSpot(spot.spotID);
      setMessage(`Deleted "${spot.name}".`);
      setSpots((current) => current.filter((s) => s.spotID !== spot.spotID));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="profile-page admin-page">
      <header className="top-bar">
        <h1 className="logo">Spot Scout</h1>

        <nav className="top-navigation" aria-label="Main navigation">
          <NavLink to="/home" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Main Page</NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>User Profile</NavLink>
          <NavLink to="/preferences" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Preferences</NavLink>
          <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Admin</NavLink>

          <div className="user-chip" title={`Logged in as ${user?.email ?? ""}`}>
            <span className="user-avatar" aria-hidden="true">
              {(user?.username ?? user?.email ?? "?").charAt(0).toUpperCase()}
            </span>
            <span className="user-email">{user?.email}</span>
          </div>

          <button type="button" className="logout-button" onClick={handleLogout}>Logout</button>
        </nav>
      </header>

      <section className="profile-content">
        <div className="admin-heading">
          <h2>Review Shared Spots</h2>
          <p>
            Spots that pass the automatic checks go on the map without you. These are
            the ones a person needs to look at: flagged by a check, or reported by
            several users. The checks can be wrong, so read the reasons, then approve
            spots that are real and clean, and delete fake or abusive ones.
          </p>
        </div>

        <div className="admin-filters" role="tablist" aria-label="Filter spots">
          {FILTERS.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={`admin-filter ${filter === value ? "active" : ""}`}
              onClick={() => {
                if (value === filter) return;
                setMessage("");
                setLoading(true);
                setFilter(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {message && <p className="admin-message" role="status">{message}</p>}

        {loading ? (
          <p>Loading spots...</p>
        ) : spots.length === 0 ? (
          <p className="admin-empty">
            {filter === "pending"
              ? "Nothing needs a person right now. New spots that pass the checks go straight on the map."
              : "No spots to show."}
          </p>
        ) : (
          <ul className="admin-spot-list">
            {spots.map((spot) => (
              <li key={spot.spotID} className="admin-spot">
                <div className="admin-spot-main">
                  <div className="admin-spot-title">
                    <h3>{spot.name}</h3>
                    <span className={`admin-status ${spot.status}`}>
                      {spot.status === "pending"
                        ? "Needs review"
                        : spot.autoApproved ? "Auto-approved" : "Approved"}
                    </span>
                  </div>

                  {spot.status === "pending" && (
                    <div className="admin-flags">
                      <strong>Why it needs review:</strong>
                      {spot.flagReasons.length > 0 ? (
                        <ul>
                          {spot.flagReasons.map((reason) => <li key={reason}>{reason}</li>)}
                        </ul>
                      ) : (
                        <p>Shared before the automatic checks were added.</p>
                      )}
                    </div>
                  )}

                  {spot.reports.length > 0 && (
                    <div className="admin-reports">
                      <strong>User reports ({spot.reports.length}):</strong>
                      <ul>
                        {spot.reports.map((report) => (
                          <li key={`${report.reportedBy}-${report.reportedAt}`}>
                            &ldquo;{report.reason}&rdquo; &mdash; {report.reportedBy}, {formatDate(report.reportedAt)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <dl className="admin-spot-details">
                    <dt>Price</dt><dd>{formatPrice(spot.price)}</dd>
                    <dt>Hours</dt><dd>{spot.hours || "Not given"}</dd>
                    <dt>Location</dt>
                    <dd>
                      <a href={mapLink(spot.location)} target="_blank" rel="noopener noreferrer">
                        {spot.location.lat.toFixed(5)}, {spot.location.lng.toFixed(5)} (view map)
                      </a>
                    </dd>
                    <dt>Posted by</dt><dd>{spot.createdByUsername} ({spot.createdByEmail})</dd>
                    <dt>Posted</dt><dd>{formatDate(spot.createdAt)}</dd>
                    {spot.reviewedBy && (
                      <><dt>Approved by</dt><dd>{spot.reviewedBy}, {formatDate(spot.reviewedAt)}</dd></>
                    )}
                  </dl>
                </div>

                <div className="admin-spot-actions">
                  {spot.status === "pending" && (
                    <button
                      type="button"
                      className="admin-approve"
                      onClick={() => handleApprove(spot)}
                      disabled={busyId !== null}
                    >
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-delete"
                    onClick={() => handleDelete(spot)}
                    disabled={busyId !== null}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default AdminPage;
