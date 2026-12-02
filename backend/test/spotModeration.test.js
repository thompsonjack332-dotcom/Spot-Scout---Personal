/**
 * test/spotModeration.test.js
 *
 * Unit tests for the individual automatic checks in services/spotModeration.js.
 * The database is never used by these checks, but the module imports it, so
 * it is replaced with an empty stand-in.
 */
import { jest } from '@jest/globals';

jest.unstable_mockModule('../config/database.js', () => ({ default: {} }));

const {
  hasBadLanguage,
  isInMorgantownArea,
  distanceMeters,
  isNearRoadOrParking,
} = await import('../services/spotModeration.js');

describe('hasBadLanguage', () => {
  test('passes ordinary spot names and hours', () => {
    expect(hasBadLanguage('Free lot behind church', 'Mon-Fri 8am-5pm')).toBe(false);
    expect(hasBadLanguage('Hancock St', '')).toBe(false);
  });

  test('catches swear words, including look-alike spellings', () => {
    expect(hasBadLanguage('sh1t parking')).toBe(true);
  });

  test('checks every text it is given', () => {
    expect(hasBadLanguage('Fine name', 'sh1t hours')).toBe(true);
  });

  test('ignores missing values', () => {
    expect(hasBadLanguage(undefined, null, '')).toBe(false);
  });
});

describe('isInMorgantownArea', () => {
  test('accepts downtown Morgantown', () => {
    expect(isInMorgantownArea(39.6295, -79.9559)).toBe(true);
  });

  test('rejects Pittsburgh', () => {
    expect(isInMorgantownArea(40.44, -79.99)).toBe(false);
  });
});

describe('distanceMeters', () => {
  test('is 0 for the same point', () => {
    expect(distanceMeters(39.63, -79.95, 39.63, -79.95)).toBe(0);
  });

  test('is about 111 m for 0.001 degrees of latitude', () => {
    expect(distanceMeters(39.63, -79.95, 39.631, -79.95)).toBeCloseTo(111, 0);
  });
});

describe('isNearRoadOrParking', () => {
  afterEach(() => jest.restoreAllMocks());

  const answer = (body, ok = true) =>
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok, json: async () => body });

  test('true when OpenStreetMap finds something nearby', async () => {
    answer({ elements: [{ type: 'count', tags: { total: '2' } }] });
    await expect(isNearRoadOrParking(39.63, -79.95)).resolves.toBe(true);
  });

  test('false when OpenStreetMap finds nothing', async () => {
    answer({ elements: [{ type: 'count', tags: { total: '0' } }] });
    await expect(isNearRoadOrParking(39.63, -79.95)).resolves.toBe(false);
  });

  test('null (unknown) when the service returns an error', async () => {
    answer({}, false);
    await expect(isNearRoadOrParking(39.63, -79.95)).resolves.toBeNull();
  });

  test('null (unknown) when the reply has an unexpected shape', async () => {
    answer({ remark: 'runtime error' });
    await expect(isNearRoadOrParking(39.63, -79.95)).resolves.toBeNull();
  });

  test('null (unknown) when the request fails', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('timeout'));
    await expect(isNearRoadOrParking(39.63, -79.95)).resolves.toBeNull();
  });
});
