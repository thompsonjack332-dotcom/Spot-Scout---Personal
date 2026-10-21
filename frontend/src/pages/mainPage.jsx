import ParkingMap from "../components/parkingMap";
import "./mainPage.css";
import { NavLink } from "react-router-dom";

function MainPage() {
  return (
    <main className="main-page">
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
        </nav>

      </header>

      <section className="main-layout">
        <div className="map-section">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search for a location..."
              aria-label="Search for a location"
            />
          </div>

          <div className="map-placeholder">
            <ParkingMap />
          </div>

          <div className="bottom-controls">
            <button className="share-button" type="button">
              + Share a Spot
            </button>
          </div>
        </div>

        <aside className="saved-panel">
          <h2>Saved Locations</h2>
          <p className="saved-description">
            Your saved parking spots will appear here.
          </p>

          <div className="saved-placeholder">
            <span className="saved-icon">☆</span>
            <p>No saved locations yet</p>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default MainPage;
//this code was made using AI and Maverick looked over it to make sure there were no errors
//or bug