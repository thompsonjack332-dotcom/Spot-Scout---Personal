
import "./mainPage.css";

function MainPage() {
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
            <div className="map-label">
              <span className="map-icon">⌖</span>
              <h2>Map View</h2>
              <p>Your parking map will appear here.</p>
            </div>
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