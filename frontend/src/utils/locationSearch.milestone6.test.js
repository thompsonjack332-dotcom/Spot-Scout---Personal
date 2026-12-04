
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  searchPlace,
  findNearestLots,
  filterLotsByBudget,
  filterLotsByWalkTime,
  estimatedWalkingMinutes,
} from "./locationSearch";

const destination = { lat: 39.634, lng: -79.953 };

const close = (id, delta = 0.0002) => ({
  id,
  name: `Close ${id}`,
  lat: destination.lat + delta,
  lng: destination.lng,
});

const far = (id, delta = 0.03) => ({
  id,
  name: `Far ${id}`,
  lat: destination.lat + delta,
  lng: destination.lng,
});

// --------------------------------
// findNearestLots() - Loop Testing
// --------------------------------

describe("findNearestLots() - Loop Testing", () => {
  it("NL-01: tests 0 lots", () => {
    expect(findNearestLots(destination, [], 4)).toEqual([]);
  });

  it("NL-02: tests 1 lot", () => {
    const result = findNearestLots(destination, [close(1)], 4);

    expect(result).toHaveLength(1);
    expect(result[0]).toHaveProperty("distance");
  });

  it("NL-03: tests 2 lots", () => {
    const testLots = [far(1), close(2)];
    const result = findNearestLots(destination, testLots, 4);

    expect(result.map((lot) => lot.id)).toEqual([2, 1]);
  });

  it("NL-04: tests 4 lots", () => {
    const testLots = [
      far(1, 0.03),
      close(2, 0.0002),
      far(3, 0.02),
      close(4, 0.001),
    ];

    const result = findNearestLots(destination, testLots, 4);

    expect(result.map((lot) => lot.id)).toEqual([2, 4, 3, 1]);
  });

  it("NL-05: prioritizes favorite parking lots", () => {
    const testLots = [far(1), close(2)];
    const favorites = [{ id: 1 }];

    const result = findNearestLots(
      destination,
      testLots,
      2,
      favorites
    );

    expect(result.map((lot) => lot.id)).toEqual([1, 2]);
  });
});

// ------------------------------------
// filterLotsByBudget() - Extra Tests
// ------------------------------------

describe("filterLotsByBudget() - Additional Tests", () => {
  it("SB-11: no budget limit", () => {
    const testLots = [
      { id: 1, price: "$20/hour" },
    ];

    expect(filterLotsByBudget(testLots, null)).toBe(testLots);
  });

  it("SB-08: price exactly at budget limit", () => {
    const testLots = [
      { id: 1, price: "$10/hour" },
    ];

    expect(filterLotsByBudget(testLots, 10)).toHaveLength(1);
  });

  it("SB-14: unrecognized price format", () => {
    const testLots = [
      { id: 1, price: "Unknown" },
    ];

    expect(filterLotsByBudget(testLots, 10)).toEqual([]);
  });

  it("SB-18: uses highest listed hourly rate", () => {
    const testLots = [
      {
        id: 1,
        price: "$5/hour weekdays; $15/hour weekends",
      },
      {
        id: 2,
        price: "$8/hour",
      },
    ];

    const result = filterLotsByBudget(testLots, 10);

    expect(result.map((lot) => lot.id)).toEqual([2]);
  });
});

// -------------------------------------
// filterLotsByWalkTime() - Loop Testing
// -------------------------------------

describe("filterLotsByWalkTime() - Loop Testing", () => {
  const maxMinutes = 10;

  it("WT-01: tests 0 lots", () => {
    expect(
      filterLotsByWalkTime([], destination, maxMinutes)
    ).toEqual([]);
  });

  it("WT-02: tests 1 lot", () => {
    const testLots = [close(1)];

    const result = filterLotsByWalkTime(
      testLots,
      destination,
      maxMinutes
    );

    expect(result.map((lot) => lot.id)).toEqual([1]);
  });

  it("WT-03: tests 2 lots", () => {
    const testLots = [
      close(1),
      far(2),
    ];

    const result = filterLotsByWalkTime(
      testLots,
      destination,
      maxMinutes
    );

    expect(result.map((lot) => lot.id)).toEqual([1]);
  });

  it("WT-04: tests 4 lots", () => {
    const testLots = [
      close(1, 0.0002),
      far(2, 0.02),
      close(3, 0.001),
      far(4, 0.03),
    ];

    const result = filterLotsByWalkTime(
      testLots,
      destination,
      maxMinutes
    );

    expect(result.map((lot) => lot.id)).toEqual([1, 3]);
  });

  it("WT-05: exactly at walking-time limit", () => {
    const boundaryLot = far(1, 0.01);

    const exactLimit = estimatedWalkingMinutes(
      boundaryLot,
      destination
    );

    const result = filterLotsByWalkTime(
      [boundaryLot],
      destination,
      exactLimit
    );

    expect(result).toHaveLength(1);
  });

  it("WT-06: no walking-time limit", () => {
    const testLots = [
      close(1),
      far(2),
    ];

    expect(
      filterLotsByWalkTime(testLots, destination, null)
    ).toBe(testLots);
  });
});

// ------------------------------------
// searchPlace() - Additional Tests
// ------------------------------------

describe("searchPlace() - Additional Tests", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("SP-02: handles network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network offline"))
    );

    await expect(
      searchPlace("Mountainlair")
    ).rejects.toThrow("Network offline");
  });

  it("SP-04: handles invalid JSON response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockRejectedValue(
          new SyntaxError("Invalid JSON")
        ),
      })
    );

    await expect(
      searchPlace("Mountainlair")
    ).rejects.toThrow("Invalid JSON");
  });

  it("SP-07: removes extra spaces from search", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    vi.stubGlobal("fetch", fetchMock);

    await searchPlace("  Mountainlair  ");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const requestUrl = fetchMock.mock.calls[0][0];

    expect(
      new URL(requestUrl).searchParams.get("q")
    ).toBe("Mountainlair");
  });
});

function applyBothFilters(lots, maxBudget = 10, maxMinutes = 10) {
  return filterLotsByWalkTime(
    filterLotsByBudget(lots, maxBudget),
    destination,
    maxMinutes
  );
}

describe("Milestone 6 - Combined Filtering and Edge Cases", () => {
  it("SB-07: excludes a lot over both limits", () => {
    const lots = [
      { id: 1, price: "$15/hour", lat: 39.67, lng: -79.953 },
    ];

    expect(applyBothFilters(lots)).toEqual([]);
  });

  it("SB-08: includes a lot exactly at both limits", () => {
    const lot = {
      id: 1,
      price: "$10/hour",
      lat: 39.644,
      lng: -79.953,
    };

    const exactLimit = estimatedWalkingMinutes(lot, destination);

    const result = applyBothFilters([lot], 10, exactLimit);

    expect(result.map((lot) => lot.id)).toEqual([1]);
  });

  it("SB-13: rejects a numeric price", () => {
    const lots = [
      { id: 1, price: 5 },
    ];

    expect(filterLotsByBudget(lots, 10)).toEqual([]);
  });

  it("SB-19: includes two eligible parking lots", () => {
    const lots = [
      { id: 1, price: "$5/hour", lat: 39.6342, lng: -79.953 },
      { id: 2, price: "$8/hour", lat: 39.635, lng: -79.953 },
    ];

    const result = applyBothFilters(lots);

    expect(result.map((lot) => lot.id)).toEqual([1, 2]);
  });

  it("SB-09: filters four mixed parking lots", () => {
    const lots = [
      { id: 1, price: "$5/hour", lat: 39.6342, lng: -79.953 },
      { id: 2, price: "$20/hour", lat: 39.6342, lng: -79.953 },
      { id: 3, price: "$7/hour", lat: 39.67, lng: -79.953 },
      { id: 4, price: "$8/hour", lat: 39.635, lng: -79.953 },
    ];

    const result = applyBothFilters(lots);

    expect(result.map((lot) => lot.id)).toEqual([1, 4]);
  });

  it("SB-15: returns no eligible parking lots", () => {
    const lots = [
      { id: 1, price: "$15/hour", lat: 39.67, lng: -79.953 },
    ];

    expect(applyBothFilters(lots)).toEqual([]);
  });
});

// this code was made using AI and reviewd by maverick