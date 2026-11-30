/**
 * test/admin.test.js
 *
 * Tests sharing spots (/api/spots) and the admin moderation routes
 * (/api/admin/spots) against the real app, with the MySQL pool replaced by
 * small in-memory users and user_spots tables.
 */
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret';

const users = [
  { id: 1, username: 'student', email: 'student@example.com', role: 'user' },
  { id: 2, username: 'boss', email: 'boss@example.com', role: 'admin' },
];
let spots = [];
let nextSpotId = 1;

// Just enough of pool.execute for routes/userSpots.js, routes/admin.js and requireAdmin
jest.unstable_mockModule('../config/database.js', () => ({
  default: {
    execute: async (sql, params = []) => {
      if (sql.startsWith('SELECT role FROM users')) {
        return [users.filter((u) => u.id === params[0])];
      }
      if (sql.startsWith('INSERT INTO user_spots')) {
        const [user_id, name, latitude, longitude, price, hours] = params;
        const row = {
          id: nextSpotId++, user_id, name, latitude, longitude, price, hours,
          status: 'pending', reviewed_by: null, reviewed_at: null, created_at: new Date(),
        };
        spots.push(row);
        return [{ insertId: row.id, affectedRows: 1 }];
      }
      if (sql.includes('FROM user_spots s')) {
        const list = params.length ? spots.filter((s) => s.status === params[0]) : spots;
        return [list.map((s) => ({
          ...s,
          created_by_username: users.find((u) => u.id === s.user_id).username,
          created_by_email: users.find((u) => u.id === s.user_id).email,
          reviewed_by_username: users.find((u) => u.id === s.reviewed_by)?.username ?? null,
        }))];
      }
      if (sql.startsWith('SELECT') && sql.includes('FROM user_spots')) {
        return [spots];
      }
      if (sql.startsWith('UPDATE user_spots')) {
        const [reviewerId, id] = params;
        const spot = spots.find((s) => s.id === id);
        if (!spot) return [{ affectedRows: 0 }];
        Object.assign(spot, { status: 'approved', reviewed_by: reviewerId, reviewed_at: new Date() });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM user_spots')) {
        const before = spots.length;
        spots = spots.filter((s) => s.id !== params[0]);
        return [{ affectedRows: before - spots.length }];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  },
}));

const { default: app } = await import('../app.js');

// A login cookie for a user, signed the same way routes/auth.js signs it
function cookieFor(user) {
  const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET);
  return `token=${token}`;
}
const STUDENT = cookieFor(users[0]);
const ADMIN = cookieFor(users[1]);

const GOOD_SPOT = { name: 'Free lot behind church', location: { lat: 39.63, lng: -79.95 }, price: 0, hours: '24/7' };

beforeEach(() => {
  spots = [];
  nextSpotId = 1;
});

describe('POST /api/spots', () => {
  test('returns 401 when not logged in', async () => {
    const res = await request(app).post('/api/spots').send(GOOD_SPOT);
    expect(res.statusCode).toBe(401);
  });

  test('saves the spot as pending, owned by the logged-in user', async () => {
    const res = await request(app).post('/api/spots').set('Cookie', STUDENT)
      .send({ ...GOOD_SPOT, createdBy: 999 }); // a forged owner must be ignored

    expect(res.statusCode).toBe(201);
    expect(res.body.spotID).toBe(1);
    expect(spots[0]).toMatchObject({ user_id: 1, status: 'pending', name: GOOD_SPOT.name });
  });

  test('returns 400 for a missing name', async () => {
    const res = await request(app).post('/api/spots').set('Cookie', STUDENT)
      .send({ ...GOOD_SPOT, name: '  ' });
    expect(res.statusCode).toBe(400);
  });
});

describe('GET /api/spots', () => {
  test('lists shared spots in the shape the frontend reads', async () => {
    await request(app).post('/api/spots').set('Cookie', STUDENT).send(GOOD_SPOT);

    const res = await request(app).get('/api/spots');

    expect(res.statusCode).toBe(200);
    expect(res.body[0]).toMatchObject({
      spotID: 1, name: GOOD_SPOT.name, location: GOOD_SPOT.location, price: 0, hours: '24/7', createdBy: 1,
    });
  });
});

describe('admin routes', () => {
  test('return 401 when not logged in', async () => {
    const res = await request(app).get('/api/admin/spots');
    expect(res.statusCode).toBe(401);
  });

  test('return 403 for a regular user', async () => {
    await request(app).post('/api/spots').set('Cookie', STUDENT).send(GOOD_SPOT);

    const list = await request(app).get('/api/admin/spots').set('Cookie', STUDENT);
    const del = await request(app).delete('/api/admin/spots/1').set('Cookie', STUDENT);
    const approve = await request(app).patch('/api/admin/spots/1/approve').set('Cookie', STUDENT);

    expect(list.statusCode).toBe(403);
    expect(del.statusCode).toBe(403);
    expect(approve.statusCode).toBe(403);
    expect(spots).toHaveLength(1); // nothing was deleted
  });

  test('GET lists spots with who posted them', async () => {
    await request(app).post('/api/spots').set('Cookie', STUDENT).send(GOOD_SPOT);

    const res = await request(app).get('/api/admin/spots').set('Cookie', ADMIN);

    expect(res.statusCode).toBe(200);
    expect(res.body[0]).toMatchObject({
      spotID: 1, status: 'pending', createdByUsername: 'student', createdByEmail: 'student@example.com',
    });
  });

  test('GET rejects an unknown status filter', async () => {
    const res = await request(app).get('/api/admin/spots?status=nope').set('Cookie', ADMIN);
    expect(res.statusCode).toBe(400);
  });

  test('PATCH approve marks the spot approved and records the reviewer', async () => {
    await request(app).post('/api/spots').set('Cookie', STUDENT).send(GOOD_SPOT);

    const res = await request(app).patch('/api/admin/spots/1/approve').set('Cookie', ADMIN);

    expect(res.statusCode).toBe(200);
    expect(spots[0]).toMatchObject({ status: 'approved', reviewed_by: 2 });

    const pending = await request(app).get('/api/admin/spots?status=pending').set('Cookie', ADMIN);
    expect(pending.body).toHaveLength(0);
  });

  test('DELETE removes the spot', async () => {
    await request(app).post('/api/spots').set('Cookie', STUDENT).send(GOOD_SPOT);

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
