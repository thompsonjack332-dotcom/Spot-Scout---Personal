import MainPage from "./mainPage";
import { useLogout } from "../utils/useLogout";

function HomePage({ user, onLoggedOut }) {
  const handleLogout = useLogout(onLoggedOut);

  return <MainPage onLogout={handleLogout} user={user} />;
}

export default HomePage;
//This was made using AI and the code provided by the teacher
// bugs and errors were fixed by maverick and adriana
