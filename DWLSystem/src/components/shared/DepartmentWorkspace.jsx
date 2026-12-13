// src/components/shared/DepartmentWorkspace.jsx
import { useState } from "react";
import {
  DEPARTMENT_CONFIG,
  SHEETS_SCHEMA,
} from "../../config/permissionsAndSchema";
import ClearingDashboard from "../dashboards/ClearingDashboard";
import FinanceDashboard from "../dashboards/FinanceDashboard";
import OperationsDashboard from "../dashboards/OperationsDashboard";
import SalesDashboard from "../dashboards/SalesDashboard";
import DepartmentCrm from "./DepartmentCrm";
import DepartmentOverview from "./DepartmentOverview";
import DocumentSigningDesk from "./DocumentSigningDesk";
import OperationsDocumentTracker from "./OperationsDocumentTracker";
import SheetRegisterPanel from "./SheetRegisterPanel";

const DEPARTMENT_DASHBOARDS = {
  Sales: SalesDashboard,
  Operations: OperationsDashboard,
  Finance: FinanceDashboard,
  Clearing: ClearingDashboard,
};

function DepartmentWorkspace({ currentUser, activeDepartment }) {
  const config = DEPARTMENT_CONFIG[activeDepartment];
  const Dashboard = DEPARTMENT_DASHBOARDS[activeDepartment];
  const [activeSubTab, setActiveSubTab] = useState("DASHBOARD");

  return (
    <div>
      {/* Department Sub-Navigation Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          paddingBottom: "12px",
          marginBottom: "18px",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveSubTab("DASHBOARD")}
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            border: "none",
            background: activeSubTab === "DASHBOARD" ? "#0f4c6c" : "#f1f5f9",
            color: activeSubTab === "DASHBOARD" ? "#ffffff" : "#1e293b",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("OVERVIEW")}
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            border: "none",
            background: activeSubTab === "OVERVIEW" ? "#c81e1e" : "#f1f5f9",
            color: activeSubTab === "OVERVIEW" ? "#ffffff" : "#1e293b",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {activeDepartment} Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("SIGNING")}
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            border: "none",
            background: activeSubTab === "SIGNING" ? "#0f4c6c" : "#f1f5f9",
            color: activeSubTab === "SIGNING" ? "#ffffff" : "#1e293b",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Document Signing
        </button>

        {activeDepartment === "Operations" && (
          <button
            type="button"
            onClick={() => setActiveSubTab("DOCUMENT_TRACKING")}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "none",
              background: activeSubTab === "DOCUMENT_TRACKING" ? "#0f4c6c" : "#f1f5f9",
              color: activeSubTab === "DOCUMENT_TRACKING" ? "#ffffff" : "#1e293b",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Document Tracking
          </button>
        )}

        {config.hasCrm && (
          <button
            type="button"
            onClick={() => setActiveSubTab("CRM")}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "none",
              background: activeSubTab === "CRM" ? "#0f4c6c" : "#f1f5f9",
              color: activeSubTab === "CRM" ? "#ffffff" : "#1e293b",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {activeDepartment} CRM
          </button>
        )}

        {config.sheets.map((sheetKey) => (
          <button
            key={sheetKey}
            type="button"
            onClick={() => setActiveSubTab(sheetKey)}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "none",
              background: activeSubTab === sheetKey ? "#0f4c6c" : "#f1f5f9",
              color: activeSubTab === sheetKey ? "#ffffff" : "#1e293b",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {SHEETS_SCHEMA[sheetKey].title}
          </button>
        ))}
      </div>

      {/* Render Active Sub-Tab */}
      {activeSubTab === "DASHBOARD" && Dashboard && <Dashboard />}

      {activeSubTab === "OVERVIEW" && (
        <DepartmentOverview activeDepartment={activeDepartment} />
      )}

      {activeSubTab === "SIGNING" && (
        <DocumentSigningDesk
          currentUser={currentUser}
          activeDepartment={activeDepartment}
        />
      )}

      {activeSubTab === "DOCUMENT_TRACKING" && activeDepartment === "Operations" && (
        <OperationsDocumentTracker currentUser={currentUser} />
      )}

      {activeSubTab === "CRM" && config.hasCrm && (
        <DepartmentCrm
          currentUser={currentUser}
          activeDepartment={activeDepartment}
        />
      )}

      {config.sheets.includes(activeSubTab) && (
        <SheetRegisterPanel
          key={`${activeDepartment}-${activeSubTab}`}
          currentUser={currentUser}
          activeDepartment={activeDepartment}
          sheetKey={activeSubTab}
        />
      )}
    </div>
  );
}

export default DepartmentWorkspace;
