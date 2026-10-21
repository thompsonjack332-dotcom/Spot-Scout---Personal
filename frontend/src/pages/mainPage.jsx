import { useState } from "react";
import ParkingMap from "../components/parkingMap";
import { parkingLots } from "../data/parkingLots";
import { searchPlace, findNearestLots } from "../utils/locationSearch";
import "./mainPage.css";
import { NavLink } from "react-router-dom";

function MainPage() {
  const [searchText, setSearchText] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [nearestLots, setNearestLots] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");

  async function handleSearch(event) {
    event.preventDefault();

    if (searchText.trim() === "") {
      setSearchMessage("Please enter a location.");
      return;
    }

    setIsSearching(true);
    setSearchMessage("");

    try {
      const place = await searchPlace(searchText);

      if (!place) {
        setSearchMessage("No matching location found in Morgantown.");
        return;
      }

      setSearchResult(place);
      setNearestLots(findNearestLots(place, parkingLots));
    } catch {
      setSearchMessage("Location search is unavailable right now. Try again shortly.");
    } finally {
      setIsSearching(false);
    }
  }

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
          <form className="search-container" onSubmit={handleSearch}>
            <div className="search-row">
              <input
                type="text"
                placeholder="Search for a location..."
                aria-label="Search for a location"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
              <button className="search-button" type="submit" disabled={isSearching}>
                {isSearching ? "Searching..." : "Search"}
              </button>
            </div>

            {searchMessage && (
              <p className="search-message" role="status">
                {searchMessage}
              </p>
            )}
          </form>

          <div className="map-placeholder">
            <ParkingMap searchResult={searchResult} />
          </div>

          <div className="bottom-controls">
            <button className="share-button" type="button">
              + Share a Spot
            </button>
          </div>
        </div>

        <aside className="saved-panel">
          {searchResult && (
            <section className="nearest-lots">
              <h2>Nearest Parking</h2>
              <p className="saved-description">
                Closest lots to {searchResult.name.split(",")[0]}
              </p>

              <ul className="nearest-list">
                {nearestLots.map((lot) => (
                  <li key={lot.id} className="nearest-item">
                    <strong>{lot.name}</strong>
                    <span>{lot.distance.toFixed(2)} mi away</span>
                    <span>{lot.price}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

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