
import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Send username and password to backend.
      await axios.post(
        `${API_URL}/auth/login`,
        { username, password },
        { withCredentials: true }
      );

       // Backend set the session cookie; now fetch who we are.
      const sessionStatus = await onLogin();
      if (sessionStatus === "ok") {
        navigate("/home", { replace: true });
      } else if (sessionStatus === "server-error") {
        setError("Signed in, but the server failed to load your account. Please try again later.");
      } else {
        setError("Signed in, but the session could not be loaded. Are cookies blocked?");
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Invalid username or password.");
      } else {
        console.error("Login failed:", err);
        setError(
          err.response?.data?.error ??
          err.response?.data?.message ??
          "Unable to reach the server. Is the backend running?"
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <h1>Welcome Back</h1>
        <p>Sign in to continue to your account.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?
        </p>

        <Link to="/register" className="signup-button">
          Sign Up
        </Link>
      </div>
    </div>
  );
}

export default Login;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick