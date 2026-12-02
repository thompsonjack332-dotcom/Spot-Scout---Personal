/**
 * Student Preferences Component
 *
 * Stores parking preferences and suggests parking lots.
 * External parking and routing APIs are injected as dependencies.
 */


import { filterLotsByBudget } from "../../utils/locationSearch.js";

const MAX_FAVORITES = 5;

// A lot is identified by its ID, or by its name if it has no ID.
const lotKey = (lot) => lot?.id ?? lot?.name;

// -----------------------------
// Custom errors
// -----------------------------

class InvalidPreferenceError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvalidPreferenceError";
  }
}

class FavoriteLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = "FavoriteLimitError";
  }
}

// -----------------------------
// Preferences class
// -----------------------------

class Preferences {
  #student;
  #budget;
  #walkTime;
  #permitType;
  #favoriteLots;

  constructor(
    student,
    budget = null,
    walkTime = null,
    favorites = [],
    permitType = "standard"

  ) {
    if (!student) {
      throw new InvalidPreferenceError(
        "A student account is required."
      );
    }

    if (!Array.isArray(favorites)) {
      throw new InvalidPreferenceError(
        "Favorites must be an array."
      );
    }

    if (favorites.length > MAX_FAVORITES) {
      throw new FavoriteLimitError(
        "You can save up to 5 favorite lots."
      );
    }

    this.#student = student;
    this.#budget = null;
    this.#walkTime = null;
    this.#permitType = "standard";
    this.#favoriteLots = [];

    this.setBudget(budget);
    this.setMaxWalkTime(walkTime);
    this.setPermitType(permitType);

    favorites.forEach((lot) => this.addFavoriteLot(lot));
  }

  // Read-only getters

  get student() {
    return this.#student;
  }

  get budget() {
    return this.#budget;
  }

  get maxWalkTime() {
    return this.#walkTime;
  }

  get permitType() {
    return this.#permitType;
  }

  get favoriteLots() {
    return this.#favoriteLots.map((lot) => ({ ...lot }));
  }

  
// Set the maximum hourly parking price (0 means free lots only).

  setBudget(budget) {
  if (budget === null) {
    this.#budget = null;
    return;
  }

  if (
    typeof budget !== "number" ||
    !Number.isFinite(budget) ||
    budget < 0
  ) {
    throw new InvalidPreferenceError(
      "Budget must be a non-negative number."
    );
  }

  this.#budget = budget;
}

  // Set the maximum walking time in minutes.

 setMaxWalkTime(minutes) {
  if (minutes === null) {
    this.#walkTime = null;
    return;
  }

  if (
    !Number.isInteger(minutes) ||
    minutes < 0
  ) {
    throw new InvalidPreferenceError(
      "Walking time must be a non-negative integer."
    );
  }

  this.#walkTime = minutes;
}

  // Set the student's permit type.

  setPermitType(permitType) {
    if (
      typeof permitType !== "string" ||
      permitType.trim() === ""
    ) {
      throw new InvalidPreferenceError(
        "A valid permit type is required."
      );
    }

    this.#permitType = permitType.trim();
  }

  // Add a favorite parking lot.
  // The lot must have an ID or name (an ID of 0 is allowed).

  addFavoriteLot(lot) {
    if (
      !lot ||
      typeof lot !== "object" ||
      (lot.id == null && !lot.name)
    ) {
      throw new InvalidPreferenceError(
        "A valid parking lot is required."
      );
    }

    const alreadyFavorite = this.#favoriteLots.some(
      (favorite) => lotKey(favorite) === lotKey(lot)
    );

    if (alreadyFavorite) {
      return false;
    }

    if (this.#favoriteLots.length >= MAX_FAVORITES) {
      throw new FavoriteLimitError(
        "You can save up to 5 favorite lots."
      );
    }

    this.#favoriteLots.push({ ...lot });
    return true;
  }

  // Remove a favorite by its ID or name.

  removeFavoriteLot(lot) {
    const identifier =
      typeof lot === "object" ? lotKey(lot) : lot;

    const index = this.#favoriteLots.findIndex(
      (favorite) => lotKey(favorite) === identifier
    );

    if (index === -1) {
      throw new InvalidPreferenceError(
        "Favorite lot was not found."
      );
    }

    this.#favoriteLots.splice(index, 1);
  }

  // Reset preferences to their initial values.

  resetPreferences() {
  this.#budget = null;
  this.#walkTime = null;
  this.#permitType = "standard";
  this.#favoriteLots = [];
}

  // Return a read-only snapshot for suggestion code.

  getReadOnlyPreferences() {
    return Object.freeze({
      budget: this.#budget,
      maxWalkTime: this.#walkTime,
      permitType: this.#permitType,
      favoriteLots: Object.freeze(
        this.favoriteLots.map((lot) =>
          Object.freeze(lot)
        )
      )
    });
  }

  // Return preferences for the settings screen.

  viewPreferences() {
    return {
      student: this.#student,
      budget: this.#budget,
      maxWalkTime: this.#walkTime,
      permitType: this.#permitType,
      favoriteLots: this.favoriteLots
    };
  }
}

// -----------------------------
// Parking suggestion service
// -----------------------------

class ParkingSuggestionService {
  #preferences;

  constructor(preferences, parkingProvider, routeProvider) {
    if (
      !preferences ||
      !parkingProvider ||
      !routeProvider
    ) {
      throw new Error(
        "Preferences, parking provider, and route provider are required."
      );
    }

    this.#preferences = preferences;
    this.parkingProvider = parkingProvider;
    this.routeProvider = routeProvider;
  }

  // Find affordable, nearby parking lots.
  // Destination is the student's intended destination.

  async getSuggestions(destination) {
    if (!destination) {
      throw new Error("A destination is required.");
    }

    const prefs =
      this.#preferences.getReadOnlyPreferences();

    // Obtain lots from the parking data provider.
    const lots =
      await this.parkingProvider.getLotsNearDestination(
        destination
      );

    // If the provider returns something unexpected, suggest nothing.
    if (!Array.isArray(lots)) {
      return [];
    }

    // Check permit compatibility, price, and walking time.
    const eligibleLots = await Promise.all(
      lots.map(async (lot) => {
          const affordableLots = filterLotsByBudget([lot], prefs.budget);

          if (affordableLots.length === 0) {
            return null;
          }
        
        // Skip lots that don't accept the student's permit type.
        if (Array.isArray(lot.permitTypes) && !lot.permitTypes.some((type) =>typeof type === "string" && 
        type.toLowerCase() === prefs.permitType.toLowerCase())) 
        {
          return null;
        }
        // If one route lookup fails, skip that lot instead of
        // failing the whole search.
        let walkTime;
        try {
          walkTime =
            await this.routeProvider.getWalkingMinutes(
              lot,
              destination
            );
        } catch {
          return null;
        }

        if (
          !Number.isFinite(walkTime) ||
          walkTime < 0 ||
          (prefs.maxWalkTime != null && walkTime > prefs.maxWalkTime)
        ) {
          return null;
        }

        return {
          ...lot,
          walkingMinutes: walkTime
        };
      })
    );

    // Remove lots that did not meet the requirements.
    const validLots = eligibleLots.filter(
      (lot) => lot !== null
    );

    // Put favorites first, then sort by walking time.
    const favoriteIds = new Set(
      prefs.favoriteLots.map(lotKey)
    );

    validLots.sort((a, b) => {
      const aFavorite = favoriteIds.has(lotKey(a));
      const bFavorite = favoriteIds.has(lotKey(b));

      if (aFavorite !== bFavorite) {
        return aFavorite ? -1 : 1;
      }

      return a.walkingMinutes - b.walkingMinutes;
    });

    return validLots;
  }

  // Validate a lot against the parking provider before saving it.

  async addFavoriteLot(lotId) {
    const lot = await this.parkingProvider.getLotById(
      lotId
    );

    if (!lot) {
      throw new InvalidPreferenceError(
        "This parking lot could not be verified."
      );
    }

    return this.#preferences.addFavoriteLot(lot);
  }
}

// -----------------------------
// Export classes for other files
// -----------------------------

export {
  Preferences,
  ParkingSuggestionService,
  InvalidPreferenceError,
  FavoriteLimitError
};

// Code was generated using ChatGPT via submitting pseudocode from Milestone 4
// Revised with suggestions from Claude (Anthropic)
