// src/pages/dashboard.jsx
import { useState } from "react";
import AdminCompanyOverview from "../components/shared/adminsCompanyOverview";
import DepartmentWorkspace from "../components/shared/DepartmentWorkspace";
import { DEPARTMENTS, isAdminUser } from "../config/permissionsAndSchema";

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

function DashboardPage({ currentUser, onLogout }) {
  const adminMode = isAdminUser(currentUser);
  const initialDepartment =
    currentUser.selectedDepartment || currentUser.department || DEPARTMENTS[0];
  const displayName = getDisplayName(currentUser);

  const [activeView, setActiveView] = useState(
    adminMode
      ? "Admin Overview"
      : DEPARTMENTS.includes(initialDepartment)
        ? initialDepartment
        : "Operations",
  );

  const navTabs = adminMode ? ["Admin Overview", ...DEPARTMENTS] : DEPARTMENTS;

  return (
    <div className="dashboard-shell">
      <div className="top-utility-bar">
        <span>(+250) 788302855 | sales@diamondwl.com</span>
        <span>
          DIAMOND <strong>Worldwide Logistics</strong> Operations System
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
            {tab}
          </button>
        ))}
      </nav>

      <main className="dashboard-main">
        <section key={activeView} className="module-panel">
          <h2 className="module-heading">
            DIAMOND Logistics — <span>{activeView}</span>{" "}
            {activeView === "Admin Overview" ? "Dashboard" : "Workspace"}
          </h2>

          {activeView === "Admin Overview" && adminMode ? (
            <AdminCompanyOverview
              onNavigateDepartment={(dept) => setActiveView(dept)}
            />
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
