/**
 * test/admin.test.js
 *
 * Tests sharing and reporting spots (/api/spots) with the automatic checks,
 * and the admin moderation routes (/api/admin/spots), against the real app.
 * The MySQL pool is replaced by small in-memory tables, and fetch (used for
 * the OpenStreetMap road check) is replaced by a fake answer.
 */
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret';

const users = [
  { id: 1, username: 'student', email: 'student@example.com', role: 'user' },
  { id: 2, username: 'boss', email: 'boss@example.com', role: 'admin' },
  { id: 3, username: 'second', email: 'second@example.com', role: 'user' },
  { id: 4, username: 'third', email: 'third@example.com', role: 'user' },
];
let spots = [];
let reports = [];
let nextSpotId = 1;

const username = (id) => users.find((u) => u.id === id)?.username ?? null;

// Just enough of pool.execute for the spot routes, the admin routes and requireAdmin
jest.unstable_mockModule('../config/database.js', () => ({
  default: {
    execute: async (sql, params = []) => {
      sql = sql.replace(/\s+/g, ' ').trim();

      if (sql.startsWith('SELECT role FROM users')) {
        return [users.filter((u) => u.id === params[0])];
      }
      if (sql.startsWith('SELECT COUNT(*) AS n FROM user_spots WHERE user_id = ?')) {
        const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
        return [[{ n: spots.filter((s) => s.user_id === params[0] && s.created_at.getTime() > dayAgo).length }]];
      }
      if (sql.startsWith('SELECT id, latitude, longitude FROM user_spots WHERE latitude BETWEEN')) {
        const [latMin, latMax, lngMin, lngMax] = params;
        return [spots.filter((s) => s.latitude >= latMin && s.latitude <= latMax && s.longitude >= lngMin && s.longitude <= lngMax)];
      }
      if (sql.startsWith('INSERT INTO user_spots')) {
        const [user_id, name, latitude, longitude, price, hours, status, flag_reason] = params;
        const row = {
          id: nextSpotId++, user_id, name, latitude, longitude, price, hours, status, flag_reason,
          reviewed_by: null, reviewed_at: null, created_at: new Date(),
        };
        spots.push(row);
        return [{ insertId: row.id, affectedRows: 1 }];
      }
      if (sql.includes("FROM user_spots WHERE status = 'approved'")) {
        return [spots.filter((s) => s.status === 'approved')];
      }
      if (sql.startsWith('SELECT id, status FROM user_spots WHERE id = ?')) {
        return [spots.filter((s) => s.id === params[0])];
      }
      if (sql.startsWith('INSERT INTO spot_reports')) {
        const [spot_id, user_id, reason] = params;
        if (reports.some((r) => r.spot_id === spot_id && r.user_id === user_id)) {
          throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
        }
        reports.push({ spot_id, user_id, reason, created_at: new Date() });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('SELECT COUNT(*) AS n FROM spot_reports')) {
        return [[{ n: reports.filter((r) => r.spot_id === params[0]).length }]];
      }
      if (sql.startsWith("UPDATE user_spots SET status = 'pending'")) {
        const [flag_reason, id] = params;
        const spot = spots.find((s) => s.id === id && s.status === 'approved');
        if (!spot) return [{ affectedRows: 0 }];
        Object.assign(spot, { status: 'pending', flag_reason });
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM user_spots s')) {
        const list = params.length ? spots.filter((s) => s.status === params[0]) : spots;
        return [list.map((s) => ({
          ...s,
          created_by_username: username(s.user_id),
          created_by_email: users.find((u) => u.id === s.user_id).email,
          reviewed_by_username: username(s.reviewed_by),
        }))];
      }
      if (sql.includes('FROM spot_reports r')) {
        return [reports.filter((r) => params.includes(r.spot_id)).map((r) => ({ ...r, username: username(r.user_id) }))];
      }
      if (sql.startsWith("UPDATE user_spots SET status = 'approved'")) {
        const [reviewerId, id] = params;
        const spot = spots.find((s) => s.id === id);
        if (!spot) return [{ affectedRows: 0 }];
        Object.assign(spot, { status: 'approved', flag_reason: null, reviewed_by: reviewerId, reviewed_at: new Date() });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM spot_reports')) {
        reports = reports.filter((r) => r.spot_id !== params[0]);
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM user_spots')) {
        const before = spots.length;
        spots = spots.filter((s) => s.id !== params[0]);
        reports = reports.filter((r) => r.spot_id !== params[0]);
        return [{ affectedRows: before - spots.length }];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  },
}));

// The OpenStreetMap road check: 'road' = something nearby, 'none' = nothing, 'down' = service error
let roadAnswer = 'road';
jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
  if (roadAnswer === 'down') return { ok: false, status: 502, json: async () => ({}) };
  return { ok: true, json: async () => ({ elements: [{ type: 'count', tags: { total: roadAnswer === 'road' ? '3' : '0' } }] }) };
});

const { default: app } = await import('../app.js');

// A login cookie for a user, signed the same way routes/auth.js signs it
const cookieFor = (user) => `token=${jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET)}`;
const [STUDENT, ADMIN, SECOND, THIRD] = users.map(cookieFor);

// Downtown Morgantown
const GOOD_SPOT = { name: 'Free lot behind church', location: { lat: 39.63, lng: -79.95 }, price: 0, hours: '24/7' };

const share = (spot = GOOD_SPOT, cookie = STUDENT) => request(app).post('/api/spots').set('Cookie', cookie).send(spot);
const report = (id, cookie, reason = 'Not a real spot') =>
  request(app).post(`/api/spots/${id}/report`).set('Cookie', cookie).send({ reason });

beforeEach(() => {
  spots = [];
  reports = [];
  nextSpotId = 1;
  roadAnswer = 'road';
});

describe('POST /api/spots - automatic checks', () => {
  test('returns 401 when not logged in', async () => {
    const res = await request(app).post('/api/spots').send(GOOD_SPOT);
    expect(res.statusCode).toBe(401);
  });

  test('returns 400 for a missing name', async () => {
    const res = await share({ ...GOOD_SPOT, name: '  ' });
    expect(res.statusCode).toBe(400);
  });

  test('approves a spot that passes every check, owned by the logged-in user', async () => {
    const res = await share({ ...GOOD_SPOT, createdBy: 999 }); // a forged owner must be ignored

    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject({ spotID: 1, status: 'approved' });
    expect(spots[0]).toMatchObject({ user_id: 1, status: 'approved', flag_reason: null });
  });

  test('holds a spot with offensive language for review instead of rejecting it', async () => {
    const res = await share({ ...GOOD_SPOT, name: 'sh1t parking' });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.message).toMatch(/review/);
    expect(res.body.message).not.toMatch(/offensive/); // reasons are only shown to admins
    expect(spots[0].flag_reason).toMatch(/offensive language/);
  });

  test('checks the hours as well as the name', async () => {
    await share({ ...GOOD_SPOT, hours: 'sh1t hours' });
    expect(spots[0].status).toBe('pending');
  });

  test('holds a spot outside Morgantown for review', async () => {
    await share({ ...GOOD_SPOT, location: { lat: 40.44, lng: -79.99 } }); // Pittsburgh
    expect(spots[0]).toMatchObject({ status: 'pending' });
    expect(spots[0].flag_reason).toMatch(/outside the Morgantown area/);
  });

  test('holds a possible duplicate of an existing spot for review', async () => {
    await share();
    await share({ ...GOOD_SPOT, name: 'Same lot', location: { lat: 39.63005, lng: -79.95 } }); // about 6 m away

    expect(spots[1].status).toBe('pending');
    expect(spots[1].flag_reason).toMatch(/possible duplicate/);
  });

  test('holds a spot with no road nearby for review', async () => {
    roadAnswer = 'none';
    await share();
    expect(spots[0].flag_reason).toMatch(/No road or parking area/);
  });

  test('skips the road check when the map service is down, so clean spots are still approved', async () => {
    roadAnswer = 'down';
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await share();

    expect(spots[0]).toMatchObject({ status: 'approved', flag_reason: null });
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/Road check skipped/));
    warn.mockRestore();
  });

  test('still runs the other checks when the map service is down', async () => {
    roadAnswer = 'down';
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await share({ ...GOOD_SPOT, name: 'sh1t parking' });

    expect(spots[0].status).toBe('pending');
    expect(spots[0].flag_reason).toBe('Name or hours may contain offensive language');
    warn.mockRestore();
  });

  test('lists every reason when several checks fail', async () => {
    await share({ ...GOOD_SPOT, name: 'sh1t', location: { lat: 40.44, lng: -79.99 } });
    expect(spots[0].flag_reason.split('; ')).toHaveLength(2);
  });

  test('rejects a 6th spot from the same user in one day', async () => {
    for (let i = 0; i < 5; i++) {
      const ok = await share({ ...GOOD_SPOT, location: { lat: 39.60 + i * 0.01, lng: -79.95 } });
      expect(ok.statusCode).toBe(201);
    }

    const res = await share({ ...GOOD_SPOT, location: { lat: 39.70, lng: -79.95 } });

    expect(res.statusCode).toBe(429);
    expect(spots).toHaveLength(5);
  });
});

describe('GET /api/spots', () => {
  test('lists approved spots in the shape the frontend reads, and hides flagged ones', async () => {
    await share();
    await share({ ...GOOD_SPOT, name: 'sh1t parking', location: { lat: 39.64, lng: -79.95 } });

    const res = await request(app).get('/api/spots');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      spotID: 1, name: GOOD_SPOT.name, location: GOOD_SPOT.location, price: 0, hours: '24/7', createdBy: 1,
    });
  });
});

describe('POST /api/spots/:id/report', () => {
  test('returns 401 when not logged in', async () => {
    await share();
    const res = await request(app).post('/api/spots/1/report').send({ reason: 'fake' });
    expect(res.statusCode).toBe(401);
  });

  test('returns 400 without a reason', async () => {
    await share();
    const res = await report(1, SECOND, '   ');
    expect(res.statusCode).toBe(400);
  });

  test('returns 404 for a spot that does not exist', async () => {
    const res = await report(42, SECOND);
    expect(res.statusCode).toBe(404);
  });

  test('allows one report per user per spot', async () => {
    await share();
    await report(1, SECOND);
    const again = await report(1, SECOND);
    expect(again.statusCode).toBe(409);
  });

  test('hides the spot and sends it back for review after 3 different users report it', async () => {
    await share();

    expect((await report(1, SECOND)).body.hidden).toBe(false);
    expect((await report(1, THIRD)).body.hidden).toBe(false);
    const third = await report(1, STUDENT, 'Contains a hateful message');

    expect(third.statusCode).toBe(201);
    expect(third.body.hidden).toBe(true);
    expect(spots[0]).toMatchObject({ status: 'pending', flag_reason: 'Reported by 3 users' });

    const publicList = await request(app).get('/api/spots');
    expect(publicList.body).toHaveLength(0);
  });
});

describe('admin routes', () => {
  test('return 401 when not logged in', async () => {
    const res = await request(app).get('/api/admin/spots');
    expect(res.statusCode).toBe(401);
  });

  test('return 403 for a regular user', async () => {
    await share();

    const list = await request(app).get('/api/admin/spots').set('Cookie', STUDENT);
    const del = await request(app).delete('/api/admin/spots/1').set('Cookie', STUDENT);
    const approve = await request(app).patch('/api/admin/spots/1/approve').set('Cookie', STUDENT);

    expect(list.statusCode).toBe(403);
    expect(del.statusCode).toBe(403);
    expect(approve.statusCode).toBe(403);
    expect(spots).toHaveLength(1); // nothing was deleted
  });

  test('GET shows why a spot was flagged, and who posted it', async () => {
    await share({ ...GOOD_SPOT, location: { lat: 40.44, lng: -79.99 } });

    const res = await request(app).get('/api/admin/spots?status=pending').set('Cookie', ADMIN);

    expect(res.statusCode).toBe(200);
    expect(res.body[0]).toMatchObject({
      spotID: 1,
      status: 'pending',
      createdByUsername: 'student',
      createdByEmail: 'student@example.com',
      flagReasons: ['Location is outside the Morgantown area'],
      autoApproved: false,
    });
  });

  test('GET marks spots the checks approved as auto-approved', async () => {
    await share();
    const res = await request(app).get('/api/admin/spots?status=approved').set('Cookie', ADMIN);
    expect(res.body[0]).toMatchObject({ autoApproved: true, reviewedBy: null });
  });

  test('GET includes user reports', async () => {
    await share();
    await report(1, SECOND, 'This lot is a private driveway');

    const res = await request(app).get('/api/admin/spots').set('Cookie', ADMIN);

    expect(res.body[0].reports).toEqual([
      expect.objectContaining({ reason: 'This lot is a private driveway', reportedBy: 'second' }),
    ]);
  });

  test('GET rejects an unknown status filter', async () => {
    const res = await request(app).get('/api/admin/spots?status=nope').set('Cookie', ADMIN);
    expect(res.statusCode).toBe(400);
  });

  test('PATCH approve publishes a flagged spot, records the admin, and clears its reports', async () => {
    await share();
    await report(1, SECOND);
    await report(1, THIRD);
    await report(1, STUDENT); // hidden now

    const res = await request(app).patch('/api/admin/spots/1/approve').set('Cookie', ADMIN);

    expect(res.statusCode).toBe(200);
    expect(spots[0]).toMatchObject({ status: 'approved', flag_reason: null, reviewed_by: 2 });
    expect(reports).toHaveLength(0);
    expect((await request(app).get('/api/spots')).body).toHaveLength(1);
  });

  test('DELETE removes the spot', async () => {
    await share();

    const res = await request(app).delete('/api/admin/spots/1').set('Cookie', ADMIN);

    expect(res.statusCode).toBe(200);
    expect(spots).toHaveLength(0);
  });

  test('return 404 for a spot that does not exist', async () => {
    const del = await request(app).delete('/api/admin/spots/42').set('Cookie', ADMIN);
    const approve = await request(app).patch('/api/admin/spots/42/approve').set('Cookie', ADMIN);
    expect(del.statusCode).toBe(404);
    expect(approve.statusCode).toBe(404);
  });

  test('return 400 for a non-numeric id', async () => {
    const res = await request(app).delete('/api/admin/spots/abc').set('Cookie', ADMIN);
    expect(res.statusCode).toBe(400);
  });
});
