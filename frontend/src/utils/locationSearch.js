/*
 * Location search helpers for the main page search bar
 *
 * Place lookups use OpenStreetMap's Nominatim service:
 * https://nominatim.org/release-docs/latest/api/Search/
 * Its usage policy allows at most 1 request per second, so only search
 * when the user submits the form, never on every keystroke.
 */

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

// Box around Morgantown (left, top, right, bottom) so results stay local
const MORGANTOWN_VIEWBOX = "-80.02,39.68,-79.88,39.58";

const EARTH_RADIUS_MILES = 3958.8;

// Look up a typed place and return { name, lat, lng }, or null if nothing matched
export async function searchPlace(query) {
  const requestedPlace = query.trim();

  if (requestedPlace === "") {
    return null;
  }

  const params = new URLSearchParams({
    q: requestedPlace,
    format: "json",
    limit: "1",
    viewbox: MORGANTOWN_VIEWBOX,
    bounded: "1",
  });

  const response = await fetch(`${NOMINATIM_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Location search failed (${response.status})`);
  }

  const results = await response.json();

  if (results.length === 0) {
    return null;
  }

  return {
    name: results[0].display_name,
    lat: Number(results[0].lat),
    lng: Number(results[0].lon),
  };
}

// Straight-line distance in miles between two { lat, lng } points
export function distanceInMiles(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const latChange = toRadians(to.lat - from.lat);
  const lngChange = toRadians(to.lng - from.lng);

  const a =
    Math.sin(latChange / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(lngChange / 2) ** 2;

  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(a));
}

// Return the closest lots to a point, each with an added distance field
export function findNearestLots(point, lots, count = 3) {
  return lots
    .map((lot) => ({ ...lot, distance: distanceInMiles(point, lot) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count);
}
