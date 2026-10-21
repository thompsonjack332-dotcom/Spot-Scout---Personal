const {
  LoginSystem,
  RegisterUser,
  ValidateSession,
  LogoutUser,
} = require('../src/auth/loginSystems');

const PASSWORD = 'Password123!';

describe('RegisterUser', () => {
  test('registers a valid new user', () => {
    expect(RegisterUser('new@example.com', PASSWORD)).toBe(true);
  });

  test('rejects a duplicate username', () => {
    RegisterUser('dupe@example.com', PASSWORD);
    expect(RegisterUser('dupe@example.com', PASSWORD)).toBe(false);
  });

  test('rejects an invalid email format', () => {
    expect(RegisterUser('not-an-email', PASSWORD)).toBe(false);
  });

  test('rejects an empty password', () => {
    expect(RegisterUser('empty@example.com', '')).toBe(false);
  });
});

describe('LoginSystem', () => {
  test('logs in with correct credentials', () => {
    RegisterUser('ok@example.com', PASSWORD);
    const result = LoginSystem({ username: 'ok@example.com', password: PASSWORD });

    expect(result.message).toBe('Login successful');
    expect(result.redirect).toBe('/home');
    expect(typeof result.session).toBe('string');
    expect(result.session).toHaveLength(64);
  });

  test('fails with the wrong password', () => {
    RegisterUser('wrong@example.com', PASSWORD);
    const result = LoginSystem({ username: 'wrong@example.com', password: 'nope' });

    expect(result.message).toBe('Login failed');
    expect(result.redirect).toBe('/login');
    expect(result.session).toBeUndefined();
  });

  test('fails for a user that does not exist', () => {
    const result = LoginSystem({ username: 'ghost@example.com', password: PASSWORD });
    expect(result.message).toBe('Login failed');
  });

  test('fails with badly formatted input', () => {
    expect(LoginSystem({ username: '', password: '' }).message).toBe('Login failed');
    expect(LoginSystem({ username: 'bad-email', password: PASSWORD }).message).toBe('Login failed');
    expect(LoginSystem({ username: 123, password: PASSWORD }).message).toBe('Login failed');
  });

  test('locks the account after 5 wrong passwords', () => {
    RegisterUser('lock@example.com', PASSWORD);
    for (let i = 0; i < 5; i++) {
      LoginSystem({ username: 'lock@example.com', password: 'bad' });
    }
    // Even the correct password is now rejected
    const result = LoginSystem({ username: 'lock@example.com', password: PASSWORD });
    expect(result.message).toBe('Login failed');
  });

  test('a successful login resets the failed-attempt counter', () => {
    RegisterUser('reset@example.com', PASSWORD);
    for (let i = 0; i < 4; i++) {
      LoginSystem({ username: 'reset@example.com', password: 'bad' });
    }
    expect(LoginSystem({ username: 'reset@example.com', password: PASSWORD }).message)
      .toBe('Login successful');

    // 4 more failures would lock the account if the counter had not reset
    for (let i = 0; i < 4; i++) {
      LoginSystem({ username: 'reset@example.com', password: 'bad' });
    }
    expect(LoginSystem({ username: 'reset@example.com', password: PASSWORD }).message)
      .toBe('Login successful');
  });
});

describe('ValidateSession', () => {
  test('returns true for a fresh session', () => {
    RegisterUser('sess@example.com', PASSWORD);
    const { session } = LoginSystem({ username: 'sess@example.com', password: PASSWORD });
    expect(ValidateSession(session)).toBe(true);
  });

  test('returns false for an unknown token', () => {
    expect(ValidateSession('not-a-real-token')).toBe(false);
  });

  test('returns false after the 30 minute lifetime', () => {
    RegisterUser('expire@example.com', PASSWORD);
    const { session } = LoginSystem({ username: 'expire@example.com', password: PASSWORD });

    const realNow = Date.now();
    const spy = jest.spyOn(Date, 'now').mockReturnValue(realNow + 31 * 60 * 1000);
    expect(ValidateSession(session)).toBe(false);
    spy.mockRestore();
  });
});

describe('LogoutUser', () => {
  test('ends the session and redirects to /login', () => {
    RegisterUser('out@example.com', PASSWORD);
    const { session } = LoginSystem({ username: 'out@example.com', password: PASSWORD });

    const result = LogoutUser(session);

    expect(result.message).toBe('Logout successful');
    expect(result.redirect).toBe('/login');
    expect(ValidateSession(session)).toBe(false);
  });
});