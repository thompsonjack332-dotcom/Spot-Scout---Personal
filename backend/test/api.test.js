
const request = require('supertest');
const app = require('../src/server');
const { RegisterUser } = require('../src/auth/loginSystems');

// The demo account that server.js registers on startup
const EMAIL = 'student@example.com';
const PASSWORD = 'Password123!';

// Log in and return the "session=..." part of the cookie
async function loginAndGetCookie(username = EMAIL, password = PASSWORD) {
  const res = await request(app)
    .post('/api/login')
    .send({ username, password });

  const cookies = res.headers['set-cookie'] || [];
  const sessionCookie = cookies.find((c) => c.startsWith('session='));

  return sessionCookie ? sessionCookie.split(';')[0] : null;
}

describe('POST /api/login', () => {
  test('returns 200 and sets an httpOnly session cookie for valid credentials', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: EMAIL, password: PASSWORD });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ message: 'Login successful' });

    const cookie = res.headers['set-cookie'].find((c) =>
      c.startsWith('session=')
    );

    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  test('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: EMAIL, password: 'wrong-password' });

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({
      message: 'Invalid email or password'
    });
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('returns 401 for an unknown user', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: 'ghost@example.com',
        password: PASSWORD
      });

    expect(res.statusCode).toBe(401);
  });

  test('returns 401 for a badly formatted email', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: 'not-an-email',
        password: PASSWORD
      });

    expect(res.statusCode).toBe(401);
  });

  test('returns 401 when the body is empty', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({});

    expect(res.statusCode).toBe(401);
  });

  test('returns 401 when no body is sent at all', async () => {
    const res = await request(app).post('/api/login');

    expect(res.statusCode).toBe(401);
  });

  test('locks the account after 5 wrong passwords', async () => {
    RegisterUser('locked@example.com', PASSWORD);

    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/login')
        .send({
          username: 'locked@example.com',
          password: 'bad'
        });
    }

    const res = await request(app)
      .post('/api/login')
      .send({
        username: 'locked@example.com',
        password: PASSWORD
      });

    expect(res.statusCode).toBe(401);
  });
});

describe('GET /api/session', () => {
  test('is not authenticated without a cookie', async () => {
    const res = await request(app).get('/api/session');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      authenticated: false,
      userId: null
    });
  });

  test('is authenticated with a valid session cookie', async () => {
    const cookie = await loginAndGetCookie();

    const res = await request(app)
      .get('/api/session')
      .set('Cookie', cookie);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      authenticated: true,
      userId: EMAIL
    });
  });

  test('is not authenticated with a fake session cookie', async () => {
    const res = await request(app)
      .get('/api/session')
      .set('Cookie', 'session=not-a-real-token');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      authenticated: false,
      userId: null
    });
  });
});

describe('POST /api/logout', () => {
  test('clears the cookie and ends the session', async () => {
    const cookie = await loginAndGetCookie();

    const logout = await request(app)
      .post('/api/logout')
      .set('Cookie', cookie);

    expect(logout.statusCode).toBe(200);
    expect(logout.body).toEqual({
      message: 'Logout successful'
    });

    const cleared = logout.headers['set-cookie'].find((c) =>
      c.startsWith('session=')
    );

    expect(cleared).toMatch(/session=;/);

    // The old cookie no longer works
    const check = await request(app)
      .get('/api/session')
      .set('Cookie', cookie);

    expect(check.statusCode).toBe(200);
    expect(check.body).toEqual({
      authenticated: false,
      userId: null
    });
  });

  test('still returns 200 when nobody is logged in', async () => {
    const res = await request(app).post('/api/logout');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      message: 'Logout successful'
    });
  });
});
