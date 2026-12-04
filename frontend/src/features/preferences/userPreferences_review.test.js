import { describe, test, expect, beforeEach, vi } from 'vitest';
import {
  Preferences,
  ParkingSuggestionService,
  InvalidPreferenceError,
  FavoriteLimitError,
} from './userPreferences_review.js';

const lot = (id, extra = {}) => ({ id, name: `Lot ${id}`, ...extra });

describe('Preferences', () => {
  let prefs;
  beforeEach(() => {
    prefs = new Preferences('student1');
  });

  describe('constructor', () => {
    test('starts with default values', () => {
      expect(prefs.student).toBe('student1');
      expect(prefs.budget).toBeNull();
      expect(prefs.maxWalkTime).toBeNull();
      expect(prefs.permitType).toBe('standard');
      expect(prefs.favoriteLots).toEqual([]);
    });

    test('accepts starting values', () => {
      const p = new Preferences('s', 12, 8, [lot(1)], 'commuter');
      expect(p.budget).toBe(12);
      expect(p.maxWalkTime).toBe(8);
      expect(p.permitType).toBe('commuter');
      expect(p.favoriteLots).toHaveLength(1);
    });

    test('requires a student', () => {
      expect(() => new Preferences()).toThrow(InvalidPreferenceError);
    });

    test('requires favorites to be an array', () => {
      expect(() => new Preferences('s', 0, 0, 'nope')).toThrow(InvalidPreferenceError);
    });

    test('rejects more than 5 favorites', () => {
      const six = [1, 2, 3, 4, 5, 6].map((i) => lot(i));
      expect(() => new Preferences('s', 0, 0, six)).toThrow(FavoriteLimitError);
    });
  });

  describe('setBudget', () => {
    test('accepts a valid budget', () => {
      prefs.setBudget(10);
      expect(prefs.budget).toBe(10);
    });

    test('accepts 0 (free lots only)', () => {
      prefs.setBudget(0);
      expect(prefs.budget).toBe(0);
    });

    test.each([-1, '5', NaN, Infinity])('rejects %p', (bad) => {
      expect(() => prefs.setBudget(bad)).toThrow(InvalidPreferenceError);
    });
  });

  describe('setMaxWalkTime', () => {
    test('accepts a valid number of minutes', () => {
      prefs.setMaxWalkTime(15);
      expect(prefs.maxWalkTime).toBe(15);
    });

    test.each([-1, 2.5, '10', NaN])('rejects %p', (bad) => {
      expect(() => prefs.setMaxWalkTime(bad)).toThrow(InvalidPreferenceError);
    });
  });

  describe('setPermitType', () => {
    test('trims whitespace', () => {
      prefs.setPermitType('  commuter ');
      expect(prefs.permitType).toBe('commuter');
    });

    test.each(['', '   ', 5, null])('rejects %p', (bad) => {
      expect(() => prefs.setPermitType(bad)).toThrow(InvalidPreferenceError);
    });
  });

  describe('favorite lots', () => {
    test('adds a favorite and returns true', () => {
      expect(prefs.addFavoriteLot(lot(1))).toBe(true);
      expect(prefs.favoriteLots).toHaveLength(1);
    });

    test('ignores a duplicate and returns false', () => {
      prefs.addFavoriteLot(lot(1));
      expect(prefs.addFavoriteLot(lot(1))).toBe(false);
      expect(prefs.favoriteLots).toHaveLength(1);
    });

    test('allows a lot with an id of 0', () => {
      expect(prefs.addFavoriteLot({ id: 0 })).toBe(true);
    });

    test('allows a lot identified only by name', () => {
      expect(prefs.addFavoriteLot({ name: 'Mountainlair Lot' })).toBe(true);
    });

    test.each([null, undefined, {}, 'lot', 42])('rejects invalid lot %p', (bad) => {
      expect(() => prefs.addFavoriteLot(bad)).toThrow(InvalidPreferenceError);
    });

    test('throws when adding a 6th favorite', () => {
      [1, 2, 3, 4, 5].forEach((i) => prefs.addFavoriteLot(lot(i)));
      expect(() => prefs.addFavoriteLot(lot(6))).toThrow(FavoriteLimitError);
    });

    test('removes a favorite by id', () => {
      prefs.addFavoriteLot(lot(1));
      prefs.removeFavoriteLot(1);
      expect(prefs.favoriteLots).toEqual([]);
    });

    test('removes a favorite by lot object', () => {
      prefs.addFavoriteLot(lot(1));
      prefs.removeFavoriteLot(lot(1));
      expect(prefs.favoriteLots).toEqual([]);
    });

    test('throws when removing a lot that is not a favorite', () => {
      expect(() => prefs.removeFavoriteLot(99)).toThrow(InvalidPreferenceError);
    });

    test('favoriteLots returns copies, not the internal data', () => {
      prefs.addFavoriteLot(lot(1));
      prefs.favoriteLots[0].name = 'Hacked';
      expect(prefs.favoriteLots[0].name).toBe('Lot 1');
    });
  });

  describe('resetPreferences', () => {
    test('restores the default values', () => {
      prefs.setBudget(20);
      prefs.setMaxWalkTime(10);
      prefs.setPermitType('commuter');
      prefs.addFavoriteLot(lot(1));

      prefs.resetPreferences();

      expect(prefs.budget).toBeNull();
      expect(prefs.maxWalkTime).toBeNull();
      expect(prefs.permitType).toBe('standard');
      expect(prefs.favoriteLots).toEqual([]);
    });
  });

  describe('snapshots', () => {
    test('getReadOnlyPreferences is frozen', () => {
      prefs.addFavoriteLot(lot(1));
      const snap = prefs.getReadOnlyPreferences();
      expect(Object.isFrozen(snap)).toBe(true);
      expect(Object.isFrozen(snap.favoriteLots)).toBe(true);
      expect(Object.isFrozen(snap.favoriteLots[0])).toBe(true);
    });

    test('viewPreferences includes the student and settings', () => {
      prefs.setBudget(7);
      expect(prefs.viewPreferences()).toEqual({
        student: 'student1',
        budget: 7,
        maxWalkTime: null,
        permitType: 'standard',
        favoriteLots: [],
      });
    });
  });
});

describe('ParkingSuggestionService', () => {
  let prefs, parkingProvider, routeProvider, service, walkTimes;

  beforeEach(() => {
    prefs = new Preferences('student1', 10, 10); // $10 budget, 10 min walk
    walkTimes = {};
    parkingProvider = {
      getLotsNearDestination: vi.fn(),
      getLotById: vi.fn(),
    };
    routeProvider = {
      getWalkingMinutes: vi.fn(async (l) => walkTimes[l.id]),
    };
    service = new ParkingSuggestionService(prefs, parkingProvider, routeProvider);
  });

  test('requires preferences and both providers', () => {
    expect(() => new ParkingSuggestionService(prefs, parkingProvider)).toThrow();
    expect(() => new ParkingSuggestionService(null, parkingProvider, routeProvider)).toThrow();
  });

  test('requires a destination', async () => {
    await expect(service.getSuggestions()).rejects.toThrow('A destination is required.');
  });

  test('filters out lots that are too expensive, wrong permit, or too far', async () => {
    parkingProvider.getLotsNearDestination.mockResolvedValue([
      { id: 1, price: "$5/hour", permitTypes: ['standard'] },  // good
      { id: 2, price: "$20/hour", permitTypes: ['standard'] }, // too expensive
      { id: 3, price: "$5/hour", permitTypes: ['faculty'] },   // wrong permit
      { id: 4, price: "$5/hour", permitTypes: ['standard'] },  // too far
    ]);
    walkTimes = { 1: 5, 2: 3, 3: 3, 4: 15 };

    const result = await service.getSuggestions('Engineering Building');

    expect(result.map((l) => l.id)).toEqual([1]);
    expect(result[0].walkingMinutes).toBe(5);
  });

  test('permit matching ignores upper and lower case', async () => {
    parkingProvider.getLotsNearDestination.mockResolvedValue([
      { id: 1, price: "$5/hour", permitTypes: ['STANDARD'] },
    ]);
    walkTimes = { 1: 5 };

    const result = await service.getSuggestions('Library');
    expect(result).toHaveLength(1);
  });

  test('sorts by walking time', async () => {
    parkingProvider.getLotsNearDestination.mockResolvedValue([
      { id: 1, price: "$5/hour" },
      { id: 2, price: "$5/hour" },
    ]);
    walkTimes = { 1: 8, 2: 3 };

    const result = await service.getSuggestions('Library');
    expect(result.map((l) => l.id)).toEqual([2, 1]);
  });

  test('puts favorite lots first', async () => {
    prefs.addFavoriteLot({ id: 1, name: 'Lot 1' });
    parkingProvider.getLotsNearDestination.mockResolvedValue([
      { id: 1, price: "$5/hour" },
      { id: 2, price: "$5/hour" },
    ]);
    walkTimes = { 1: 8, 2: 3 };

    const result = await service.getSuggestions('Library');
    expect(result.map((l) => l.id)).toEqual([1, 2]);
  });

  test('skips a lot whose route lookup fails', async () => {
    parkingProvider.getLotsNearDestination.mockResolvedValue([
      { id: 1, price: "$5/hour" },
      { id: 2, price: "$5/hour" },
    ]);
    routeProvider.getWalkingMinutes.mockImplementation(async (l) => {
      if (l.id === 1) throw new Error('route service down');
      return 4;
    });

    const result = await service.getSuggestions('Library');
    expect(result.map((l) => l.id)).toEqual([2]);
  });

  test('returns an empty list if the provider returns a non-array', async () => {
    parkingProvider.getLotsNearDestination.mockResolvedValue(null);
    expect(await service.getSuggestions('Library')).toEqual([]);
  });

  describe('addFavoriteLot', () => {
    test('saves a lot the provider can verify', async () => {
      parkingProvider.getLotById.mockResolvedValue({ id: 7, name: 'Lot 7' });
      expect(await service.addFavoriteLot(7)).toBe(true);
      expect(prefs.favoriteLots).toHaveLength(1);
    });

    test('rejects a lot the provider cannot find', async () => {
      parkingProvider.getLotById.mockResolvedValue(null);
      await expect(service.addFavoriteLot(99)).rejects.toThrow(InvalidPreferenceError);
    });
  });
});