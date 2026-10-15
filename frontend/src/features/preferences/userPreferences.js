/**
 * Student Preferences Component
 *
 * Stores parking preferences and suggests parking lots.
 * External parking and routing APIs are injected as dependencies.
 */

const MAX_FAVORITES = 5;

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
    budget = 0,
    walkTime = 0,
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
    this.#budget = 0;
    this.#walkTime = 0;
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

  // Set the maximum daily parking budget.

  setBudget(budget) {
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
  // The lot must have an ID or name.

  addFavoriteLot(lot) {
    if (
      !lot ||
      typeof lot !== "object" ||
      (!lot.id && !lot.name)
    ) {
      throw new InvalidPreferenceError(
        "A valid parking lot is required."
      );
    }

    const identifier = lot.id ?? lot.name;

    const alreadyFavorite = this.#favoriteLots.some(
      (favorite) =>
        (favorite.id ?? favorite.name) === identifier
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
      typeof lot === "object"
        ? lot?.id ?? lot?.name
        : lot;

    const index = this.#favoriteLots.findIndex(
      (favorite) =>
        (favorite.id ?? favorite.name) === identifier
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
    this.#budget = 0;
    this.#walkTime = 0;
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

    this.preferences = preferences;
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
      this.preferences.getReadOnlyPreferences();

    // Obtain lots from the parking data provider.
    const lots =
      await this.parkingProvider.getLotsNearDestination(
        destination
      );

    // Check permit compatibility, price, and walking time.
    const eligibleLots = await Promise.all(
      lots.map(async (lot) => {
        if (
          typeof lot.pricePerDay !== "number" ||
          !Number.isFinite(lot.pricePerDay) ||
          lot.pricePerDay < 0 ||
          lot.pricePerDay > prefs.budget
        ) {
          return null;
        }

        if (
          Array.isArray(lot.permitTypes) &&
          !lot.permitTypes.includes(prefs.permitType)
        ) {
          return null;
        }

        const walkTime =
          await this.routeProvider.getWalkingMinutes(
            lot,
            destination
          );

        if (
          !Number.isFinite(walkTime) ||
          walkTime < 0 ||
          walkTime > prefs.maxWalkTime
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
      prefs.favoriteLots.map(
        (lot) => lot.id ?? lot.name
      )
    );

    validLots.sort((a, b) => {
      const aFavorite = favoriteIds.has(a.id ?? a.name);
      const bFavorite = favoriteIds.has(b.id ?? b.name);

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

    return this.preferences.addFavoriteLot(lot);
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
