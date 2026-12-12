// src/components/shared/DepartmentOverview.jsx
import { useEffect, useState } from "react";
import { fetchAllTables } from "../../services/sheetsApi";
import { isDateInPeriod } from "../../utils/dateFilters";

function sumField(rows, field) {
  return rows.reduce((acc, row) => acc + (parseFloat(row[field]) || 0), 0);
}

function groupCount(rows, field) {
  const counts = {};
  rows.forEach((r) => {
    const val = (r[field] || "UNSPECIFIED").toUpperCase();
    counts[val] = (counts[val] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function KpiCard({ title, value, subtitle, accent = "#0f4c6c" }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderTop: `4px solid ${accent}`,
        borderRadius: "8px",
        padding: "14px 16px",
      }}
    >
      <div
        style={{
          fontSize: "0.78rem",
          fontWeight: 700,
          color: "#64748b",
          textTransform: "uppercase",
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: "1.55rem",
          fontWeight: 800,
          color: "#0f172a",
          margin: "6px 0",
        }}
      >
        {value}
      </div>
      {subtitle && (
        <div style={{ fontSize: "0.8rem", color: "#475569" }}>{subtitle}</div>
      )}
    </div>
  );
}

function BreakdownBox({ title, items }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "8px",
        padding: "14px 16px",
      }}
    >
      <h4 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: "0.95rem" }}>
        {title}
      </h4>
      {items.length === 0 ? (
        <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
          No data recorded yet.
        </p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {items.map(([label, count]) => (
            <li
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "6px 0",
                borderBottom: "1px solid #f1f5f9",
                fontSize: "0.86rem",
              }}
            >
              <span>{label}</span>
              <strong>{count}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DepartmentOverview({ activeDepartment }) {
  const [db, setDb] = useState({
    CRM_CLIENTS: [],
    FILE_REGISTER: [],
    REQUISITION: [],
    COSTING: [],
  });

  useEffect(() => {
    fetchAllTables().then(setDb);
  }, [activeDepartment]);

  const { CRM_CLIENTS, FILE_REGISTER, REQUISITION, COSTING } = db;

  // 1. OPERATIONS OVERVIEW
  if (activeDepartment === "Operations") {
    const totalWeight = sumField(FILE_REGISTER, "grossWeight");
    const reqUsd = sumField(REQUISITION, "amountUsd");
    const reqRwf = sumField(REQUISITION, "amountRwf");
    const serviceMix = groupCount(FILE_REGISTER, "services");
    const borderMix = groupCount(FILE_REGISTER, "borders");

    return (
      <div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <KpiCard
            title="Total Registered Files"
            value={FILE_REGISTER.length}
            subtitle="Active 2026 shipment files"
            accent="#c81e1e"
          />
          <KpiCard
            title="Total Gross Weight"
            value={`${totalWeight.toLocaleString()} kg`}
            subtitle="Across all logged containers/cargo"
            accent="#0f4c6c"
          />
          <KpiCard
            title="Operational Requisitions"
            value={REQUISITION.length}
            subtitle={`$${reqUsd.toLocaleString()} USD | ${reqRwf.toLocaleString()} RWF`}
            accent="#0369a1"
          />
          <KpiCard
            title="Active Accounts & Partners"
            value={CRM_CLIENTS.length}
            subtitle="Registered in Operations CRM"
            accent="#15803d"
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "14px",
          }}
        >
          <BreakdownBox
            title="Shipment Volume by Service Type"
            items={serviceMix}
          />
          <BreakdownBox title="Corridor & Border Traffic" items={borderMix} />
        </div>
      </div>
    );
  }

  // 2. SALES OVERVIEW
  if (activeDepartment === "Sales") {
    const cargoUsd = sumField(FILE_REGISTER, "USD");
    const activeAccounts = CRM_CLIENTS.filter((c) =>
      ["ACTIVE CLIENT", "VIP ACCOUNT"].includes(c.pipelineStage),
    ).length;
    const openLeads = CRM_CLIENTS.filter((c) =>
      ["LEAD", "QUOTE SENT"].includes(c.pipelineStage),
    ).length;
    const topClients = groupCount(FILE_REGISTER, "client").slice(0, 5);
    const stageMix = groupCount(CRM_CLIENTS, "pipelineStage");

    return (
      <div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <KpiCard
            title="Active & VIP Accounts"
            value={activeAccounts}
            subtitle={`Out of ${CRM_CLIENTS.length} CRM accounts`}
            accent="#15803d"
          />
          <KpiCard
            title="Open Leads & Quotes"
            value={openLeads}
            subtitle="Awaiting conversion to booking"
            accent="#d97706"
          />
          <KpiCard
            title="Booked Shipments"
            value={FILE_REGISTER.length}
            subtitle="Converted client files in 2026"
            accent="#0f4c6c"
          />
          <KpiCard
            title="Booked Cargo Value (USD)"
            value={`$${cargoUsd.toLocaleString()}`}
            subtitle="Declared USD cargo value"
            accent="#c81e1e"
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "14px",
          }}
        >
          <BreakdownBox title="Sales Pipeline Stages" items={stageMix} />
          <BreakdownBox
            title="Top Clients by Shipment Count"
            items={topClients}
          />
        </div>
      </div>
    );
  }

  // 3. FINANCE OVERVIEW (Daily, Weekly & Monthly Requisition Summaries)
  if (activeDepartment === "Finance") {
    const incomeUsd = sumField(COSTING, "incomeUsd");
    const incomeRwf = sumField(COSTING, "incomeRwf");
    const costUsd = sumField(COSTING, "actualCostUsd");
    const costRwf = sumField(COSTING, "actualCostRwf");
    const totalProfit = sumField(COSTING, "profit");
    const vatUsd = sumField(COSTING, "incomeVatUsd");

    const dailyReqs = REQUISITION.filter((r) =>
      isDateInPeriod(r.date, "DAILY"),
    );
    const weeklyReqs = REQUISITION.filter((r) =>
      isDateInPeriod(r.date, "WEEKLY"),
    );
    const monthlyReqs = REQUISITION.filter((r) =>
      isDateInPeriod(r.date, "MONTHLY"),
    );

    const expenseByCategory = groupCount(REQUISITION, "category");

    return (
      <div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <KpiCard
            title="Billed Income"
            value={`$${incomeUsd.toLocaleString()}`}
            subtitle={`${incomeRwf.toLocaleString()} RWF billed`}
            accent="#15803d"
          />
          <KpiCard
            title="Actual Supplier Costs"
            value={`$${costUsd.toLocaleString()}`}
            subtitle={`${costRwf.toLocaleString()} RWF direct costs`}
            accent="#c81e1e"
          />
          <KpiCard
            title="Recorded Net Profit"
            value={`$${totalProfit.toLocaleString()}`}
            subtitle={`Output VAT (USD): $${vatUsd.toLocaleString()}`}
            accent="#0f4c6c"
          />
        </div>

        <h4 style={{ margin: "0 0 10px", color: "#0f172a" }}>
          Requisition Outflows — Daily, Weekly & Monthly Breakdown
        </h4>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <KpiCard
            title="Daily Requisitions (Today)"
            value={`$${sumField(dailyReqs, "amountUsd").toLocaleString()}`}
            subtitle={`${sumField(dailyReqs, "amountRwf").toLocaleString()} RWF (${dailyReqs.length} items)`}
            accent="#0284c7"
          />
          <KpiCard
            title="Weekly Requisitions (7 Days)"
            value={`$${sumField(weeklyReqs, "amountUsd").toLocaleString()}`}
            subtitle={`${sumField(weeklyReqs, "amountRwf").toLocaleString()} RWF (${weeklyReqs.length} items)`}
            accent="#d97706"
          />
          <KpiCard
            title="Monthly Requisitions (This Month)"
            value={`$${sumField(monthlyReqs, "amountUsd").toLocaleString()}`}
            subtitle={`${sumField(monthlyReqs, "amountRwf").toLocaleString()} RWF (${monthlyReqs.length} items)`}
            accent="#7c3aed"
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "14px",
          }}
        >
          <BreakdownBox
            title="Requisitions by Cost Category"
            items={expenseByCategory}
          />
          <BreakdownBox
            title="Client Credit Terms Distribution"
            items={groupCount(CRM_CLIENTS, "creditTerms")}
          />
        </div>
      </div>
    );
  }

  // 4. CLEARING OVERVIEW (No Requisitions)
  const borderMix = groupCount(FILE_REGISTER, "borders");
  const agencyMix = groupCount(FILE_REGISTER, "clearingAgency");
  const ftMix = groupCount(FILE_REGISTER, "ft");

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "14px",
          marginBottom: "18px",
        }}
      >
        <KpiCard
          title="Files Under Clearance"
          value={FILE_REGISTER.length}
          subtitle="Active import/export/transit declarations"
          accent="#0f4c6c"
        />
        <KpiCard
          title="Active Border Checkpoints"
          value={borderMix.length}
          subtitle="Corridor crossing points monitored"
          accent="#c81e1e"
        />
        <KpiCard
          title="Container / Cargo Types"
          value={ftMix.length}
          subtitle="20', 40', LCL & Air shipments"
          accent="#0369a1"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "14px",
        }}
      >
        <BreakdownBox title="Shipments by Border Post" items={borderMix} />
        <BreakdownBox title="Clearing Agency Assignment" items={agencyMix} />
      </div>
    </div>
  );
}

export default DepartmentOverview;
