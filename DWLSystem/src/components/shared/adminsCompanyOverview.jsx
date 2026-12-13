// src/components/shared/AdminCompanyOverview.jsx
import { useEffect, useState } from "react";
import { fetchAllTables } from "../../services/sheetsApi";
import { isDateInPeriod } from "../../utils/dateFilters";

function sumField(rows, field) {
  return rows.reduce((acc, r) => acc + (parseFloat(r[field]) || 0), 0);
}

function groupCount(rows, field) {
  const map = {};
  rows.forEach((r) => {
    const key = (r[field] || "UNSPECIFIED").toUpperCase();
    map[key] = (map[key] || 0) + 1;
  });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

function VisualBarList({ title, items, barColor = "#0f4c6c" }) {
  const maxVal = items.length > 0 ? Math.max(...items.map(([, v]) => v)) : 1;

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "8px",
        padding: "16px",
      }}
    >
      <h4 style={{ margin: "0 0 12px", color: "#0f172a", fontSize: "0.95rem" }}>
        {title}
      </h4>
      {items.length === 0 ? (
        <p style={{ margin: 0, color: "#64748b", fontSize: "0.85rem" }}>
          No records logged yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {items.map(([label, val]) => {
            const pct = Math.max(6, Math.round((val / maxVal) * 100));
            return (
              <div key={label}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    marginBottom: "4px",
                  }}
                >
                  <span>{label}</span>
                  <span>{val.toLocaleString()}</span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "8px",
                    background: "#e2e8f0",
                    borderRadius: "999px",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      background: barColor,
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AdminCompanyOverview({ onNavigateDepartment }) {
  const [loadError, setLoadError] = useState("");
  const [db, setDb] = useState({
    CRM_CLIENTS: [],
    FILE_REGISTER: [],
    REQUISITION: [],
    COSTING: [],
  });

  useEffect(() => {
    let active = true;
    fetchAllTables()
      .then((data) => {
        if (active) {
          setDb(data);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load Google Sheets data.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const { CRM_CLIENTS, FILE_REGISTER, REQUISITION, COSTING } = db;

  const totalShipments = FILE_REGISTER.length;
  const totalWeight = sumField(FILE_REGISTER, "grossWeight");
  const totalCargoUsd = sumField(FILE_REGISTER, "USD");

  const activeClients = CRM_CLIENTS.filter((c) =>
    ["ACTIVE CLIENT", "VIP ACCOUNT"].includes(c.pipelineStage),
  ).length;
  const leadsCount = CRM_CLIENTS.filter((c) =>
    ["LEAD", "QUOTE SENT"].includes(c.pipelineStage),
  ).length;

  const incomeUsd = sumField(COSTING, "incomeUsd");
  const actualCostUsd = sumField(COSTING, "actualCostUsd");
  const netProfitUsd = sumField(COSTING, "profit");

  const monthlyReqUsd = sumField(
    REQUISITION.filter((r) => isDateInPeriod(r.date, "MONTHLY")),
    "amountUsd",
  );
  const monthlyReqRwf = sumField(
    REQUISITION.filter((r) => isDateInPeriod(r.date, "MONTHLY")),
    "amountRwf",
  );

  const financialVisualBars = [
    ["Billed Income (USD)", incomeUsd],
    ["Actual Supplier Costs (USD)", actualCostUsd],
    ["Monthly Requisitions (USD)", monthlyReqUsd],
    ["Recorded Net Profit (USD)", Math.max(0, netProfitUsd)],
  ];

  const serviceDistribution = groupCount(FILE_REGISTER, "services");
  const borderDistribution = groupCount(FILE_REGISTER, "borders");
  const pipelineDistribution = groupCount(CRM_CLIENTS, "pipelineStage");

  const departmentCards = [
    {
      dept: "Sales",
      accent: "#15803d",
      headline: `${activeClients} Active Accounts | ${leadsCount} Open Leads`,
      detail: `Booked Cargo Value: $${totalCargoUsd.toLocaleString()} USD`,
    },
    {
      dept: "Operations",
      accent: "#c81e1e",
      headline: `${totalShipments} Registered Files (${totalWeight.toLocaleString()} kg)`,
      detail: `${serviceDistribution.length} Active Service Modes`,
    },
    {
      dept: "Finance",
      accent: "#0f4c6c",
      headline: `Income: $${incomeUsd.toLocaleString()} | Profit: $${netProfitUsd.toLocaleString()}`,
      detail: `This Month Requisitions: $${monthlyReqUsd.toLocaleString()} / ${monthlyReqRwf.toLocaleString()} RWF`,
    },
    {
      dept: "Clearing",
      accent: "#0369a1",
      headline: `${borderDistribution.length} Active Border Corridors`,
      detail: `Tracking ${totalShipments} customs & border files`,
    },
  ];

  return (
    <div>
      {loadError && <p className="login-error" role="alert">{loadError}</p>}
      <p style={{ marginTop: 0, color: "#475569", fontSize: "0.92rem" }}>
        Executive Company Pulse — Live visual summary aggregated across Sales,
        Operations, Finance, and Clearing.
      </p>

      {/* Top Executive KPI Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            background: "#0f4c6c",
            color: "#fff",
            padding: "16px",
            borderRadius: "8px",
          }}
        >
          <div style={{ fontSize: "0.75rem", opacity: 0.85, fontWeight: 700 }}>
            TOTAL COMPANY FILES
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, margin: "4px 0" }}>
            {totalShipments}
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.9 }}>
            {totalWeight.toLocaleString()} kg total cargo
          </div>
        </div>

        <div
          style={{
            background: "#15803d",
            color: "#fff",
            padding: "16px",
            borderRadius: "8px",
          }}
        >
          <div style={{ fontSize: "0.75rem", opacity: 0.85, fontWeight: 700 }}>
            BILLED REVENUE (USD)
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, margin: "4px 0" }}>
            ${incomeUsd.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.9 }}>
            Net Profit: ${netProfitUsd.toLocaleString()}
          </div>
        </div>

        <div
          style={{
            background: "#c81e1e",
            color: "#fff",
            padding: "16px",
            borderRadius: "8px",
          }}
        >
          <div style={{ fontSize: "0.75rem", opacity: 0.85, fontWeight: 700 }}>
            MONTHLY REQUISITIONS
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, margin: "4px 0" }}>
            ${monthlyReqUsd.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.9 }}>
            + {monthlyReqRwf.toLocaleString()} RWF this month
          </div>
        </div>

        <div
          style={{
            background: "#1e293b",
            color: "#fff",
            padding: "16px",
            borderRadius: "8px",
          }}
        >
          <div style={{ fontSize: "0.75rem", opacity: 0.85, fontWeight: 700 }}>
            CRM CLIENT BASE
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, margin: "4px 0" }}>
            {CRM_CLIENTS.length}
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.9 }}>
            {activeClients} Active | {leadsCount} Pipeline
          </div>
        </div>
      </div>

      {/* Department-by-Department Executive Cards */}
      <h3 style={{ margin: "0 0 12px", color: "#0f172a", fontSize: "1rem" }}>
        Department Health & Drill-Down
      </h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "14px",
          marginBottom: "22px",
        }}
      >
        {departmentCards.map((card) => (
          <div
            key={card.dept}
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderLeft: `5px solid ${card.accent}`,
              borderRadius: "8px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: "1rem",
                  color: card.accent,
                  marginBottom: "6px",
                }}
              >
                {card.dept} Department
              </div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  color: "#0f172a",
                  marginBottom: "4px",
                }}
              >
                {card.headline}
              </div>
              <div
                style={{
                  fontSize: "0.82rem",
                  color: "#475569",
                  marginBottom: "12px",
                }}
              >
                {card.detail}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateDepartment(card.dept)}
              style={{
                alignSelf: "flex-start",
                padding: "6px 12px",
                fontSize: "0.78rem",
                fontWeight: 700,
                background: "#f1f5f9",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Open {card.dept} Workspace →
            </button>
          </div>
        ))}
      </div>

      {/* Visual Breakdown Charts */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
          gap: "16px",
        }}
      >
        <VisualBarList
          title="Financial Pulse (USD Comparison)"
          items={financialVisualBars}
          barColor="#15803d"
        />
        <VisualBarList
          title="Shipments by Service Mode"
          items={serviceDistribution}
          barColor="#c81e1e"
        />
        <VisualBarList
          title="Corridor & Border Volume"
          items={borderDistribution}
          barColor="#0f4c6c"
        />
        <VisualBarList
          title="Sales & Client CRM Pipeline"
          items={pipelineDistribution}
          barColor="#0369a1"
        />
      </div>
    </div>
  );
}

export default AdminCompanyOverview;
