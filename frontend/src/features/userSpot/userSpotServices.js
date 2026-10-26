/*
 * Services for UserSpot.addUserSpot (card #45).
 *
 * UserSpot never talks to the network or the database directly. It uses the
 * "services" object built here (see the shape documented at the top of
 * UserSpot.js). Only the pieces addUserSpot needs are included.
 *
 * Code written with help from Claude (Anthropic). Nathan Dursa.
 */

// Spots get IDs starting at 1001. Spots live in memory only, so they reset on
// page refresh until the backend can store them.
let nextSpotID = 1000;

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
// Uses OpenStreetMap's free Nominatim search, biased toward Morgantown.
// To use openrouteservice through the backend instead, replace this one
// function. Nothing else needs to change.
async function geocodeAddress(address) {
  const url =
    "https://nominatim.openstreetmap.org/search?" +
    new URLSearchParams({
      q: address,
      format: "json",
      limit: "1",
      viewbox: "-80.1,39.75,-79.8,39.5", // left, top, right, bottom
      bounded: "0",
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
      // Replace with a call to the backend when it can store spots.
      // It must return the new spot's ID, or null if saving fails.
      async createSpot() {
        nextSpotID += 1;
        return nextSpotID;
      },
    },

    ui,
  };
}