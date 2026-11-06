
import axios from "axios";
import { useNavigate } from "react-router-dom";
import MainPage from "./mainPage";

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

function HomePage({ user, onLoggedOut }) {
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
      // Forget the user in the frontend.
      onLoggedOut();
      navigate("/login", { replace: true });
    }
  }

  return <MainPage onLogout={handleLogout} user={user} />;
}

export default HomePage;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick and adriana