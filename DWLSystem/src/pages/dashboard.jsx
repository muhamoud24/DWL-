// src/pages/dashboard.jsx
import { useEffect, useState } from "react";
import AdminCompanyOverview from "../components/shared/adminsCompanyOverview";
import DepartmentWorkspace from "../components/shared/DepartmentWorkspace";
import DocumentationVault from "../components/shared/DocumentationVault";
import AdminUserManagement from "../components/shared/AdminUserManagement";
import GoogleDriveSetup from "../components/shared/GoogleDriveSetup";
import { DEPARTMENTS, isAdminUser } from "../config/permissionsAndSchema";
import {
  clearLocalTestData,
  getLocalTestSummary,
  resetLocalTestData,
} from "../services/appApi";

function getDisplayName(currentUser) {
  if (currentUser?.name && currentUser.name.trim()) {
    return currentUser.name.trim();
  }
  if (currentUser?.fullName && currentUser.fullName.trim()) {
    return currentUser.fullName.trim();
  }
  if (currentUser?.email) {
    return currentUser.email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }
  return "User";
}

function DashboardPage({ currentUser, onLogout, onAdminHandoverComplete, appStatus }) {
  const adminMode = isAdminUser(currentUser);
  const initialDepartment =
    currentUser.selectedDepartment || currentUser.department || DEPARTMENTS[0];
  const displayName = getDisplayName(currentUser);
  const [testDataState, setTestDataState] = useState(() => {
    if (!appStatus?.testDataMode) return { summary: null, error: "" };
    try {
      return { summary: getLocalTestSummary(), error: "" };
    } catch (error) {
      return {
        summary: null,
        error: error instanceof Error ? error.message : "Could not read local test data.",
      };
    }
  });
  const testDataSummary = testDataState.summary;
  const testDataError = testDataState.error;

  useEffect(() => {
    if (!appStatus?.testDataMode) return undefined;
    function refreshTestDataSummary() {
      try {
        setTestDataState({ summary: getLocalTestSummary(), error: "" });
      } catch (error) {
        setTestDataState({
          summary: null,
          error: error instanceof Error ? error.message : "Could not read local test data.",
        });
      }
    }
    window.addEventListener("dwl-local-test-data-updated", refreshTestDataSummary);
    window.addEventListener("storage", refreshTestDataSummary);
    return () => {
      window.removeEventListener("dwl-local-test-data-updated", refreshTestDataSummary);
      window.removeEventListener("storage", refreshTestDataSummary);
    };
  }, [appStatus?.testDataMode]);

  const [activeView, setActiveView] = useState(
    adminMode
      ? appStatus?.configured
        ? "Admin Overview"
        : "Drive Setup"
      : DEPARTMENTS.includes(initialDepartment)
        ? initialDepartment
        : "Operations",
  );

  // Include "Documentation" tab across both Admin and Department views
  const navTabs = adminMode
    ? ["Admin Overview", ...DEPARTMENTS, "Documentation", "User Management", "Drive Setup"]
    : [initialDepartment, "Documentation"];

  function getHeadingSuffix(view) {
    if (view === "Admin Overview") return "Dashboard";
    if (view === "Documentation") return "Drive Vault";
    if (view === "User Management") return "Administration";
    if (view === "Drive Setup") return "Google Workspace";
    return "Workspace";
  }

  return (
    <div className="dashboard-shell">
      {appStatus?.previewMode && (
        <aside
          role="status"
          style={{
            padding: "10px 16px",
            background: appStatus.testDataMode ? "#fff7ed" : "#f1f5f9",
            borderBottom: `1px solid ${appStatus.testDataMode ? "#fed7aa" : "#cbd5e1"}`,
            color: appStatus.testDataMode ? "#9a3412" : "#334155",
            fontSize: "0.85rem",
            fontWeight: 700,
          }}
        >
          {appStatus.testDataMode ? (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
              <span>
                LOCAL TEST DATA ONLY — saved in this browser; no Google Sheets or Drive connection.
                Do not enter real company, customer, or employee data.
                {testDataSummary && ` ${testDataSummary.total} test records.`}
              </span>
              <button type="button" onClick={() => {
                if (!window.confirm("Replace all local test records with the synthetic sample dataset?")) return;
                try {
                  resetLocalTestData();
                  window.location.reload();
                } catch (error) {
                  setTestDataState((state) => ({
                    ...state,
                    error: error instanceof Error ? error.message : "Could not load sample data.",
                  }));
                }
              }}>
                Reset to sample data
              </button>
              <button type="button" onClick={() => {
                if (!window.confirm("Delete all local test records from this browser?")) return;
                try {
                  clearLocalTestData();
                  window.location.reload();
                } catch (error) {
                  setTestDataState((state) => ({
                    ...state,
                    error: error instanceof Error ? error.message : "Could not clear test data.",
                  }));
                }
              }}>
                Clear test data
              </button>
              {testDataError && <span role="alert">{testDataError}</span>}
            </div>
          ) : (
            "Read-only local preview — changes are not saved. This mode is disabled in production builds."
          )}
        </aside>
      )}
      <div className="top-utility-bar">
        <span>
          DIAM<span className="brand-main-accent">O</span>ND{" "}
          <strong>Worldwide Logistics</strong> Operations System
        </span>
      </div>

      <header className="dashboard-header">
        <div className="header-brand-block">
          <div className="brand-wordmark">
            <span className="brand-main">
              DIAM<span className="brand-main-accent">O</span>ND
            </span>
            <span className="brand-sub">Worldwide Logistics</span>
          </div>

          <p className="session-meta">
            Signed in: <strong>{displayName}</strong> | Role:{" "}
            <strong>
              {adminMode
                ? "Executive Admin (All Departments)"
                : currentUser?.role === "Operations Manager"
                  ? "Operations Manager"
                  : initialDepartment}
            </strong>
          </p>
        </div>

        <button className="btn-logout" type="button" onClick={onLogout}>
          Logout
        </button>
      </header>

      <nav className="department-nav">
        {navTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`nav-btn ${activeView === tab ? "is-active" : ""}`}
            onClick={() => setActiveView(tab)}
          >
            {tab === "Documentation" ? "📁 Documentation" : tab}
          </button>
        ))}
      </nav>

      <main className="dashboard-main">
        <section key={activeView} className="module-panel">
          <h2 className="module-heading">
            DIAMOND Logistics — <span>{activeView}</span>{" "}
            {getHeadingSuffix(activeView)}
          </h2>

          {activeView === "Admin Overview" && adminMode ? (
            <AdminCompanyOverview
              onNavigateDepartment={(dept) => setActiveView(dept)}
            />
          ) : activeView === "User Management" && adminMode ? (
            <AdminUserManagement onHandoverComplete={onAdminHandoverComplete} />
          ) : activeView === "Drive Setup" && adminMode ? (
            <GoogleDriveSetup />
          ) : activeView === "Documentation" ? (
            <DocumentationVault currentUser={currentUser} />
          ) : (
            <DepartmentWorkspace
              currentUser={currentUser}
              activeDepartment={activeView}
            />
          )}
        </section>
      </main>
    </div>
  );
}

export default DashboardPage;