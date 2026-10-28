
import { describe, test, expect } from "vitest";
import {
  filterParkingLots,
  getParkingResultsMessage
} from "./filterParkingLots";

describe("Filter parking lots by user preferences", () => {
  const lots = [
    { id: 1, pricePerDay: 5, walkingMinutes: 10 },
    { id: 2, pricePerDay: 15, walkingMinutes: 5 },
    { id: 3, pricePerDay: 8, walkingMinutes: 20 },
    { id: 4, pricePerDay: 0, walkingMinutes: 5 }
  ];

  test("filters lots by maximum price", () => {
    const result = filterParkingLots(lots, 10, 30);
    expect(result.map(lot => lot.id)).toEqual([1, 3, 4]);
  });

  test("filters lots by maximum distance", () => {
    const result = filterParkingLots(lots, 20, 10);
    expect(result.map(lot => lot.id)).toEqual([1, 2, 4]);
  });

  test("returns no lots when none match", () => {
    const result = filterParkingLots(lots, 0, 0);
    expect(result).toEqual([]);
  });

  test("changing preferences changes results", () => {
    const first = filterParkingLots(lots, 10, 10);
    const second = filterParkingLots(lots, 20, 20);

    expect(first).not.toEqual(second);
    expect(first).toHaveLength(2);
    expect(second).toHaveLength(4);
  });
  test("shows a message when no lots match", () => {
  const result = filterParkingLots(lots, 0, 0);

  expect(getParkingResultsMessage(result))
    .toBe("No lots match your preferences");
});
});


