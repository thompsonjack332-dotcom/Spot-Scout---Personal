import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

// Shared logout used by every page with a Logout button.
// Clears the backend session, forgets the user, and returns to the login page.
export function useLogout(onLoggedOut) {
  const navigate = useNavigate();

  return async function handleLogout() {
    try {
      // Ask backend to clear the HTTP-only session cookie.
      await axios.post(`${API_URL}/auth/logout`, null, { withCredentials: true });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      // Forget the user in the frontend.
      onLoggedOut();
      navigate("/login", { replace: true });
    }
  };
}
