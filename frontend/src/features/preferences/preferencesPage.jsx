import React, { useEffect, useState } from "react";
import {
  Preferences,
  InvalidPreferenceError,
  FavoriteLimitError,
} from "../Preferences";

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

  // Load the student's existing preferences.
  useEffect(() => {
    try {
      const instance =
        existingPreferences ??
        (student ? new Preferences(student) : null);

      setPreferences(instance);
      setForm(instance?.viewPreferences() ?? {
        student: null,
        budget: 0,
        maxWalkTime: 0,
        permitType: "standard",
        favoriteLots: [],
      });
      setError("");
      setSuccess("");
    } catch (err) {
      setError(err.message);
    }
  }, [student, existingPreferences]);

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
      if (
        form.budget === "" ||
        !Number.isFinite(Number(form.budget)) ||
        Number(form.budget) < 0
      ) {
        throw new InvalidPreferenceError(
          "Budget must be a non-negative number."
        );
      }

      if (
        form.maxWalkTime === "" ||
        !Number.isInteger(Number(form.maxWalkTime)) ||
        Number(form.maxWalkTime) < 0
      ) {
        throw new InvalidPreferenceError(
          "Walking time must be a non-negative integer."
        );
      }

      preferences.setBudget(Number(form.budget));
      preferences.setMaxWalkTime(Number(form.maxWalkTime));
      preferences.setPermitType(form.permitType);

      const snapshot = preferences.viewPreferences();

      // Optional callback for saving to your backend.
      if (onSave) {
        await onSave(snapshot);
      }

      refreshForm();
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

      refreshForm();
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
      refreshForm();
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

  if (!preferences) {
    return (
      <main className="preferences-page">
        <h1>Student Parking Preferences</h1>
        <p>Please provide a student account to continue.</p>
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
