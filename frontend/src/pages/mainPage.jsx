import ParkingMap from "../components/parkingMap";
import { parkingSpots } from "../components/parkingSpots";
import AddSpotModal from "../features/userSpot/AddSpotModal.jsx";
import { useAddUserSpot } from "../features/userSpot/useAddUserSpot.js";
import "./mainPage.css";
import "./shareButton.css";

// Placeholder account so the Share a Spot form can be tested before login
// returns a real user. Once login is wired in, use that user instead.
// The user needs a userID and a savedLocations array.
const DEMO_USER = { userID: "demo-user", savedLocations: [] };

function MainPage() {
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
  } = useAddUserSpot({ user: DEMO_USER, officialSpots: parkingSpots });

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
            />
          </div>

          <div className="map-placeholder">
            <ParkingMap userSpots={userSpots} focus={focus} />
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

            {/* Result message shown after the modal closes (spot added, error, ...) */}
            {!isOpen && notice && (
              <p role="status" className={`map-notice ${notice.type}`}>
                {notice.text}
              </p>
            )}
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
//this code was made using AI and Maverick looked over it to make sure there were no errors
//or bug
// Share a Spot button wired to UserSpot.addUserSpot with help from Claude (Anthropic).