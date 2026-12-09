import { useState, useMemo, useEffect } from "react";
import { NavLink } from "react-router-dom";
import ParkingMap from "../components/parkingMap.jsx";
import { parkingSpots } from "../components/parkingSpots.js";
import { parkingLots } from "../data/parkingLots.js";
import { searchPlace, findNearestLots, filterLotsByBudget, filterLotsByWalkTime } from "../utils/locationSearch.js";
import AddSpotModal from "../features/userSpot/AddSpotModal.jsx";
import { useAddUserSpot } from "../features/userSpot/useAddUserSpot.js";
import "./mainPage.css";
import "./shareButton.css";
import {fetchSavedLocations, saveLocation, removeSavedLocation} from "../features/savedLocations/savedLocationServices.js";

// Placeholder account so the Share a Spot form can be tested before login
// returns a real user. Once login is wired in, use that user instead.
// The user needs a userID and a savedLocations array.

function getLocationKey(lot) {
  if (lot.isUserSpot) {
    return `user:${lot.spotID}`;
  }

  return `official:${lot.id ?? lot.name}`;
}

function MainPage({ onLogout, user, userPreferences }) {
  // Add-a-spot logic (UserSpot.addUserSpot + modal form + map markers)
  const {
    isOpen,
    awaitingInput,
    notice,
    userSpots,
    focus,
    startAddSpot,
    submit,
    cancel,
    removeSpot,
  } = useAddUserSpot({
    user: { ...user, userID: user?.id, savedLocations: user?.savedLocations ?? [] },
    officialSpots: parkingSpots,
  });

  const [savedKeys, setSavedKeys] = useState([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savedError, setSavedError] = useState("");
  const [busyKey, setBusyKey] = useState(null);

  // Load saved locations when the logged-in account changes.
  useEffect(() => {
    let cancelled = false;

    setSavedKeys([]);
    setSavedLoading(true);
    setSavedError("");

    fetchSavedLocations()
      .then((keys) => {
        if (!cancelled) setSavedKeys(keys);
      })
      .catch((error) => {
        if (!cancelled) setSavedError(error.message);
      })
      .finally(() => {
        if (!cancelled) setSavedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Save or remove a parking spot.
  async function toggleSavedLocation(lot) {
    if (busyKey !== null || savedLoading) return;

    const key = getLocationKey(lot);
    const alreadySaved = savedKeys.includes(key);

    setBusyKey(key);
    setSavedError("");

    try {
      if (alreadySaved) {
        await removeSavedLocation(key);
        setSavedKeys((current) =>
          current.filter((item) => item !== key)
        );
      } else {
        await saveLocation(key);
        setSavedKeys((current) =>
          current.includes(key) ? current : [...current, key]
        );
      }
    } catch (error) {
      setSavedError(error.message);
    } finally {
      setBusyKey(null);
    }
  }



  // Combine official parking lots with approved user-created spots
  // so both can appear in Nearest Parking search results.
  const allParkingLots = useMemo(() => {
    const sharedLots = userSpots.map((spot) => ({
      id: `user-${spot.spotID}`,
      spotID: spot.spotID,
      name: spot.name,
      location: spot.location,
      position: [spot.location.lat, spot.location.lng],
      lat: spot.location.lat,
      lng: spot.location.lng,
      price: spot.price,
      hours: spot.hours,
      isUserSpot: true,
    }));

    return [...parkingLots, ...sharedLots];
  }, [userSpots]);
  
  const savedLots = useMemo(() => {
  return allParkingLots.filter((lot) =>
    savedKeys.includes(getLocationKey(lot))
  );
}, [allParkingLots, savedKeys]);

  // Location search state
  const [searchText, setSearchText] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [selectedLot, setSelectedLot] = useState(null);

  // Nearest lots are calculated from the search result and preferences,
  // so there is no need to store them in state.
  
  // Calculate nearest lots using both official parking lots
  // and approved user-created spots.
  const nearestLots = useMemo(() => {
    if (!searchResult) {
      return [];
    }

    const matchingLots = userPreferences
      ? filterLotsByWalkTime(
          filterLotsByBudget(
            allParkingLots,
            userPreferences.budget
          ),
          searchResult,
          userPreferences.maxWalkTime
        )
      : allParkingLots;

    return findNearestLots(
      searchResult,
      matchingLots,
      3,
      userPreferences?.favoriteLots ?? []
    );
  }, [searchResult, userPreferences, allParkingLots]);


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
setSelectedLot(null);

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
          <NavLink to="/home" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Main Page</NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>User Profile</NavLink>
          <NavLink to="/preferences" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Parking Preferences</NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>Admin</NavLink>
          )}
          {/* Signed-in user chip: initial in a circle, email beside it */}
          <div className="user-chip" title={`Logged in as ${user?.email ?? ""}`}>
            <span className="user-avatar" aria-hidden="true">
              {(user?.username ?? user?.email ?? "?").charAt(0).toUpperCase()}
            </span>
            <span className="user-email">{user?.email}</span>
          </div>

          <button type="button" className="logout-button" onClick={onLogout}>Logout</button>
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
              <ParkingMap
                userSpots={userSpots}
                onSpotHidden={removeSpot}
                focus={focus}
                searchResult={searchResult}
                selectedLot={selectedLot}
                
                  visibleLots={
                    userPreferences
                      ? searchResult
                        ? filterLotsByWalkTime(
                            filterLotsByBudget(parkingLots, userPreferences.budget),
                            searchResult,
                            userPreferences.maxWalkTime
                          )
                        : filterLotsByBudget(parkingLots, userPreferences.budget)
                      : parkingLots
                  }
              />
          </div>

          
<div className="bottom-controls">
  <button
    className="share-button"
    type="button"
    onClick={startAddSpot}
    disabled={isOpen}
  >
    + Share a Spot
  </button>

  {!isOpen && notice && (
    <p role="status" className={`map-notice ${notice.type}`}>
      {notice.text}
    </p>
  )}
</div>

        </div>

        <aside className="saved-panel">
          {searchResult && (
            <ul className="nearest-list">
              {nearestLots.map((lot) => {
                const key = getLocationKey(lot);
                const isSaved = savedKeys.includes(key);

                return (
                  <li key={lot.id}>
                    <div className="nearest-result">
                      <button
                        type="button"
                        className="nearest-item"
                        onClick={() => setSelectedLot({ ...lot })}
                      >
                        <strong>{lot.name}</strong>

                        {lot.isUserSpot && (
                          <span>Added by a user</span>
                        )}

                        <span>{lot.distance.toFixed(2)} mi away</span>

                        <span>
                          {typeof lot.price === "number"
                            ? lot.price === 0
                              ? "Free"
                              : `$${lot.price.toFixed(2)}/hour`
                            : lot.price}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="save-location-button"
                        disabled={savedLoading || busyKey !== null}
                        onClick={() => toggleSavedLocation(lot)}
                        aria-label={
                          isSaved
                            ? `Remove ${lot.name} from saved locations`
                            : `Save ${lot.name}`
                        }
                      >
                        {isSaved ? "★ Saved" : "☆ Save"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

        
          <h2>Saved Locations</h2>
          <p className="saved-description">
            Your bookmarked parking spots appear here.
          </p>

          {savedError && (
            <p className="search-message" role="alert">
              {savedError}
            </p>
          )}

          {savedLoading ? (
            <p className="saved-description">
              Loading saved locations...
            </p>
          ) : savedLots.length > 0 ? (
            <ul className="saved-location-list">
              {savedLots.map((lot) => (
                <li key={getLocationKey(lot)}>
                  <div className="saved-location-row">
                    <button
                      type="button"
                      className="nearest-item"
                      onClick={() => setSelectedLot({ ...lot })}
                    >
                      <strong>{lot.name}</strong>

                      {lot.isUserSpot && (
                        <span>Added by a user</span>
                      )}
                    </button>

                    <button
                      type="button"
                      className="save-location-button"
                      onClick={() => toggleSavedLocation(lot)}
                      disabled={savedLoading || busyKey !== null}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : !savedError && savedKeys.length === 0 ? (
            <div className="saved-placeholder">
              <span className="saved-icon">☆</span>
              <p>No saved locations yet</p>
            </div>
          ) : (
            <p className="saved-description">
              Some saved locations are unavailable or still loading.
            </p>
          )}
  
        </aside>
      </section>

      {isOpen && (
        <AddSpotModal
          awaitingInput={awaitingInput}
          notice={notice}
          onSubmit={submit}
          onCancel={cancel}
        />
      )}
    </main>
  );
}

export default MainPage;