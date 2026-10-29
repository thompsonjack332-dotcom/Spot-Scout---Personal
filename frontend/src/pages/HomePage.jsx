
import axios from "axios";
import { useNavigate } from "react-router-dom";
import MainPage from "./mainPage";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

function HomePage({ setAuthenticated }) {
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      // Ask backend to clear the HTTP-only session cookie.
      await axios.post(
        `${API_URL}/auth/logout`,
        null,
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      // Clear frontend authentication state.
      setAuthenticated(false);
      navigate("/login", { replace: true });
    }
  }

  return <MainPage onLogout={handleLogout} />;
}

export default HomePage;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick