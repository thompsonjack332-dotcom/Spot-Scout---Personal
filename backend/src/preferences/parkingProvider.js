
const OVERPASS_URL =
  process.env.OVERPASS_URL ||
  "https://overpass-api.de/api/interpreter";

class OpenStreetMapParkingProvider {
  async #queryOverpass(query) {
    const response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "StudentParkingApp/1.0"
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(25000)
    });

    if (!response.ok) {
      throw new Error(
        `Overpass request failed: ${response.status}`
      );
    }

    return response.json();
  }

  #normalizeLot(element) {
    const tags = element.tags ?? {};
    const point = element.center ?? element;

    if (
      !Number.isFinite(point.lat) ||
      !Number.isFinite(point.lon)
    ) {
      return null;
    }

    // Only use prices and permit information when explicitly
    // supplied by a trusted data source or known OSM tags.
    const fee = tags.fee?.toLowerCase();

    return {
      id: `${element.type}/${element.id}`,
      name: tags.name || "Unnamed parking",
      lat: point.lat,
      lng: point.lon,
      parkingType:
        tags.parking || tags.amenity || "parking",

      // Unknown is not the same as free.
      pricePerDay:
        fee === "no" ? 0 : null,

      // OSM access tags do not necessarily specify a
      // student's permit eligibility.
      permitTypes: [],

      access: tags.access ?? null,
      fee: tags.fee ?? null
    };
  }

  async getLotsNearDestination(
    destination,
    radiusMeters = 3000
  ) {
    const lat = Number(destination?.lat);
    const lng = Number(destination?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      throw new Error(
        "Destination must contain valid lat and lng coordinates."
      );
    }

    const radius = Math.max(
      100,
      Math.min(Number(radiusMeters) || 3000, 5000)
    );

    const query = `
      [out:json][timeout:20];
      nwr["amenity"="parking"]
        (around:${radius},${lat},${lng});
      out center tags;
    `;

    const result = await this.#queryOverpass(query);

    return (result.elements ?? [])
      .map((element) => this.#normalizeLot(element))
      .filter(Boolean);
  }

  async getLotById(lotId) {
    // IDs returned by this provider have forms such as
    // node/123, way/456, or relation/789.
    const match = /^([a-z]+)\/(\d+)$/.exec(
      String(lotId)
    );

    if (!match) return null;

    const [, type, rawId] = match;
    const id = Number(rawId);

    if (
      !["node", "way", "relation"].includes(type) ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      return null;
    }

    const query = `
      [out:json][timeout:15];
      ${type}(${id});
      out center tags;
    `;

    const result = await this.#queryOverpass(query);
    const element = result.elements?.[0];

    if (!element || element.tags?.amenity !== "parking") {
      return null;
    }

    return this.#normalizeLot(element);
  }
}

module.exports = { OpenStreetMapParkingProvider };
