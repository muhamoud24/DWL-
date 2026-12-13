// src/components/dashboards/OperationsDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import {
  getRequiredDocsForScope,
  normalizeDocumentationScopes,
} from "../../config/permissionsAndSchema";
import { fetchSheetRows } from "../../services/sheetsApi";

function OperationsDashboard() {
  const [shipments, setShipments] = useState([]);
  const [docs, setDocs] = useState([]);
  const [docFilter, setDocFilter] = useState("ALL"); // ALL | COMPLETE | INCOMPLETE
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSheetRows("FILE_REGISTER"),
      fetchSheetRows("SHIPMENT_DOCS"),
    ])
      .then(([fileRows, docRows]) => {
        if (!active) return;
        setShipments([...fileRows]);
        setDocs([...docRows]);
        setError("");
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load operations dashboard data.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const enrichedShipments = useMemo(() => {
    return shipments.map((ship) => {
      const fileKey = (ship.fileNumber || "").trim().toUpperCase();
      const scopes = normalizeDocumentationScopes(ship.scope || ship.services || "DEFAULT");
      const requiredDocs = getRequiredDocsForScope(scopes);
      const uploadedForFile = docs.filter(
        (d) => (d.fileNo || "").trim().toUpperCase() === fileKey,
      );
      const uploadedTypes = uploadedForFile.map((d) =>
        (d.docType || "").trim().toUpperCase(),
      );

      const receivedDocs = requiredDocs.filter((reqDoc) =>
        uploadedTypes.some(
          (u) =>
            u.includes(reqDoc.toUpperCase()) ||
            reqDoc.toUpperCase().includes(u),
        ),
      );
      const pendingDocs = requiredDocs.filter(
        (reqDoc) => !receivedDocs.includes(reqDoc),
      );
      const isComplete = pendingDocs.length === 0 && requiredDocs.length > 0;

      return {
        ...ship,
        scopes,
        scopeLabel: scopes.join(", "),
        requiredDocs,
        receivedDocs,
        pendingDocs,
        isComplete,
      };
    });
  }, [shipments, docs]);

  const summary = useMemo(() => {
    const total = enrichedShipments.length;
    const complete = enrichedShipments.filter((s) => s.isComplete).length;
    const incomplete = total - complete;

    const scopeCounts = {};
    enrichedShipments.forEach((s) => {
      s.scopes.forEach((scope) => {
        scopeCounts[scope] = (scopeCounts[scope] || 0) + 1;
      });
    });

    return {
      total,
      complete,
      incomplete,
      completePct: total > 0 ? Math.round((complete / total) * 100) : 0,
      scopes: Object.entries(scopeCounts),
    };
  }, [enrichedShipments]);

  const filteredList = useMemo(() => {
    if (docFilter === "COMPLETE")
      return enrichedShipments.filter((s) => s.isComplete);
    if (docFilter === "INCOMPLETE")
      return enrichedShipments.filter((s) => !s.isComplete);
    return enrichedShipments;
  }, [enrichedShipments, docFilter]);

  return (
    <div>
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>
        Operations Shipments & Document Readiness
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
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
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
            Total Shipments
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>
            {summary.total}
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
            Shipments With All Documents
          </div>
          <div
            style={{ fontSize: "1.35rem", fontWeight: 800, color: "#15803d" }}
          >
            {summary.complete} ({summary.completePct}%)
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
            Shipments Missing Documents
          </div>
          <div
            style={{ fontSize: "1.35rem", fontWeight: 800, color: "#dc2626" }}
          >
            {summary.incomplete}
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
          <h4 style={{ marginTop: 0 }}>Document Completion Ratio</h4>
          <div
            style={{
              display: "flex",
              height: "22px",
              borderRadius: "6px",
              overflow: "hidden",
              background: "#fee2e2",
              marginBottom: "8px",
            }}
          >
            <div
              style={{
                width: `${summary.completePct}%`,
                background: "#15803d",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.8rem",
              fontWeight: 700,
            }}
          >
            <span style={{ color: "#15803d" }}>
              All Docs Complete: {summary.complete}
            </span>
            <span style={{ color: "#dc2626" }}>
              Incomplete Docs: {summary.incomplete}
            </span>
          </div>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "14px",
          }}
        >
          <h4 style={{ marginTop: 0 }}>Shipments by Scope of Work</h4>
          {summary.scopes.map(([scope, count]) => (
            <div
              key={scope}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.82rem",
                padding: "4px 0",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <strong>{scope}</strong>
              <span>{count} shipments</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginBottom: "12px",
          flexWrap: "wrap",
        }}
      >
        {[
          { id: "ALL", label: `All Shipments (${summary.total})` },
          {
            id: "COMPLETE",
            label: `All Documents Ready (${summary.complete})`,
          },
          {
            id: "INCOMPLETE",
            label: `Missing / Pending Documents (${summary.incomplete})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDocFilter(tab.id)}
            style={{
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              background: docFilter === tab.id ? "#0f4c6c" : "#e2e8f0",
              color: docFilter === tab.id ? "#fff" : "#0f172a",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scope & Document Matrix Table */}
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
              <th style={{ padding: "8px" }}>FILE NO</th>
              <th style={{ padding: "8px" }}>CLIENT</th>
              <th style={{ padding: "8px" }}>SCOPE OF WORK</th>
              <th style={{ padding: "8px" }}>NEEDED DOCUMENTS</th>
              <th style={{ padding: "8px" }}>RECEIVED DOCUMENTS</th>
              <th style={{ padding: "8px" }}>PENDING DOCUMENTS</th>
              <th style={{ padding: "8px" }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.map((s, idx) => (
              <tr
                key={s.fileNumber || idx}
                style={{
                  borderBottom: "1px solid #e2e8f0",
                  verticalAlign: "top",
                }}
              >
                <td style={{ padding: "8px", fontWeight: 700 }}>
                  {s.fileNumber}
                </td>
                <td style={{ padding: "8px" }}>{s.client}</td>
                <td style={{ padding: "8px", fontWeight: 700 }}>
                  {s.scopeLabel}
                </td>
                <td style={{ padding: "8px" }}>{s.requiredDocs.join(", ")}</td>
                <td
                  style={{ padding: "8px", color: "#15803d", fontWeight: 600 }}
                >
                  {s.receivedDocs.length > 0
                    ? s.receivedDocs.join(", ")
                    : "None yet"}
                </td>
                <td
                  style={{ padding: "8px", color: "#b91c1c", fontWeight: 600 }}
                >
                  {s.pendingDocs.length > 0 ? s.pendingDocs.join(", ") : "—"}
                </td>
                <td style={{ padding: "8px" }}>
                  <span
                    style={{
                      padding: "3px 8px",
                      borderRadius: "999px",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      background: s.isComplete ? "#dcfce7" : "#fee2e2",
                      color: s.isComplete ? "#15803d" : "#b91c1c",
                    }}
                  >
                    {s.isComplete
                      ? "COMPLETE"
                      : `${s.pendingDocs.length} PENDING`}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default OperationsDashboard;
