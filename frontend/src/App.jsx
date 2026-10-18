import { useState } from "react";
import Login from "./components/Login";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <div>
      <h1>Morgantown Parking App</h1>
      <p>You have successfully logged in!</p>
    </div>
  );
}

export default App;
