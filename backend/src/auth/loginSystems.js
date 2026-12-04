const crypto = require("crypto");

const MAX_ATTEMPTS = 5;
const SESSION_LIFETIME = 30 * 60 * 1000;
const LOCKOUT_DURATION = 15 * 60 * 1000;

// Example user database (in memory)
const users = new Map();
const sessions = new Map();
const auditLog = [];

// Emails are case-insensitive, so store and look them up in one form
function NormalizeUsername(username) {
    return typeof username === "string" ? username.trim().toLowerCase() : username;
}

// Read credentials from a login form
function ReadUserCredentials(formData) {
    const username = NormalizeUsername(formData.username);
    const password = formData.password;

    return { username, password };
}

// Main login function
function LoginSystem(formData) {
    const credentials = ReadUserCredentials(formData);
    const result = SelectLoginFunction(credentials);

    if (result.status === "SUCCESS") {
        return {
            message: "Login successful",
            redirect: "/home",
            session: result.session
        };
    } else {
        return {
            message: result.error,
            redirect: "/login"
        };
    }
}

// Select and process login
function SelectLoginFunction(credentials) {
    const authResult = AuthenticateUser(credentials);

    if (authResult.valid === true) {
        const session = CreateSession(authResult.userId);

        return {
            status: "SUCCESS",
            session: session
        };
    } else {
        const error = HandleLoginFailure(
            credentials.username,
            authResult.reason
        );

        return {
            status: "FAILURE",
            session: null,
            error: error
        };
    }
}

// Authenticate user credentials
function AuthenticateUser(credentials) {
    if (ValidateInputFormat(credentials) === false) {
        return { valid: false, reason: "invalid format" };
    }

    const user = LookUpUserRecord(credentials.username);

    if (user === null) {
        return { valid: false, reason: "no such user" };
    }

    // Check whether the temporary lockout is still active
    if (user.lockoutUntil > Date.now()) {
        return { valid: false, reason: "account locked" };
    }

    // Reset the account after the lockout expires
    if (user.lockoutUntil !== 0) {
        user.failedAttempts = 0;
        user.lockoutUntil = 0;
    }

    if (!VerifyPasswordHash(
        credentials.password,
        user.passwordHash
    )) {
        return { valid: false, reason: "wrong password" };
    }

    return {
        valid: true,
        userId: user.id
    };
}

// Create session after successful login
function CreateSession(userId) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiryTime = Date.now() + SESSION_LIFETIME;

    sessions.set(token, {
        userId: userId,
        expiryTime: expiryTime
    });

    // Reset failed login attempts
    for (const user of users.values()) {
        if (user.id === userId) {
            user.failedAttempts = 0;
            user.lockoutUntil = 0;
            break;
        }
    }

    return token;
}

// Handle unsuccessful login
function HandleLoginFailure(username, reason) {
    LogFailedAttempt(username, reason);
    return DisplayErrorMessage();
}

// Validate email and password format
function ValidateInputFormat(credentials) {
    if (!credentials ||
        typeof credentials.username !== "string" ||
        typeof credentials.password !== "string") {
        return false;
    }

    if (credentials.username.trim() === "") {
        return false;
    }

    if (credentials.password === "") {
        return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(credentials.username)) {
        return false;
    }

    return true;
}

// Look up user in database
function LookUpUserRecord(username) {
    return users.get(NormalizeUsername(username)) || null;
}

// Verify password using secure hash
function VerifyPasswordHash(password, storedHash) {
    try {
        const [salt, hash] = storedHash.split(":");

        const computedHash = crypto.scryptSync(
            password,
            salt,
            64
        );

        const storedBuffer = Buffer.from(hash, "hex");

        if (computedHash.length !== storedBuffer.length) {
            return false;
        }

        return crypto.timingSafeEqual(
            computedHash,
            storedBuffer
        );
    } catch (error) {
        return false;
    }
}

// Record failed login attempts
function LogFailedAttempt(username, reason) {
    auditLog.push({
        username: username,
        reason: reason,
        time: new Date()
    });

    if (reason === "wrong password") {
        const user = LookUpUserRecord(username);

        if (user !== null) {
            user.failedAttempts++;
        
              // Temporarily lock the account after five failures
            if (user.failedAttempts >= MAX_ATTEMPTS) {
                user.lockoutUntil =
                    Date.now() + LOCKOUT_DURATION;
            }
        }
    }
}

// Generic login error message (doesn't reveal which part was wrong)
function DisplayErrorMessage() {
    return "Invalid email or password";
}

// Check if a session is still valid
function ValidateSession(token) {
    const session = sessions.get(token);

    if (!session) {
        return false;
    }

    if (Date.now() >= session.expiryTime) {
        sessions.delete(token);
        return false;
    }

    return true;
}

// Log out a user
function LogoutUser(token) {
    sessions.delete(token);

    return {
        message: "Logout successful",
        redirect: "/login"
    };
}

// Get the user associated with a valid session
function GetSessionUser(token) {
    if (!ValidateSession(token)) {
        return null;
    }

    const session = sessions.get(token);

    for (const user of users.values()) {
        if (user.id === session.userId) {
            return {
                id: user.id,
                name: user.name || user.username.split("@")[0],
                email: user.username
            };
        }
    }

    return null;
}

// Create new users with hashed passwords
function RegisterUser(username, password) {
    username = NormalizeUsername(username);

    if (!ValidateInputFormat({ username, password })) {
        return false;
    }

    if (users.has(username)) {
        return false;
    }

    const salt = crypto.randomBytes(16).toString("hex");

    const hash = crypto.scryptSync(
        password,
        salt,
        64
    ).toString("hex");

    const user = {
        id: crypto.randomUUID(),
        username: username,
        passwordHash: `${salt}:${hash}`,
        failedAttempts: 0,
        lockoutUntil: 0
    };

    users.set(username, user);
    return true;
}

// Main program: demonstration
function Main() {
    RegisterUser("student@example.com", "Password123!");

    const loginForm = {
        username: "student@example.com",
        password: "Password123!"
    };

    const result = LoginSystem(loginForm);

    console.log(result.message);

    if (result.session) {
        console.log(
            "Session valid:",
            ValidateSession(result.session)
        );

        console.log("Session user:", GetSessionUser(result.session));

        const logout = LogoutUser(result.session);
        console.log(logout.message);
    }
}

// Only run the demo when this file is run directly (node auth.js),
// not when another file require()s it
if (require.main === module) {
    Main();
}

module.exports = {
    LoginSystem,
    RegisterUser,
    ValidateSession,
    LogoutUser,
    GetSessionUser
};

// used AI to help create code, needs review