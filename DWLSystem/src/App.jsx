import { useEffect, useState } from "react";
import DashboardPage from "./pages/dashboard";
import LoginPage from "./pages/loginpage";
import {
  getAppStatus,
  getSession,
  isLocalPreviewMode,
  isLocalTestMode,
  logout,
  setAppSession,
} from "./services/appApi";

const SESSION_STORAGE_KEY = "dwl_session_v2";

function App() {
  const [appStatus, setAppStatus] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initializationError, setInitializationError] = useState("");
  const [handoverNotice, setHandoverNotice] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        if (import.meta.env.DEV && isLocalPreviewMode()) {
          setAppStatus({
            googleEmail: "preview@example.invalid",
            adminExists: true,
            configured: true,
            previewMode: true,
            testDataMode: isLocalTestMode(),
          });
          setCurrentUser({
            name: "Local UI Preview",
            email: "preview@example.invalid",
            role: "Admin",
            department: "All",
            active: true,
          });
          return;
        }

        const status = await getAppStatus();
        setAppStatus(status);

        const savedToken = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (savedToken) {
          setAppSession(savedToken);
          try {
            setCurrentUser(await getSession(savedToken));
          } catch {
            sessionStorage.removeItem(SESSION_STORAGE_KEY);
            setAppSession("");
          }
        } else {
          setAppSession("");
        }
      } catch (error) {
        setInitializationError(
          error instanceof Error ? error.message : "Unable to connect to the application.",
        );
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  function handleLoginSuccess(authResult) {
    setAppSession(authResult.token);
    sessionStorage.setItem(SESSION_STORAGE_KEY, authResult.token);
    setCurrentUser(authResult.user);
    setAppStatus((status) => ({ ...status, adminExists: true }));
    setHandoverNotice("");
  }

  function handleAdminHandoverComplete() {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setAppSession("");
    setCurrentUser(null);
    setHandoverNotice("Administrator handover complete. Sign in with the new administrator account.");
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setCurrentUser(null);
    }
  }

  if (loading) {
    return <div className="app-loading">Connecting securely to DIAMOND System...</div>;
  }

  if (initializationError) {
    return (
      <main className="app-error" role="alert">
        <h1>Unable to connect to DIAMOND System</h1>
        <p>{initializationError}</p>
        <p>
          Open the deployed Apps Script web app and authorize your company Google
          account. This system does not use browser-local data.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <LoginPage
        appStatus={appStatus}
        onLoginSuccess={handleLoginSuccess}
        notice={handoverNotice}
      />
    );
  }

  return (
    <DashboardPage
      currentUser={currentUser}
      onLogout={handleLogout}
      onAdminHandoverComplete={handleAdminHandoverComplete}
      appStatus={appStatus}
    />
  );
}

export default App;
