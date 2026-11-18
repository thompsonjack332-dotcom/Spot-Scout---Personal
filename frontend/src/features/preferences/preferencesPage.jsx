import { useEffect, useState } from "react";
import {
  Preferences,
  InvalidPreferenceError,
  FavoriteLimitError,
} from "./userPreferences_review";
import "./studentPreferences.css";
import { useNavigate } from "react-router-dom";


const API_URL = "http://localhost:5175";

const DEFAULT_PERMIT_TYPES = [
  "standard",
  "commuter",
  "residential",
  "accessible",
];

export default function StudentPreferences({
  student,
  preferences: existingPreferences,
  parkingLots = [],
  permitTypes = DEFAULT_PERMIT_TYPES,
  onSave,
}) {
  // Allows navigation back to the main page.
  const navigate = useNavigate();

  // Parents should pass a `key` tied to the student so this resets on change.
  const [preferences, setPreferences] = useState(() => {
    if (existingPreferences) return existingPreferences;
    if (student) return new Preferences(student);
    return null;
  });

  const [form, setForm] = useState(() =>
    preferences?.viewPreferences() ?? {
      student: null,
      budget: 0,
      maxWalkTime: 0,
      permitType: "standard",
      favoriteLots: [],
    }
  );

  const [selectedLot, setSelectedLot] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Track loading and database errors.
  // Only load from the server when no preferences were passed in and a student is set.
  const [loading, setLoading] = useState(!existingPreferences && Boolean(student));
  const [loadFailed, setLoadFailed] = useState(false);


  useEffect(() => {
    // Nothing to load: `loading` already started as false for this case.
    if (existingPreferences || !student) {
      return;
    }

    let cancelled = false;

    async function loadPreferences() {
    setLoading(true);
    setLoadFailed(false);

    try {
      // Get the user's saved preferences from MySQL.
      const response = await fetch(`${API_URL}/api/preferences`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Unable to load preferences.");
      }

      const saved = await response.json();

      // Match saved favorite IDs to parking lots.
      const favorites = saved.favoriteLotIds
        .map((id) => parkingLots.find((lot) => lot.id === id))
        .filter(Boolean);

      // Restore the saved values.
      const loaded = new Preferences(
        student,
        saved.budget,
        saved.maxWalkTime,
        favorites,
        saved.permitType
      );

      if (!cancelled) {
        setPreferences(loaded);
        setForm(loaded.viewPreferences());
      }
      } catch (err) {
      if (!cancelled) {
        setError(err.message);
        setLoadFailed(true);
      }
      } finally {
      if (!cancelled) setLoading(false);
      }
    }

    loadPreferences();

    return () => {
      cancelled = true;
    };
  }, [student, existingPreferences, parkingLots]);


  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
    setSuccess("");
  };

  const refreshForm = () => {
    setForm(preferences.viewPreferences());
  };

  // Validate and apply the form values to the Preferences instance.
    
  const handleSave = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!preferences) {
      setError("A student account is required.");
      return;
    }

    try {
      const budget = Number(form.budget);
      const walkTime = Number(form.maxWalkTime);

    // Validate the budget.
    if (
      form.budget === "" ||
      !Number.isFinite(budget) ||
      budget < 0 ||
      budget > 999999.99 ||
      Math.round(budget * 100) / 100 !== budget
    ) {
      throw new InvalidPreferenceError("Enter a valid budget (maximum 2 decimal places).");
    }

    // Validate walking time.
    if (
      form.maxWalkTime === "" ||
      !Number.isInteger(walkTime) ||
      walkTime < 0 ||
      walkTime > 2147483647
    ) {
      throw new InvalidPreferenceError("Enter a valid walking time.");
    }

    // Validate permit type.
    if (!DEFAULT_PERMIT_TYPES.includes(form.permitType)) {
      throw new InvalidPreferenceError("Invalid permit type.");
    }

    // Create preferences from the current form values.
    const updated = new Preferences(
      student,
      budget,
      walkTime,
      form.favoriteLots,
      form.permitType
    );

    const snapshot = updated.viewPreferences();
    const favoriteLotIds = snapshot.favoriteLots.map((lot) => lot.id);

    // Only numbered parking lots can be saved to MySQL.
    if (favoriteLotIds.some((id) => !Number.isSafeInteger(id) || id < 1)) {
      throw new InvalidPreferenceError("Invalid favorite parking lot.");
    }

    if (onSave) {
      // Use a provided saving function if available.
      await onSave(snapshot);
    } else {
      // Otherwise, save directly to the backend.
      const response = await fetch(`${API_URL}/api/preferences`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          budget: snapshot.budget,
          maxWalkTime: snapshot.maxWalkTime,
          permitType: snapshot.permitType,
          favoriteLotIds,
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to save preferences.");
      }
    }

    // Update the page after saving succeeds.
    setPreferences(updated);
    setForm(snapshot);
    setSuccess("Your parking preferences have been saved.");
  } catch (err) {
    setError(err.message || "Unable to save preferences.");
  }
  };


  // Add a lot using your existing Preferences class.
  const handleAddFavorite = () => {
    setError("");
    setSuccess("");

    if (!preferences) {
      setError("A student account is required.");
      return;
    }

    const lot = parkingLots.find(
      (item) =>
        String(item.id ?? item.name) === selectedLot
    );

    if (!lot) {
      setError("Please select a valid parking lot.");
      return;
    }

    try {
      const added = preferences.addFavoriteLot(lot);

      // Update favorites without clearing other unsaved changes.
      setForm((previous) => ({
        ...previous,
        favoriteLots: preferences.favoriteLots,
      }));
      setSelectedLot("");

      if (added) {
        setSuccess(`${lot.name ?? "Parking lot"} added to favorites.`);
      } else {
        setSuccess("This parking lot is already a favorite.");
      }
    } catch (err) {
      if (
        err instanceof FavoriteLimitError ||
        err instanceof InvalidPreferenceError
      ) {
        setError(err.message);
      } else {
        setError("Unable to add this parking lot.");
      }
    }
  };

  // Remove a lot using its ID or name.
  const handleRemoveFavorite = (lot) => {
    setError("");
    setSuccess("");

    try {
      preferences.removeFavoriteLot(lot);
      // Update favorites without clearing other unsaved changes.
      setForm((previous) => ({
        ...previous,
        favoriteLots: preferences.favoriteLots,
      }));
      setSuccess("Favorite parking lot removed.");
    } catch (err) {
      setError(err.message);
    }
  };

  // Restore the defaults defined in your Preferences class.
  const handleReset = () => {
    if (!preferences) {
      setError("A student account is required.");
      return;
    }

    preferences.resetPreferences();
    refreshForm();
    setError("");
    setSuccess("Preferences have been reset.");
  };

  
  // Wait until saved preferences are loaded.
  if (loading) {
    return (
      <main className="preferences-page">
        <p>Loading parking preferences...</p>
      </main>
    );
  }

  // Don't overwrite saved data if loading failed.
  if (loadFailed) {
    return (
      <main className="preferences-page">
        <p role="alert">{error}</p>
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate("/home")}
        >
          Back to Main Page
        </button>
      </main>
    );
  }


  return (
    <main className="preferences-page">
      <header className="preferences-header">
        <div>
          <p className="eyebrow">STUDENT DASHBOARD</p>
          <h1>Parking Preferences</h1>
          <p>
            Customize your parking options to find lots
            that fit your needs.
          </p>
        </div>
      </header>

      {error && (
        <div className="preferences-alert error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div
          className="preferences-alert success"
          role="status"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSave}>
        <section className="preferences-card">
          <h2>Parking limits</h2>
          <p className="section-description">
            Set your daily budget and preferred walking time.
          </p>

          <div className="form-field">
            <label htmlFor="budget">
              Maximum daily budget ($)
            </label>
            <input
              id="budget"
              type="number"
              min="0"
              step="0.01"
              value={form.budget}
              onChange={(event) =>
                updateForm("budget", event.target.value)
              }
              required
            />
            <small>
              Enter 0 if you only want free parking lots.
            </small>
          </div>

          <div className="form-field">
            <label htmlFor="maxWalkTime">
              Maximum walking time (minutes)
            </label>
            <input
              id="maxWalkTime"
              type="number"
              min="0"
              step="1"
              value={form.maxWalkTime}
              onChange={(event) =>
                updateForm("maxWalkTime", event.target.value)
              }
              required
            />
            <small>
              Only lots within this walking time will qualify.
            </small>
          </div>
        </section>

        <section className="preferences-card">
          <h2>Parking permit</h2>
          <p className="section-description">
            Choose the permit associated with your student account.
          </p>

          <div className="form-field">
            <label htmlFor="permitType">Permit type</label>
            <select
              id="permitType"
              value={form.permitType}
              onChange={(event) =>
                updateForm("permitType", event.target.value)
              }
              required
            >
              {permitTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="preferences-card">
          <div className="section-heading">
            <div>
              <h2>Favorite parking lots</h2>
              <p className="section-description">
                Your favorite lots appear first in suggestions.
              </p>
            </div>

            <span className="favorite-count">
              {form.favoriteLots.length}/5
            </span>
          </div>

          {form.favoriteLots.length === 0 ? (
            <p className="empty-state">
              You have not added any favorite parking lots.
            </p>
          ) : (
            <ul className="favorite-list">
              {form.favoriteLots.map((lot) => (
                <li key={String(lot.id ?? lot.name)}>
                  <div>
                    <strong>
                      {lot.name ?? `Parking lot ${lot.id}`}
                    </strong>
                    {lot.address && (
                      <small>{lot.address}</small>
                    )}
                  </div>

                  <button
                    type="button"
                    className="remove-button"
                    onClick={() => handleRemoveFavorite(lot)}
                    aria-label={`Remove ${lot.name ?? "parking lot"} from favorites`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          {form.favoriteLots.length < 5 && (
            <div className="add-favorite">
              <label htmlFor="parkingLot">
                Add a parking lot
              </label>

              <div className="add-favorite-controls">
                <select
                  id="parkingLot"
                  value={selectedLot}
                  onChange={(event) =>
                    setSelectedLot(event.target.value)
                  }
                >
                  <option value="">Select a parking lot</option>

                  {parkingLots
                    .filter(
                      (lot) =>
                        !form.favoriteLots.some(
                          (favorite) =>
                            (favorite.id ?? favorite.name) ===
                            (lot.id ?? lot.name)
                        )
                    )
                    .map((lot) => (
                      <option
                        key={String(lot.id ?? lot.name)}
                        value={String(lot.id ?? lot.name)}
                      >
                        {lot.name ?? `Parking lot ${lot.id}`}
                      </option>
                    ))}
                </select>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleAddFavorite}
                  disabled={!selectedLot}
                >
                  Add
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="preferences-actions">
          <button type="submit" className="primary-button">
            Save preferences
          </button>

          {/* Return to the main page */}
          <button type="button" className="secondary-button" onClick={() => navigate("/home")}>
            Back to Main Page
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={handleReset}
          >
            Reset preferences
          </button>
        </div>
      </form>
    </main>
  );
}
