/*
 * Services for UserSpot.addUserSpot (card #45) and server saving (card #64).
 *
 * UserSpot never talks to the network or the database directly. It uses the
 * "services" object built here (see the shape documented at the top of
 * UserSpot.js). Only the pieces addUserSpot needs are included.
 *
 * Spots are saved with POST /api/spots and loaded with GET /api/spots.
 * The requests use relative URLs, so the Vite proxy forwards them to the backend.
 *
 * Code written with help from Claude (Anthropic).
 */

import { UserSpot } from "./UserSpot.js";

const API_URL = (import.meta.env.VITE_BACKEND_API_URL || "").replace(/\/+$/, "");
const SPOTS_URL = `${API_URL}/api/spots`;

// Distance in meters between two { lat, lng } points (haversine formula)
function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Turn an address into { lat, lng }, or null if it can't be found.
// Uses OpenStreetMap's free Nominatim search, limited to the Morgantown area
// (the same box the backend's "outside the Morgantown area" check uses).
// Without the limit, a short name like "Rec center" matched places in other
// states. To use openrouteservice through the backend instead, replace this
// one function. Nothing else needs to change.
async function geocodeAddress(address) {
  const url =
    "https://nominatim.openstreetmap.org/search?" +
    new URLSearchParams({
      q: address,
      format: "json",
      limit: "1",
      viewbox: "-80.1,39.75,-79.8,39.5", // left, top, right, bottom
      bounded: "1", // only return places inside the viewbox
    });

  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;

    const results = await response.json();
    if (!Array.isArray(results) || results.length === 0) return null;

    const lat = parseFloat(results[0].lat);
    const lng = parseFloat(results[0].lon);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    return null; // network error: treated the same as "address not found"
  }
}

// Send a new spot to the server (POST /api/spots).
// Returns { spotID, status, message }, { error } when the server refuses it
// (e.g. the daily limit), or null if the request fails.
//
// Body sent:    { name, location: { lat, lng }, price, hours, createdBy }
// Reply read:   { spotID, status: "approved" | "pending", message }
//               (the ID is also accepted as { id } or { spot: { spotID | id } })
async function createSpotOnServer({ name, location, price, hours, createdBy }) {
  try {
    const response = await fetch(SPOTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "include", // send the session cookie so the server knows who is logged in
      body: JSON.stringify({
        name,
        location,
        price,
        hours,
        createdBy: createdBy?.userID ?? null, // send the ID only, not the whole user object
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Spot creation failed:", response.status);
      // Pass on messages meant for the user (too many spots today, invalid details)
      return response.status === 429 || response.status === 400
        ? { error: data?.error ?? "Could not add spot" }
        : null;
    }

    const spotID = data?.spotID ?? data?.id ?? data?.spot?.spotID ?? data?.spot?.id ?? null;
    if (spotID == null) return null;
    return { spotID, status: data?.status ?? "approved", message: data?.message ?? null };
  } catch (error) {
    console.error("Unable to create spot:", error);
    return null; // network error: addUserSpot shows "Could not add spot"
  }
}

// Turn one spot from the server into a UserSpot, or null if it is unusable.
// Accepts location as { lat, lng } or as separate lat and lng fields.
function toUserSpot(raw) {
  if (!raw || typeof raw !== "object") return null;

  const location = raw.location ?? { lat: raw.lat, lng: raw.lng };
  const lat = Number(location?.lat);
  const lng = Number(location?.lng);
  const price = Number(raw.price);
  const spotID = raw.spotID ?? raw.id;

  if (spotID == null || !raw.name || !Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(price)) {
    return null;
  }

  return new UserSpot(spotID, raw.name, { lat, lng }, price, raw.hours ?? "", raw.createdBy ?? null);
}

// Load all saved user spots from the server (GET /api/spots).
// Returns an array of UserSpot objects, or null if the request fails.
// Accepts a plain array or { spots: [...] }.
export async function fetchUserSpots() {
  try {
    const response = await fetch(SPOTS_URL, {
      headers: {
        Accept: "application/json"
      },
      credentials: "include"
    });

    if (!response.ok) {
      console.error(
        "Failed to load shared spots:",
        response.status,
        response.statusText,
        response.url
      );
      return null;
    }

    const data = await response.json();
    const list = Array.isArray(data) ? data : data?.spots;

    if (!Array.isArray(list)) {
      console.error("Unexpected response format for shared spots:", data);
      return null;
    }

    return list.map(toUserSpot).filter(Boolean);
  } catch (error) {
    console.error("Unable to fetch shared spots:", error);
    return null;
  }
}

/**
 * @param {object} options
 * @param {object} options.ui            the ui hooks (modal prompt, messages, map)
 * @param {Array}  options.officialSpots the official parking spots, each with position: [lat, lng]
 */
export function createUserSpotServices({ ui, officialSpots }) {
  return {
    auth: {
      // Replace with the real login check once login is connected
      async isLoggedIn(user) {
        return Boolean(user);
      },
    },

    parkingSearch: {
      geocode: geocodeAddress,

      // A spot within 25 meters of an official spot counts as a duplicate
      async isInOfficialParkingData(location) {
        return officialSpots.some(
          (spot) =>
            distanceMeters(location, { lat: spot.position[0], lng: spot.position[1] }) < 25
        );
      },
    },

    savedLocations: {
      createSpot: createSpotOnServer,
    },

    ui,
  };
}