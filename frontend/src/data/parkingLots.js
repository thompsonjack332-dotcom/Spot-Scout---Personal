
/*
 * Parking lot data for the Morgantown Parking App
 * Issue #29 - Create Parking Lot Data File
 *
 * Sources:
 * https://www.parkmpa.com/parking-info/
 * https://www.parkmpa.com/
 * https://mountainlair.wvu.edu/services/parking
 * https://students.wvu.edu/
 * https://mapcarta.com/W117906301
 * https://mapcarta.com/W117996454
 * https://mapcarta.com/W117906335
 * https://mapcarta.com/W106856471
 * https://mapcarta.com/W106856488
 * https://police.wvu.edu/clery-act/crime-and-fire-log
 *
 * Coordinates identify parking facilities, not necessarily entrances.
 * Prices are informational and may change.
 * Hours describe access unless enforcement hours are specified.
 *
 * The rest of WVU's hourly lots (ids 8 and up) come from wvuParkingLots.js,
 * which is generated from WVU's parking map. Lot ids are saved as users'
 * favorites, so never renumber or reuse one.
 */
import { wvuHourlyLots } from "./wvuParkingLots.js";

const handEnteredLots = [
  {
    id: 1,
    name: "Spruce Street Parking Garage",
    lat: 39.62927,
    lng: -79.9542,
    price: "$0.75/hour",
    hours: "Open 24/7",
    type: "garage",
    permitRequirement: "No permit required for hourly public parking",
  },
  {
    id: 2,
    name: "University Avenue Parking Garage",
    lat: 39.6308,
    lng: -79.95699,
    price: "$0.75/hour (6 AM–6 PM), $1.00/hour (6 PM–6 AM)",
    hours: "Open 24/7",
    type: "garage",
    permitRequirement: "No permit required for hourly public parking",
  },
  {
    id: 3,
    name: "Pleasant Street Parking Garage",
    lat: 39.62907,
    lng: -79.95799,
    price: "Check posted rates",
    hours: "Open 24/7",
    type: "garage",
    permitRequirement: "Not specified",
  },
  {
    id: 4,
    name: "Wharf Street Parking Garage",
    lat: 39.62773,
    lng: -79.9608,
    price: "$0.75/hour",
    hours: "Open 24/7",
    type: "garage",
    permitRequirement: "No permit required for hourly public parking",
  },
  {
    id: 5,
    name: "Willey Street Lot G",
    lat: 39.63221,
    lng: -79.95316,
    price: "$0.75/hour",
    hours: "Metered parking; check posted restrictions",
    type: "surface lot",
    permitRequirement: "No permit required for metered public parking",
  },
  {
    id: 6,
    name: "WVU Mountainlair Short-Term Lot ST-2",
    lat: 39.634049,
    lng: -79.953009,
    price: "$1.50/hour; free weekends",
    hours: "Enforced Mon–Fri, 6 AM–6 PM",
    type: "garage",
    permitRequirement: "No permit required for short-term paid parking; follow posted restrictions",
    spaces: 249,
    parkMobileZone: "5217",
  },
  {
    id: 7,
    name: "WVU Sunnyside Short-Term Lot ST-5",
    lat: 39.638035,
    lng: -79.95553,
    price: "$1.25/hour; free weekends",
    hours: "Enforced Mon–Fri, 6 AM–6 PM",
    type: "surface lot",
    permitRequirement: "No permit required for short-term paid parking; follow posted restrictions",
    spaces: 64,
    parkMobileZone: "5211",
  },
];

export const parkingLots = [...handEnteredLots, ...wvuHourlyLots];

export default parkingLots;
