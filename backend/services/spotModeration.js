/**
 * services/spotModeration.js
 *
 * Automatic checks run on every newly shared spot (routes/userSpots.js).
 *
 * The checks never delete or reject a spot because of its content. They can
 * be wrong in both directions (a real street name that looks like a swear
 * word, a real spot the map data doesn't know about), so a spot that fails a
 * check is only HIDDEN and put in the admin's "Needs review" queue with the
 * reasons. A spot that passes every check is approved automatically.
 *
 *   - Bad language: the name and hours are checked against a word list that
 *     also catches look-alike spellings (sh1t, a$$ ...).
 *   - Morgantown area: the location must be in or around Morgantown.
 *   - Duplicate: no other shared spot within DUPLICATE_METERS.
 *   - Near a road: OpenStreetMap must show a road or parking area within
 *     ROAD_CHECK_METERS. If the map service can't be reached, this check is
 *     SKIPPED (and logged) rather than flagging the spot: the public server
 *     is often over capacity, and flagging would send every clean spot to an
 *     admin. The other checks still run, and users can still report fakes.
 *
 * Settings (environment variables, all optional):
 *   SPOT_ROAD_CHECK=off   skip the OpenStreetMap check entirely
 *   OVERPASS_URL          a different OpenStreetMap Overpass server
 */
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';
import pool from '../config/database.js';

export const MAX_SPOTS_PER_DAY = 5;      // per user, rolling 24 hours (a hard limit, not a flag)
export const DUPLICATE_METERS = 25;
export const ROAD_CHECK_METERS = 50;
export const REPORTS_TO_HIDE = 3;        // distinct users reporting a spot sends it back for review

// Morgantown and the surrounding area (the same box the frontend's address search uses)
export const MORGANTOWN_AREA = { south: 39.5, north: 39.75, west: -80.1, east: -79.8 };

const OVERPASS_TIMEOUT_MS = 10000;

const badWords = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

/** True if any of the texts contains a slur, swear word or look-alike spelling of one. */
export function hasBadLanguage(...texts) {
  return texts.some((text) => typeof text === 'string' && text !== '' && badWords.hasMatch(text));
}

export function isInMorgantownArea(lat, lng) {
  const a = MORGANTOWN_AREA;
  return lat >= a.south && lat <= a.north && lng >= a.west && lng <= a.east;
}

/** Distance in meters between two points (haversine formula). */
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Asks OpenStreetMap whether there is a road or parking area near the point.
 * @returns {Promise<boolean|null>} true / false, or null if the service couldn't answer
 */
export async function isNearRoadOrParking(lat, lng) {
  const url = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
  const r = ROAD_CHECK_METERS;
  const query =
    `[out:json][timeout:10];` +
    `(way(around:${r},${lat},${lng})[highway];nwr(around:${r},${lat},${lng})[amenity=parking];);` +
    `out count;`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'SpotScout/1.0',
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
    });
    if (!response.ok) return null;

    const data = await response.json();
    const total = Number(data?.elements?.[0]?.tags?.total);
    return Number.isFinite(total) ? total > 0 : null;
  } catch {
    return null; // network error, timeout, or a reply that isn't JSON
  }
}

/** Number of spots the user shared in the last 24 hours. */
export async function countRecentSpots(userId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS n FROM user_spots WHERE user_id = ? AND created_at > (NOW() - INTERVAL 1 DAY)',
    [userId]
  );
  return Number(rows[0]?.n ?? 0);
}

/** The id of a shared spot within DUPLICATE_METERS of the point, or null. */
async function findNearbySpot(lat, lng) {
  const box = 0.001; // about 110 m north-south, plenty for a 25 m check
  const [rows] = await pool.execute(
    `SELECT id, latitude, longitude FROM user_spots
     WHERE latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?`,
    [lat - box, lat + box, lng - box, lng + box]
  );
  const match = rows.find(
    (row) => distanceMeters(lat, lng, Number(row.latitude), Number(row.longitude)) <= DUPLICATE_METERS
  );
  return match ? match.id : null;
}

/**
 * Runs every check on a validated spot ({ name, hours, lat, lng }).
 * @returns {Promise<string[]>} reasons the spot needs a person to look at; empty = auto-approve
 */
export async function reviewNewSpot(spot) {
  const reasons = [];

  if (hasBadLanguage(spot.name, spot.hours)) {
    reasons.push('Name or hours may contain offensive language');
  }

  const inArea = isInMorgantownArea(spot.lat, spot.lng);
  if (!inArea) {
    reasons.push('Location is outside the Morgantown area');
  }

  const nearbyId = await findNearbySpot(spot.lat, spot.lng);
  if (nearbyId !== null) {
    reasons.push(`Within ${DUPLICATE_METERS} m of shared spot #${nearbyId} (possible duplicate)`);
  }

  // Only worth asking the map service about spots in the area
  if (inArea && process.env.SPOT_ROAD_CHECK !== 'off') {
    const nearRoad = await isNearRoadOrParking(spot.lat, spot.lng);
    if (nearRoad === false) {
      reasons.push(`No road or parking area within ${ROAD_CHECK_METERS} m on OpenStreetMap`);
    } else if (nearRoad === null) {
      // Unknown is not a reason to hold the spot: see the note at the top of this file
      console.warn(`Road check skipped for "${spot.name}": OpenStreetMap could not be reached`);
    }
  }

  return reasons;
}
