
import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;
const MIN_PASSWORD_LENGTH = 8;

function Register() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  const navigate = useNavigate();
  

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    // Make sure all fields are completed.
  if (!email.trim() || !username.trim() || !name.trim() ||
    !phone.trim() || !password || !confirmPassword) {
    setError("Please complete all fields.");
    return;
  }

  // Validate the user's name.
  if (name.trim().length > 100) {
    setError("Name must be 100 characters or fewer.");
    return;
  }

  // Validate phone number characters and length.
  const phoneDigits = phone.replace(/\D/g, "");
  if (!/^\+?[\d\s().-]+$/.test(phone) ||
    phoneDigits.length < 7 || phoneDigits.length > 15) {
    setError("Please enter a valid phone number.");
    return;
  }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must contain at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // Create the account using the teacher's backend route.
      await axios.post(`${API_URL}/auth/register`, {
        email: email.trim(),
        username: username.trim(),
        name: name.trim(),
        phone: phone.trim(),
        password,
      });

      // Registration does not automatically log the user in.
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Registration failed:", err);
      setError(
        err.response?.data?.error ??
        err.response?.data?.message ??
        "Unable to register. Is the backend running?"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <h1>Create Account</h1>
        <p>Sign up to start using Spot Scout.</p>

        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label htmlFor="register-email">Email Address</label>
            <input
              id="register-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-username">Username</label>
            <input
              id="register-username"
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={100}
              required
            />
          </div>

          {/* Phone Number */}
          <div className="form-group">
            <label htmlFor="register-phone">Phone Number</label>
            <input
              id="register-phone"
              type="tel"
              placeholder="Enter your phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              maxLength={20}
              required
            />
          </div>


          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">Confirm Password</label>
            <input
              id="confirm-password"
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Sign Up"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/login">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick