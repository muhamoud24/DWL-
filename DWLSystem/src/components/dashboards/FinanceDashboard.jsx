// src/components/dashboards/FinanceDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import { fetchSheetRows } from "../../services/sheetsApi";

function FinanceDashboard() {
  const [requisitions, setRequisitions] = useState([]);
  const [costing, setCosting] = useState([]);
  const [tabFilter, setTabFilter] = useState("PENDING");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSheetRows("REQUISITION"),
      fetchSheetRows("COSTING"),
    ])
      .then(([reqRows, costRows]) => {
        if (!active) return;
        setRequisitions([...reqRows]);
        setCosting([...costRows]);
        setError("");
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load finance dashboard data.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const approved = requisitions.filter(
      (r) => (r.approvalStatus || "").toUpperCase() === "APPROVED",
    );
    const disapproved = requisitions.filter(
      (r) => (r.approvalStatus || "").toUpperCase() === "DISAPPROVED",
    );
    const pending = requisitions.filter(
      (r) =>
        !["APPROVED", "DISAPPROVED"].includes(
          (r.approvalStatus || "").toUpperCase(),
        ),
    );

    const sumKey = (list, key) =>
      list.reduce((s, r) => s + (parseFloat(r[key]) || 0), 0);

    const categoryMap = {};
    approved.forEach((r) => {
      const cat = r.category || "OTHER";
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    const totalIncomeUsd = costing.reduce(
      (s, c) => s + (parseFloat(c.incomeUsd) || 0),
      0,
    );
    const totalProfit = costing.reduce(
      (s, c) => s + (parseFloat(c.profit) || 0),
      0,
    );

    return {
      approved,
      pending,
      disapproved,
      approvedUsd: sumKey(approved, "amountUsd"),
      approvedRwf: sumKey(approved, "amountRwf"),
      pendingUsd: sumKey(pending, "amountUsd"),
      pendingRwf: sumKey(pending, "amountRwf"),
      categories: Object.entries(categoryMap),
      totalIncomeUsd,
      totalProfit,
    };
  }, [requisitions, costing]);

  const displayedList =
    tabFilter === "APPROVED"
      ? stats.approved
      : tabFilter === "DISAPPROVED"
        ? stats.disapproved
        : stats.pending;

  const totalReqs = requisitions.length || 1;

  return (
    <div>
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>
        Finance Department Summary & Requisition Control
      </h3>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderLeft: "4px solid #d97706",
            borderRadius: "8px",
            padding: "12px",
          }}
        >
          <div
            style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}
          >
            Pending Approval Requisitions
          </div>
          <div
            style={{ fontSize: "1.25rem", fontWeight: 800, color: "#d97706" }}
          >
            {stats.pending.length} Pending
          </div>
          <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
            ${stats.pendingUsd.toLocaleString()} USD |{" "}
            {stats.pendingRwf.toLocaleString()} RWF
          </div>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderLeft: "4px solid #15803d",
            borderRadius: "8px",
            padding: "12px",
          }}
        >
          <div
            style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}
          >
            Approved Requisitions
          </div>
          <div
            style={{ fontSize: "1.25rem", fontWeight: 800, color: "#15803d" }}
          >
            {stats.approved.length} Approved
          </div>
          <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
            ${stats.approvedUsd.toLocaleString()} USD |{" "}
            {stats.approvedRwf.toLocaleString()} RWF
          </div>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderLeft: "4px solid #dc2626",
            borderRadius: "8px",
            padding: "12px",
          }}
        >
          <div
            style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}
          >
            Disapproved Requisitions
          </div>
          <div
            style={{ fontSize: "1.25rem", fontWeight: 800, color: "#dc2626" }}
          >
            {stats.disapproved.length}
          </div>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderLeft: "4px solid #0f4c6c",
            borderRadius: "8px",
            padding: "12px",
          }}
        >
          <div
            style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}
          >
            Costing Income & Net Profit
          </div>
          <div style={{ fontSize: "1.15rem", fontWeight: 800 }}>
            ${stats.totalIncomeUsd.toLocaleString()} / Profit: $
            {stats.totalProfit.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Visual Charts */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "14px",
          }}
        >
          <h4 style={{ marginTop: 0 }}>
            Requisition Approval Visual Breakdown
          </h4>
          {[
            {
              label: "Approved",
              count: stats.approved.length,
              color: "#15803d",
            },
            {
              label: "Pending Approval",
              count: stats.pending.length,
              color: "#d97706",
            },
            {
              label: "Disapproved",
              count: stats.disapproved.length,
              color: "#dc2626",
            },
          ].map((item) => (
            <div key={item.label} style={{ marginBottom: "10px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  marginBottom: "3px",
                }}
              >
                <span>{item.label}</span>
                <span>
                  {item.count} ({Math.round((item.count / totalReqs) * 100)}%)
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "10px",
                  background: "#f1f5f9",
                  borderRadius: "999px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(item.count / totalReqs) * 100}%`,
                    height: "100%",
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "14px",
          }}
        >
          <h4 style={{ marginTop: 0 }}>
            Approved Requests by Expense Category
          </h4>
          {stats.categories.length === 0 ? (
            <p style={{ fontSize: "0.84rem", color: "#64748b" }}>
              No approved requisitions recorded yet.
            </p>
          ) : (
            stats.categories.map(([cat, count]) => (
              <div
                key={cat}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.82rem",
                  padding: "5px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <strong>{cat}</strong>
                <span>{count} approved vouchers</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Tabs & Table */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        {[
          {
            id: "PENDING",
            label: `Pending Approval (${stats.pending.length})`,
          },
          { id: "APPROVED", label: `Approved (${stats.approved.length})` },
          {
            id: "DISAPPROVED",
            label: `Disapproved (${stats.disapproved.length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTabFilter(t.id)}
            style={{
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              background: tabFilter === t.id ? "#0f4c6c" : "#e2e8f0",
              color: tabFilter === t.id ? "#fff" : "#0f172a",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        style={{
          overflowX: "auto",
          background: "#fff",
          border: "1px solid #cbd5e1",
          borderRadius: "8px",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.82rem",
          }}
        >
          <thead>
            <tr style={{ background: "#dce6f1", textAlign: "left" }}>
              <th style={{ padding: "8px" }}>REF NO</th>
              <th style={{ padding: "8px" }}>DATE</th>
              <th style={{ padding: "8px" }}>FILE NO</th>
              <th style={{ padding: "8px" }}>CATEGORY</th>
              <th style={{ padding: "8px" }}>DESCRIPTION</th>
              <th style={{ padding: "8px" }}>AMOUNT</th>
              <th style={{ padding: "8px" }}>OPS SIGNED COPY</th>
              <th style={{ padding: "8px" }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {displayedList.map((r, idx) => (
              <tr
                key={r.requisitionNumber || idx}
                style={{ borderBottom: "1px solid #e2e8f0" }}
              >
                <td style={{ padding: "8px", fontWeight: 700 }}>
                  {r.requisitionNumber}
                </td>
                <td style={{ padding: "8px" }}>{r.date}</td>
                <td style={{ padding: "8px" }}>{r.fileNo}</td>
                <td style={{ padding: "8px" }}>{r.category}</td>
                <td style={{ padding: "8px" }}>{r.description}</td>
                <td style={{ padding: "8px", fontWeight: 700 }}>
                  {r.amountUsd
                    ? `$${r.amountUsd} USD`
                    : `${Number(r.amountRwf || 0).toLocaleString()} RWF`}
                </td>
                <td style={{ padding: "8px" }}>
                  {r.signedCopyId ? "Attached ✓" : "Missing"}
                </td>
                <td style={{ padding: "8px", fontWeight: 700 }}>
                  {r.approvalStatus || "PENDING"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FinanceDashboard;
