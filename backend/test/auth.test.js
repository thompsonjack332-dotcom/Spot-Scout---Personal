/**
 * test/auth.test.js
 *
 * Tests the /auth routes (register, login, test, logout) against the real
 * app, with the MySQL pool replaced by an in-memory users table.
 */
import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret';

// Column names of the users table, read from the real db/schema.sql, so a
// route that uses a column the schema doesn't create fails here like it
// would in MySQL ("Unknown column").
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
const usersTable = schema.match(/CREATE TABLE IF NOT EXISTS users \(([\s\S]*?)\n\);/)[1];
const USER_COLUMNS = usersTable
  .split('\n')
  .map((line) => line.trim().split(/\s+/)[0])
  .filter((word) => /^[a-z_]+$/.test(word));

// Every column a users query names must exist in schema.sql
function checkColumns(sql) {
  let names = [];
  const select = sql.match(/^SELECT (.+?) FROM users/);
  const insert = sql.match(/^INSERT INTO users \((.+?)\)/);
  const update = sql.match(/^UPDATE users SET (.+?) WHERE/);
  if (select) names = select[1].split(',');
  if (insert) names = insert[1].split(',');
  if (update) names = update[1].split(',').map((part) => part.split('=')[0]);
  const where = sql.match(/WHERE (\w+) = \?/);
  if (where) names.push(where[1]);

  for (const name of names.map((n) => n.trim())) {
    if (!USER_COLUMNS.includes(name)) {
      throw Object.assign(new Error(`Unknown column '${name}' in users`), { code: 'ER_BAD_FIELD_ERROR' });
    }
  }
}

// Fake users table: just enough of pool.execute for routes/auth.js
const users = [];

jest.unstable_mockModule('../config/database.js', () => ({
  default: {
    execute: async (sql, params) => {
      checkColumns(sql);
      if (sql.startsWith('UPDATE')) {
        const [name, phone, id] = params;
        const user = users.find((u) => u.id === id);
        if (!user) return [{ affectedRows: 0 }];
        Object.assign(user, { name, phone });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('INSERT')) {
        const [username, email, password_hash, name, phone] = params;
        if (users.some((u) => u.username === username || u.email === email)) {
          throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
        }
        users.push({ id: users.length + 1, username, email, password_hash, name, phone});
        return [{ affectedRows: 1 }];
      }
    if (sql.startsWith('SELECT')) {
        if (sql.includes('WHERE id = ?')) {
          return [users.filter((u) => u.id === params[0])];
        }
        return [users.filter((u) => u.username === params[0])];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  },
}));

// Import after mocking so the app gets the fake pool
const { default: app } = await import('../app.js');

const USER = { 
  email: 'student@example.com', 
  username: 'student', 
  password: 'Password123!',
  name:'Sam Student',
  phone: "304-555-0100" };

// Log in and return the "token=..." part of the cookie
async function loginAndGetCookie(username = USER.username, password = USER.password) {
  const res = await request(app)
    .post('/auth/login')
    .send({ username, password });

  const cookies = res.headers['set-cookie'] || [];
  const tokenCookie = cookies.find((c) => c.startsWith('token='));

  return tokenCookie ? tokenCookie.split(';')[0] : null;
}

describe('POST /auth/register', () => {
  test('returns 201 and stores a hashed password', async () => {
    const res = await request(app).post('/auth/register').send(USER);

    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({ message: 'User registered successfully' });

    const stored = users.find((u) => u.username === USER.username);
    expect(stored.password_hash).not.toBe(USER.password);
    expect(stored.password_hash).toMatch(/^\$2[aby]\$10\$/);
  });

  test('returns 409 for a username that is already taken', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ ...USER, email: 'other@example.com' });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBe('That username or email is already registered');
  });

  test('returns 400 when a field is missing', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'missing@example.com', password: USER.password });

    expect(res.statusCode).toBe(400);
  });

  test('returns 400 for a password shorter than 8 characters', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ ...USER, email: 'short@example.com', username: 'short', password: 'abc' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('Password must be at least 8 characters');
  });
});

describe('POST /auth/login', () => {
  test('returns 200 and sets an httpOnly token cookie for valid credentials', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: USER.username, password: USER.password });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ message: 'Login successful' });

    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('token='));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
  });

  test('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: USER.username, password: 'WrongPassword!' });

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid credentials' });
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('returns the same 401 for an unknown user', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: 'ghost', password: USER.password });

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid credentials' });
  });

  test('returns 400 when no body is sent at all', async () => {
    const res = await request(app).post('/auth/login');

    expect(res.statusCode).toBe(400);
  });
});

describe('GET /auth/test', () => {
  test('returns 401 without a cookie', async () => {
    const res = await request(app).get('/auth/test');

    expect(res.statusCode).toBe(401);
  });

  test('returns the user for a valid token cookie', async () => {
    const cookie = await loginAndGetCookie();

    const res = await request(app).get('/auth/test').set('Cookie', cookie);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      user: { id: 1, username: USER.username, email: USER.email, name: USER.name, phone: USER.phone, isAdmin: false },
    });
  });

  test('returns 401 for a forged token cookie', async () => {
    const res = await request(app).get('/auth/test').set('Cookie', 'token=not-a-real-jwt');

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid or expired session' });
  });
});
describe('PATCH /auth/profile', () => {
  test('returns 401 without a cookie', async () => {
    const res = await request(app).patch('/auth/profile').send({ name: 'Sam', phone: '304-555-0100' });

    expect(res.statusCode).toBe(401);
  });

  test('saves the name and phone, and /auth/test returns them', async () => {
    const cookie = await loginAndGetCookie();

    const res = await request(app)
      .patch('/auth/profile')
      .set('Cookie', cookie)
      .send({ name: '  Sam Student ', phone: ' 304-555-0100 ' });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      message: 'Profile updated successfully',
      name: 'Sam Student',
      phone: '304-555-0100',
    });

    const session = await request(app).get('/auth/test').set('Cookie', cookie);
    expect(session.body.user).toMatchObject({ name: 'Sam Student', phone: '304-555-0100' });
  });

  test('returns 400 for a blank name', async () => {
    const cookie = await loginAndGetCookie();

    const res = await request(app)
      .patch('/auth/profile')
      .set('Cookie', cookie)
      .send({ name: '   ', phone: '304-555-0100' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid name or phone number' });
  });

  test('returns 400 for a phone number longer than 20 characters', async () => {
    const cookie = await loginAndGetCookie();

    const res = await request(app)
      .patch('/auth/profile')
      .set('Cookie', cookie)
      .send({ name: 'Sam', phone: '1'.repeat(21) });

    expect(res.statusCode).toBe(400);
  });
});

describe('POST /auth/logout', () => {
  test('clears the token cookie', async () => {
    const res = await request(app).post('/auth/logout');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ message: 'Logged out' });

    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('token='));
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});
