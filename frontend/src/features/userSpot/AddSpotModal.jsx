/*
 * Modal form for adding a User Spot (card #45).
 *
 * Usage (see parkingMap.jsx):
 *   {isOpen && (
 *     <AddSpotModal
 *       awaitingInput={awaitingInput}
 *       notice={notice}
 *       onSubmit={submit}
 *       onCancel={cancel}
 *     />
 *   )}
 *
 * It is mounted fresh each time it opens, so the form always starts empty.
 * Price is sent as text; UserSpot.addUserSpot checks and converts it.
 *
 * Code written with help from Claude (Anthropic). Nathan Dursa.
 */

import { useEffect, useState } from "react";
import "./AddSpotModal.css";

function AddSpotModal({ awaitingInput, notice, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    name: "",
    address: "",
    price: "",
    hours: "",
  });

  // Escape closes the modal (only while the user can still cancel)
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape" && awaitingInput) {
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [awaitingInput, onCancel]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!awaitingInput) return;
    onSubmit(values);
  }

  return (
    <div
      className="add-spot-overlay"
      onClick={() => awaitingInput && onCancel()}
    >
      <div
        className="add-spot-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-spot-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="add-spot-title">Add a parking spot</h2>
        <p className="add-spot-hint">
          Add a free lot or street parking that is not in the official data.
        </p>

        <form onSubmit={handleSubmit}>
          <label>
            Spot name *
            <input
              name="name"
              type="text"
              value={values.name}
              onChange={handleChange}
              placeholder="Free lot behind the library"
              required
              disabled={!awaitingInput}
            />
          </label>

          <label>
            Address *
            <input
              name="address"
              type="text"
              value={values.address}
              onChange={handleChange}
              placeholder="Street address in Morgantown"
              required
              disabled={!awaitingInput}
            />
          </label>

          <label>
            Price ($, enter 0 if free) *
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={values.price}
              onChange={handleChange}
              placeholder="0"
              required
              disabled={!awaitingInput}
            />
          </label>

          <label>
            Hours
            <input
              name="hours"
              type="text"
              value={values.hours}
              onChange={handleChange}
              placeholder="Mon-Fri 8am-5pm"
              disabled={!awaitingInput}
            />
          </label>

          {notice && (
            <p role="alert" className={`add-spot-notice ${notice.type}`}>
              {notice.text}
            </p>
          )}

          <div className="add-spot-actions">
            <button type="button" onClick={onCancel} disabled={!awaitingInput}>
              Cancel
            </button>
            <button type="submit" disabled={!awaitingInput}>
              {awaitingInput ? "Add spot" : "Checking address..."}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddSpotModal;