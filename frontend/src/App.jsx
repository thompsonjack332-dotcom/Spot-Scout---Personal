import { useState } from "react";
import Login from "./components/Login";
import MainPage from "./pages/mainPage";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  return <MainPage />;
}

export default App;
//this code was made using AI and Maverick looked over it to make sure there were no errors
//or bug