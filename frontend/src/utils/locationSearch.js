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


function getLotCoordinates(lot) {
  if (lot.location) {
    return lot.location;
  }

  if (Array.isArray(lot.position)) {
    return {
      lat: lot.position[0],
      lng: lot.position[1]
    };
  }

  return {
    lat: lot.lat,
    lng: lot.lng
  };
}

// Return the closest lots to a point, each with an added distance field
export function findNearestLots(point, lots, count = 3, favoriteLots = []) {
  const favoriteIds = new Set(
    favoriteLots.map((lot) => lot.id ?? lot.name)
  );

  return lots
    .map((lot) => {const coordinates = getLotCoordinates(lot);
      return {
        ...lot,
        lat: Number(coordinates.lat),
        lng: Number(coordinates.lng),
        distance: distanceInMiles(point, coordinates)
      };
    })
    .filter((lot) => Number.isFinite(lot.distance))

    .sort((a, b) => {
      const aFavorite = favoriteIds.has(a.id ?? a.name);
      const bFavorite = favoriteIds.has(b.id ?? b.name);

      if (aFavorite !== bFavorite) {
        return aFavorite ? -1 : 1;
      }

      return a.distance - b.distance;
    })
    .slice(0, count);
}
// Return parking lots that meet the user's maximum hourly price.
// Lots with unknown prices are excluded.
export function filterLotsByBudget(lots, budget) {
  if (budget == null) {
    return lots;
  }

  return lots.filter((lot) => {
    // User-created spots have numeric prices.
    if (typeof lot.price === "number") {
      return Number.isFinite(lot.price) &&
             lot.price <= budget;
    }

    // Free official parking lots.
    if (
      typeof lot.price === "string" &&
      lot.price.trim().toLowerCase() === "free"
    ) {
      return true;
    }

    if (typeof lot.price !== "string") {
      return false;
    }

    // Official parking lots can have multiple hourly rates.
    const rates = [
      ...lot.price.matchAll(/\$(\d+(?:\.\d+)?)\/hour/g)
    ];

    if (rates.length === 0) {
      return false;
    }

    const highestRate = Math.max(
      ...rates.map((match) => Number(match[1]))
    );

    return highestRate <= budget;
  });
}

 // Estimate walking time using straight-line distance.
 // Assumes a walking speed of 3 miles per hour.
 export function estimatedWalkingMinutes(from, to) {
   const distance = distanceInMiles(from, to);
   return (distance / 3) * 60;
 }


// Return lots within the user's estimated maximum walking time.

export function filterLotsByWalkTime(lots, destination, maxWalkTime) {
  if (maxWalkTime == null) {
    return lots;
  }

  return lots.filter((lot) => {
    const coordinates = getLotCoordinates(lot);

    const walkingMinutes = estimatedWalkingMinutes(
      coordinates,
      destination
    );

    return Number.isFinite(walkingMinutes) &&
           walkingMinutes <= maxWalkTime;
  });
}


// Permit type is informational only and does not filter parking lots.
export function filterLotsByPermit(lots) {
  return lots;
}