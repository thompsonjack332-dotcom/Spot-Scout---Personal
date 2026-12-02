/**
 * scripts/buildWvuParkingLots.js
 *
 * Regenerates frontend/src/data/wvuParkingLots.js from WVU's public parking map.
 *
 *   npm run build-parking-data      (from the backend folder)
 *
 * Where the data comes from:
 *   - Positions, space counts and ParkMobile zones: WVU Transportation &
 *     Parking's public ArcGIS layer behind https://transportation.wvu.edu/parking
 *     ("WVU Parking & Transportation Guide" map). Each lot's pin is the centre
 *     of its outline on that map.
 *   - Lot names, hourly prices and enforcement hours: WVU's current parking
 *     pages (Downtown, Evansdale, Health Sciences), typed into the tables
 *     below because the map's own hours are from the 2024-25 map.
 *
 * When WVU publishes a new map: update LAYER_URL (and the tables below if
 * prices or names changed), run this script, and check a few pins on the map.
 */
import fs from 'node:fs';

const LAYER_URL =
  'https://services9.arcgis.com/oBiZycLxRnTJhJER/arcgis/rest/services/' +
  'WVU_Parking_Main_Campus_24_25_Online_Search/FeatureServer/0';
const OUTPUT = new URL('../../frontend/src/data/wvuParkingLots.js', import.meta.url);

const DOWNTOWN_HOURS = 'Enforced Mon–Fri, 6 AM–6 PM';
const EVANSDALE_HOURS = 'Enforced Mon–Fri, 8 AM–4 PM';
const NO_PERMIT = 'No permit required for short-term paid parking; follow posted restrictions';

// Hourly lots anyone can use. ST-2 and ST-5 are already in parkingLots.js (ids 6 and 7).
// ids continue after the hand-entered lots; never renumber them (favorites store ids).
const HOURLY_LOTS = {
  ST1: { id: 8, name: 'WVU Art Museum Short-Term Lot ST-1', price: '$1.25/hour', hours: EVANSDALE_HOURS, type: 'surface lot' },
  ST3: { id: 9, name: 'WVU Mountaineer Station Garage ST-3', price: '$1.50/hour', hours: 'Monitored 24 hours', type: 'garage' },
  ST4: { id: 10, name: 'WVU Student Rec Center Short-Term Lot ST-4', price: '$1.25/hour', hours: EVANSDALE_HOURS, type: 'surface lot' },
  ST6: { id: 11, name: 'WVU Water Tower Short-Term Lot ST-6', price: '$1.25/hour', hours: EVANSDALE_HOURS, type: 'surface lot' },
  ST7: { id: 12, name: 'WVU Campus Drive & Beechurst Short-Term Lot ST-7', price: '$1.25/hour', hours: DOWNTOWN_HOURS, type: 'surface lot' },
  ST8: { id: 13, name: 'WVU Erickson Alumni Center Short-Term Lot ST-8', price: '$1.25/hour', hours: `${EVANSDALE_HOURS}; no overnight parking`, type: 'surface lot' },
  ST9: { id: 14, name: 'WVU Evansdale Crossing Short-Term Lot ST-9', price: '$1.25/hour', hours: EVANSDALE_HOURS, type: 'surface lot' },
  ST10: { id: 15, name: 'WVU Falling Run Road Short-Term Lot ST-10', price: '$1.25/hour', hours: DOWNTOWN_HOURS, type: 'surface lot' },
  ST11: { id: 16, name: 'WVU Sunnyside Gated Garage ST-11', price: '$1.25/hour (7 AM–5 PM), $1.00/hour (5 PM–7 AM)', hours: 'Monitored 24 hours', type: 'garage' },
  Coliseum: {
    id: 17,
    name: 'WVU Coliseum Lot',
    price: '$2/day',
    hours: 'No overnight parking; limited during events and games',
    type: 'surface lot',
    permitRequirement: 'No permit required; first come, first served',
  },
};

// Permit lot names from WVU's parking pages. true = monitored 24 hours.
const PERMIT_LOTS = {
  1: ['White Hall', true], 2: ['Woodburn', false], 3: ['Vandalia', true], 5: ['Near Field', true],
  6: ['Maiden Lane', true], 7: ['Reynolds', false], 8: ['Brooks', true], 9: ['Mountainlair Garage', true],
  10: ['Life Sciences', true], 11: ['Reynolds', true], 12: ['Arnold on Price', true], 13: ['Daily Athenaeum', true],
  14: ['Gaskins House', true], 15: ['Downtown Facilities', true], 16: ['Student Services', false],
  17: ['Ming Hsieh', true], 18: ['UPlace', true], 19: ['Career Services', false], 20: ['Clark', true],
  21: ['Daily Athenaeum', true], 22: ['Grant St', true], 23: ['Stewart', true], '24A': ['Downtown Facilities', true],
  '24B': ['Downtown Facilities', true], 25: ['Mountainlair Loading Dock', true], 28: ['Morgan House', true],
  29: ['Knapp', true], 30: ['College Park', true], 31: ['Arnold', true], 32: ['Boreman', true],
  33: ['Dadisman', true], 34: ['Summit', true], 37: ['Fayette/University connector', true], 39: ['Summit', true],
  40: ['NRCCE', false], 41: ['Engineering Sciences', false], 42: ['College of Law', false],
  43: ['South Ag Sciences', false], 44: ['Evansdale Library', false], 45: ['Creative Arts Center', false],
  46: ['Greenhouse', false], 47: ['Ag Sciences Annex', false], 48: ['Behind Towers', true],
  49: ['Student Rec Center', false], 50: ['Allen and Percival Halls', false], 51: ['Art Museum', false],
  52: ['Chestnut Ridge Research', false], 53: ['Front of Towers', true], 54: ['Advanced Engineering Research', false],
  58: ['Lincoln Hall', true], 59: ['PRT', true], 61: ['Chestnut Research', true], 64: ['Erickson Alumni Center', true],
  65: ['UPD', true], 67: ['University Park', true], 68: ['University Park', true], 70: ['Creative Arts Center', true],
  72: ['Facilities Mgmt', true], 76: ['College of Law', false], 77: ['CPASS', false],
  78: ['Forensics Crime Scene houses', false], 79: ['Percival and Allen Halls', false], 80: ['HSC Facilities', false],
  81: ['Bottom of HSC', false], 84: ['HSC Biomedical Research', false], '84C': ['Contractor Lot HSC Biomedical', false],
  85: ['Chestnut Research', true], 86: ['Mountaineer Station Garage', true], 88: ['Suncrest Center', false],
  200: ['College of Law', false], 201: ['College of Law', false], 202: ['College of Law', false],
  OWP: ['One Waterfront Garage', true],
};

// On the map but not lots the public or permit holders use
const SKIP = new Set(['ST2', 'ST5', 'Arboretum', 'Patient']);

const CAMPUS = { D: 'Downtown', E: 'Evansdale', H: 'Health Sciences' };

const text = (value) => String(value ?? '').trim();
const number = (value) => (text(value) === '' ? null : Number(text(value)));
const round = (value) => Math.round(value * 1e5) / 1e5; // about 1 m

/** Centre of the largest ring of a GeoJSON polygon, as [lat, lng]. */
function centre(geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = null;
  let bestArea = 0;
  for (const [ring] of polygons) {
    let area = 0;
    let x = 0;
    let y = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[i + 1];
      const f = x0 * y1 - x1 * y0;
      area += f;
      x += (x0 + x1) * f;
      y += (y0 + y1) * f;
    }
    if (Math.abs(area) > bestArea) {
      bestArea = Math.abs(area);
      best = [y / (3 * area), x / (3 * area)];
    }
  }
  return best;
}

const response = await fetch(`${LAYER_URL}/query?where=1%3D1&outFields=*&outSR=4326&f=geojson`);
if (!response.ok) throw new Error(`WVU map request failed: ${response.status}`);
const { features } = await response.json();
if (!Array.isArray(features) || features.length === 0) throw new Error('WVU map returned no lots');

const hourlyLots = [];
const permitLots = [];
const unnamed = [];

for (const { properties: p, geometry } of features) {
  const lot = text(p.Lot_Num);
  if (!geometry || SKIP.has(lot)) continue;

  const [lat, lng] = centre(geometry);
  const common = {
    lat: round(lat),
    lng: round(lng),
    spaces: number(p.Spaces),
    campus: CAMPUS[text(p.Key_)[0]] ?? null,
  };

  if (HOURLY_LOTS[lot]) {
    const { id, ...info } = HOURLY_LOTS[lot];
    hourlyLots.push({
      id,
      ...info,
      lat: common.lat,
      lng: common.lng,
      permitRequirement: info.permitRequirement ?? NO_PERMIT,
      spaces: common.spaces,
      parkMobileZone: text(p.ParkM) || null,
    });
    continue;
  }

  const [label, allDay] = PERMIT_LOTS[lot] ?? [null, false];
  if (!label) unnamed.push(lot);
  permitLots.push({
    lot,
    name: label ? `WVU Permit Lot ${lot} – ${label}` : `WVU Permit Lot ${lot}`,
    ...common,
    hours: allDay ? 'Permit required 24 hours' : null,
  });
}

hourlyLots.sort((a, b) => a.id - b.id);
permitLots.sort((a, b) => a.lot.localeCompare(b.lot, undefined, { numeric: true }));
// Some lots are drawn as two separate areas; give each a unique key
const seen = {};
for (const lot of permitLots) {
  seen[lot.lot] = (seen[lot.lot] ?? 0) + 1;
  lot.key = seen[lot.lot] === 1 ? lot.lot : `${lot.lot}-${seen[lot.lot]}`;
}

const missing = Object.keys(HOURLY_LOTS).filter((code) => !hourlyLots.some((l) => l.id === HOURLY_LOTS[code].id));

const file = `/*
 * WVU parking lots - GENERATED by backend/scripts/buildWvuParkingLots.js.
 * Do not edit by hand: change the script and run \`npm run build-parking-data\` in backend.
 *
 * Sources:
 *   Positions, spaces, ParkMobile zones: WVU Transportation & Parking campus map
 *   (public ArcGIS layer WVU_Parking_Main_Campus_24_25_Online_Search).
 *   Names, hourly prices, enforcement hours: https://transportation.wvu.edu/parking
 *   (Downtown, Evansdale and Health Sciences parking pages).
 *
 * Prices and hours change; the map popups tell people to follow posted signs.
 */

// Hourly lots anyone can use (merged into parkingLots in parkingLots.js)
export const wvuHourlyLots = ${JSON.stringify(hourlyLots, null, 2)};

// Lots that need a WVU parking permit (shown on the map as grey dots)
export const wvuPermitLots = ${JSON.stringify(permitLots, null, 2)};
`;

fs.writeFileSync(OUTPUT, file);
console.log(`Wrote ${hourlyLots.length} hourly lots and ${permitLots.length} permit lots to ${OUTPUT.pathname}`);
if (missing.length) console.warn(`Not on the map (check the lot codes): ${missing.join(', ')}`);
if (unnamed.length) console.warn(`Permit lots without a name on WVU's pages (shown by number): ${unnamed.join(', ')}`);
