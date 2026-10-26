import { describe, it, expect, vi, afterEach } from "vitest";
import {
  searchPlace,
  distanceInMiles,
  findNearestLots,
} from "./locationSearch";

const lots = [
  { id: 1, name: "Far Lot", lat: 39.65, lng: -79.97 },
  { id: 2, name: "Close Lot", lat: 39.6341, lng: -79.9531 },
  { id: 3, name: "Middle Lot", lat: 39.638, lng: -79.9555 },
];

const mountainlair = { lat: 39.634, lng: -79.953 };

describe("distanceInMiles", () => {
  it("returns 0 for the same point", () => {
    expect(distanceInMiles(mountainlair, mountainlair)).toBe(0);
  });

  it("measures about 69 miles per degree of latitude", () => {
    const oneDegreeNorth = { lat: mountainlair.lat + 1, lng: mountainlair.lng };

    expect(distanceInMiles(mountainlair, oneDegreeNorth)).toBeCloseTo(69.1, 0);
  });
});

describe("findNearestLots", () => {
  it("sorts lots from closest to farthest and adds a distance", () => {
    const nearest = findNearestLots(mountainlair, lots);

    expect(nearest.map((lot) => lot.name)).toEqual([
      "Close Lot",
      "Middle Lot",
      "Far Lot",
    ]);
    expect(nearest[0].distance).toBeLessThan(nearest[1].distance);
  });

  it("only returns the requested number of lots", () => {
    expect(findNearestLots(mountainlair, lots, 2)).toHaveLength(2);
  });

  it("does not change the original lots", () => {
    findNearestLots(mountainlair, lots);

    expect(lots[0]).not.toHaveProperty("distance");
  });
});

describe("searchPlace", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null for a blank search without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await searchPlace("   ")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("converts the first result into a name and coordinates", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          { display_name: "Mountainlair, Morgantown", lat: "39.634", lon: "-79.953" },
        ],
      })
    );

    expect(await searchPlace("Mountainlair")).toEqual({
      name: "Mountainlair, Morgantown",
      lat: 39.634,
      lng: -79.953,
    });
  });

  it("returns null when nothing matches", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => [] })
    );

    expect(await searchPlace("nowhere")).toBeNull();
  });

  it("throws when the API request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    await expect(searchPlace("Mountainlair")).rejects.toThrow("503");
  });
});
