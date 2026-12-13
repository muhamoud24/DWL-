// src/components/dashboards/SalesDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import {
  CRM_PIPELINE_STAGES,
  normalizePipelineStage,
} from "../../config/permissionsAndSchema";
import { fetchSheetRows, updateSheetRowByKey } from "../../services/sheetsApi";

function SalesDashboard() {
  const [clients, setClients] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [lastSynced, setLastSynced] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [loadError, setLoadError] = useState("");

  function loadRealTimeData(isActive) {
    return Promise.all([
      fetchSheetRows("CRM_CLIENTS"),
      fetchSheetRows("FILE_REGISTER"),
    ])
      .then(([crmRows, fileRows]) => {
        if (isActive && !isActive()) return;
        setClients([...crmRows]);
        setShipments([...fileRows]);
        setLastSynced(new Date().toLocaleTimeString());
        setLoadError("");
      })
      .catch((error) => {
        if (isActive && !isActive()) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Could not load sales dashboard data.",
        );
      });
  }

  useEffect(() => {
    let active = true;
    const sync = () => loadRealTimeData(() => active);
    sync();
    const interval = setInterval(sync, 15000);
    const onStorageSync = sync;
    window.addEventListener("storage", onStorageSync);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("storage", onStorageSync);
    };
  }, []);

  const stats = useMemo(() => {
    const totalLeads = clients.length;
    const wonClients = clients.filter(
      (client) => normalizePipelineStage(client.pipelineStage) === "WON / ACTIVE",
    );
    const openLeads = clients.filter((client) =>
      ["NEW LEAD", "QUALIFIED", "QUOTE SENT", "NEGOTIATION"].includes(
        normalizePipelineStage(client.pipelineStage),
      ),
    );
    const pipelineUsd = openLeads.reduce(
      (sum, c) => sum + (parseFloat(c.estimatedValueUsd) || 0),
      0,
    );
    const wonUsd = wonClients.reduce(
      (sum, c) => sum + (parseFloat(c.estimatedValueUsd) || 0),
      0,
    );
    const conversionRate =
      totalLeads > 0 ? Math.round((wonClients.length / totalLeads) * 100) : 0;

    const byStage = CRM_PIPELINE_STAGES.map((stage) => {
      const items = clients.filter(
        (client) => normalizePipelineStage(client.pipelineStage) === stage,
      );
      const value = items.reduce(
        (s, c) => s + (parseFloat(c.estimatedValueUsd) || 0),
        0,
      );
      return { stage, count: items.length, value };
    });

    const sourceMap = {};
    clients.forEach((c) => {
      const src = c.leadSource || "REFERRAL";
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });

    return {
      totalLeads,
      wonCount: wonClients.length,
      pipelineUsd,
      wonUsd,
      conversionRate,
      byStage,
      sources: Object.entries(sourceMap),
      totalShipments: shipments.length,
    };
  }, [clients, shipments]);

  async function handleQuickStageChange(clientCode, newStage) {
    setLoadError("");
    try {
      const updated = await updateSheetRowByKey(
        "CRM_CLIENTS",
        "clientCode",
        clientCode,
        {
          pipelineStage: newStage,
        },
      );
      setClients([...updated]);
      setLastSynced(new Date().toLocaleTimeString());
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not update the client pipeline stage.",
      );
    }
  }

  const visibleClients = useMemo(() => {
    if (stageFilter === "ALL") return clients;
    return clients.filter(
      (client) => normalizePipelineStage(client.pipelineStage) === stageFilter,
    );
  }, [clients, stageFilter]);

  const maxStageCount = Math.max(...stats.byStage.map((s) => s.count), 1);

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "14px",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <h3 style={{ margin: 0, color: "#0f172a" }}>
          Sales & Real-Time CRM Dashboard
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: 700 }}
          >
            ● Live Sync Active ({lastSynced || "Syncing..."})
          </span>
          <button
            type="button"
            onClick={() => loadRealTimeData()}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              background: "#fff",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            Refresh Now
          </button>
        </div>
      </div>

      {loadError && (
        <p className="login-error" role="alert">
          {loadError}
        </p>
      )}

      {/* Summary KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        {[
          {
            label: "Total CRM Leads & Accounts",
            val: stats.totalLeads,
            color: "#1d4ed8",
          },
          {
            label: "Open Pipeline Value",
            val: `$${stats.pipelineUsd.toLocaleString()}`,
            color: "#0f4c6c",
          },
          {
            label: "Won / Active Clients",
            val: `${stats.wonCount} ($${stats.wonUsd.toLocaleString()})`,
            color: "#15803d",
          },
          {
            label: "Lead Conversion Rate",
            val: `${stats.conversionRate}%`,
            color: "#b45309",
          },
          {
            label: "Registered Shipments",
            val: stats.totalShipments,
            color: "#7c3aed",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: "#fff",
              border: "1px solid #cbd5e1",
              borderLeft: `4px solid ${kpi.color}`,
              borderRadius: "8px",
              padding: "12px",
            }}
          >
            <div
              style={{ fontSize: "0.75rem", color: "#475569", fontWeight: 700 }}
            >
              {kpi.label}
            </div>
            <div
              style={{
                fontSize: "1.22rem",
                fontWeight: 800,
                color: "#0f172a",
                marginTop: "4px",
              }}
            >
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* Visual Graphs: Pipeline Stages & Lead Sources */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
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
          <h4 style={{ marginTop: 0, marginBottom: "12px" }}>
            Leads Funnel by Stage
          </h4>
          {stats.byStage.map((item) => (
            <div key={item.stage} style={{ marginBottom: "9px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  marginBottom: "3px",
                }}
              >
                <span>{item.stage}</span>
                <span>
                  {item.count} leads (${item.value.toLocaleString()})
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "10px",
                  background: "#e2e8f0",
                  borderRadius: "999px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(item.count / maxStageCount) * 100}%`,
                    height: "100%",
                    background: item.stage.includes("WON")
                      ? "#15803d"
                      : item.stage.includes("LOST")
                        ? "#dc2626"
                        : "#2563eb",
                    transition: "width 0.3s ease",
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
          <h4 style={{ marginTop: 0, marginBottom: "12px" }}>
            Lead Acquisition Breakdown
          </h4>
          {stats.sources.map(([source, count]) => {
            const pct =
              stats.totalLeads > 0
                ? Math.round((count / stats.totalLeads) * 100)
                : 0;
            return (
              <div key={source} style={{ marginBottom: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    marginBottom: "3px",
                  }}
                >
                  <span>{source}</span>
                  <span>
                    {count} ({pct}%)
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
                      width: `${pct}%`,
                      height: "100%",
                      background: "#0f4c6c",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live CRM Table */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #cbd5e1",
          borderRadius: "8px",
          padding: "14px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "12px",
          }}
        >
          <h4 style={{ margin: 0 }}>
            Real-Time CRM Accounts & Leads ({visibleClients.length})
          </h4>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontWeight: 700,
            }}
          >
            <option value="ALL">All Stages</option>
            {CRM_PIPELINE_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.82rem",
            }}
          >
            <thead>
              <tr style={{ background: "#dce6f1", textAlign: "left" }}>
                <th style={{ padding: "8px" }}>CODE</th>
                <th style={{ padding: "8px" }}>COMPANY</th>
                <th style={{ padding: "8px" }}>CONTACT</th>
                <th style={{ padding: "8px" }}>LEAD SOURCE</th>
                <th style={{ padding: "8px" }}>EST. VALUE</th>
                <th style={{ padding: "8px" }}>NEXT FOLLOW-UP</th>
                <th style={{ padding: "8px" }}>STAGE</th>
              </tr>
            </thead>
            <tbody>
              {visibleClients.map((c, idx) => (
                <tr
                  key={c.clientCode || idx}
                  style={{ borderBottom: "1px solid #e2e8f0" }}
                >
                  <td style={{ padding: "8px", fontWeight: 700 }}>
                    {c.clientCode}
                  </td>
                  <td style={{ padding: "8px", fontWeight: 700 }}>
                    {c.companyName}
                  </td>
                  <td style={{ padding: "8px" }}>
                    {c.contactPerson} ({c.phone})
                  </td>
                  <td style={{ padding: "8px" }}>{c.leadSource || "—"}</td>
                  <td style={{ padding: "8px" }}>
                    ${(parseFloat(c.estimatedValueUsd) || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: "8px" }}>{c.nextFollowUp || "—"}</td>
                  <td style={{ padding: "8px" }}>
                    <select
                      value={normalizePipelineStage(c.pipelineStage)}
                      onChange={(e) =>
                        handleQuickStageChange(c.clientCode, e.target.value)
                      }
                      style={{
                        padding: "4px 8px",
                        borderRadius: "5px",
                        border: "1px solid #94a3b8",
                        fontWeight: 700,
                      }}
                    >
                      {CRM_PIPELINE_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default SalesDashboard;
