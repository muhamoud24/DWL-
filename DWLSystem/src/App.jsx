// src/App.jsx
import { useEffect, useState } from "react";
import { buildInitialUsers } from "./data/authUsers";
import DashboardPage from "./pages/dashboard";
import LoginPage from "./pages/loginpage";

const USERS_STORAGE_KEY = "dwl_users_v1";
const SESSION_STORAGE_KEY = "dwl_active_session_v1";

function App() {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initUsers() {
      const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
      if (rawUsers) {
        setUsers(JSON.parse(rawUsers));
      } else {
        const seeded = await buildInitialUsers();
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(seeded));
        setUsers(seeded);
      }
      setLoading(false);
    }
    initUsers();
  }, []);

  function handleLoginSuccess(userObj) {
    setCurrentUser(userObj);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userObj));
  }

  function handleRegisterUser(newUser) {
    const updated = [...users, newUser];
    setUsers(updated);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updated));
  }

  function handleLogout() {
    setCurrentUser(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center" }}>Loading DIAMOND System...</div>;
  }

  if (!currentUser) {
    return (
      <LoginPage
        users={users}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={handleRegisterUser}
      />
    );
  }

  return (
    <DashboardPage
      currentUser={currentUser}
      users={users}
      onLogout={handleLogout}
    />
  );
}

export default App;