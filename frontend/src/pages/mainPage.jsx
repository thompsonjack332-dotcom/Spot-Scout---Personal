import ParkingMap from "../components/parkingMap";
import "./mainPage.css";
import "./mainPage_searchresults.css";
import React, { useState } from "react"; // 1. Import useState
import { SearchBar } from "../components/SearchBar"; // 2. Import your search logic function (adjust path if needed)
function MainPage() {
  // 3. Set up local states for the user input and the filtered results
    const [enteredLocation, setEnteredLocation] = useState("");
    const [searchResults, setSearchResults] = useState([]);

    // Mock data structures to satisfy your SearchBar function parameters
    const [user, setUser] = useState({ preferences: { price: 20, distance: 5 } });
    const [addNewLocation, setAddNewLocation] = useState(false);

    // Mock handler functions required by your SearchBar parameters
    const AddUserSpot = (location) => { return { name: location, id: Date.now() }; };
    const findParkingSpots = (location) => { 
      //Testing datatbase code will be changed later to handle full database
      const sampleDatabase = [
      { name: "Downtown Garage A", price: 12, distance: 2 },
      { name: "Main Street Lot", price: 15, distance: 1 },
      { name: "Campus Side Parking", price: 8, distance: 4 },
      { name: "Premium VIP Deck", price: 45, distance: 0.5 }, // Too expensive! (Filtered out)
      { name: "Faraway Outer Lot", price: 5, distance: 12 }
      ];
      return sampleDatabase.filter(spot => 
            spot.name.toLowerCase().includes(location.toLowerCase())
        );
    };


    // 4. Handle triggering the search function
    const handleSearch = (locationValue) => {
        // Ensure we only execute the search logic if there is text typed in
        if (!locationValue || typeof locationValue !== "string") {
            setSearchResults([]);
            return;
        }

        const results = SearchBar(
            locationValue,
            user,
            addNewLocation,
            AddUserSpot,
            findParkingSpots
        );
        
        // If your SearchBar filters items and returns an array, save it to state
        if (results && Array.isArray(results)) {
            setSearchResults(results); 
        }
    };
  return (
    <main className="main-page">
      <header className="top-bar">
        <h1 className="logo">Spot Scout</h1>

        <nav className="top-navigation" aria-label="Main navigation">
          <span className="nav-item active">Main Page</span>
          <span className="nav-item">User Profile</span>
        </nav>
      </header>

      <section className="main-layout">
        <div className="map-section">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search for a location..."
              aria-label="Search for a location"
              value={enteredLocation}
              onChange={(e) => {
                const newValue = e.target.value;
                setEnteredLocation(newValue);
                handleSearch(newValue); // Passes the fresh text string instantly
                }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch(enteredLocation); 
                }
              }}
            />
          </div>

          <div className="map-placeholder">
            <ParkingMap />
          </div>

         <div className="search-results-list">
          {searchResults.length > 0 ? (
            <div className="search-results-section">
              <h3>Matching Spots</h3>
              <ul className="search-results-list">
              {searchResults.map((spot, index) => (
                <li key={spot.id || index} className="search-results-item">
                  <div className="spot-title">{spot.name || "Unnamed Spot"}</div>
                  <div className="spot-details">${spot.price}/hr • {spot.distance} miles away</div>
                </li>
              ))}
              </ul>
            </div>
            ) : (
            enteredLocation.trim() !== "" && (
            <p className="no-results-message">No affordable spots nearby match that name.</p>
            ))}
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