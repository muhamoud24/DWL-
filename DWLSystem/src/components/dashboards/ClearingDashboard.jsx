// src/components/dashboards/ClearingDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import { fetchSheetRows, updateSheetRowByKey } from "../../services/sheetsApi";

function ClearingDashboard() {
  const [shipments, setShipments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | PENDING | CLEARED
  const [draftNotes, setDraftNotes] = useState({});
  const [savedBanner, setSavedBanner] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchSheetRows("FILE_REGISTER")
      .then((rows) => {
        if (!active) return;
        setShipments([...rows]);
        const notesMap = {};
        rows.forEach((r) => {
          notesMap[r.fileNumber] = r.clearingDocNote || "";
        });
        setDraftNotes(notesMap);
        setError("");
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load clearing dashboard data.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveClearingStatus(fileNumber, clearingStatus) {
    setError("");
    setSavedBanner("");
    try {
      const updated = await updateSheetRowByKey(
        "FILE_REGISTER",
        "fileNumber",
        fileNumber,
        {
          clearingStatus,
          clearingDocNote: draftNotes[fileNumber] || "",
          clearingUpdatedAt: new Date().toLocaleDateString(),
        },
      );
      setShipments([...updated]);
      setSavedBanner(
        `Updated clearing & documentation status for ${fileNumber}.`,
      );
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Could not update clearing documentation status.",
      );
    }
  }

  const counts = useMemo(() => {
    const cleared = shipments.filter(
      (s) => (s.clearingStatus || "").toUpperCase() === "CLEARED",
    ).length;
    const pending = shipments.length - cleared;
    return { total: shipments.length, cleared, pending };
  }, [shipments]);

  const visibleShipments = useMemo(() => {
    if (statusFilter === "CLEARED") {
      return shipments.filter(
        (s) => (s.clearingStatus || "").toUpperCase() === "CLEARED",
      );
    }
    if (statusFilter === "PENDING") {
      return shipments.filter(
        (s) => (s.clearingStatus || "").toUpperCase() !== "CLEARED",
      );
    }
    return shipments;
  }, [shipments, statusFilter]);

  return (
    <div>
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>
        Clearing & Border Documentation Status
      </h3>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {savedBanner && (
        <div
          style={{
            padding: "8px 12px",
            background: "#dcfce7",
            color: "#15803d",
            borderRadius: "6px",
            fontWeight: 700,
            marginBottom: "12px",
          }}
        >
          {savedBanner}
        </div>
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
            {counts.total}
          </div>
        </div>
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
            Pending Shipments
          </div>
          <div
            style={{ fontSize: "1.35rem", fontWeight: 800, color: "#d97706" }}
          >
            {counts.pending}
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
            Cleared Shipments
          </div>
          <div
            style={{ fontSize: "1.35rem", fontWeight: 800, color: "#15803d" }}
          >
            {counts.cleared}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        {[
          { id: "ALL", label: `All Shipments (${counts.total})` },
          { id: "PENDING", label: `Pending Shipments (${counts.pending})` },
          { id: "CLEARED", label: `Cleared Shipments (${counts.cleared})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            style={{
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              background: statusFilter === tab.id ? "#0f4c6c" : "#e2e8f0",
              color: statusFilter === tab.id ? "#fff" : "#0f172a",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Editable Documentation Status Table */}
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
              <th style={{ padding: "8px" }}>CONTAINER / AWB</th>
              <th style={{ padding: "8px" }}>BORDERS / ROUTE</th>
              <th style={{ padding: "8px" }}>CLEARANCE STATUS</th>
              <th style={{ padding: "8px", minWidth: "260px" }}>
                WRITTEN DOCUMENTATION STATUS
              </th>
              <th style={{ padding: "8px" }}>SAVE</th>
            </tr>
          </thead>
          <tbody>
            {visibleShipments.map((s, idx) => {
              const currentStatus = (
                s.clearingStatus || "PENDING"
              ).toUpperCase();
              return (
                <tr
                  key={s.fileNumber || idx}
                  style={{ borderBottom: "1px solid #e2e8f0" }}
                >
                  <td style={{ padding: "8px", fontWeight: 700 }}>
                    {s.fileNumber}
                  </td>
                  <td style={{ padding: "8px" }}>{s.client}</td>
                  <td style={{ padding: "8px" }}>
                    {s.container || "—"} / {s.bookingAwb || "—"}
                  </td>
                  <td style={{ padding: "8px" }}>
                    {s.borders || "—"} ({s.pol} → {s.pod})
                  </td>
                  <td style={{ padding: "8px" }}>
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        handleSaveClearingStatus(s.fileNumber, e.target.value)
                      }
                      style={{
                        padding: "5px 8px",
                        borderRadius: "5px",
                        border: "1px solid #94a3b8",
                        fontWeight: 700,
                        background:
                          currentStatus === "CLEARED" ? "#dcfce7" : "#fef3c7",
                        color:
                          currentStatus === "CLEARED" ? "#15803d" : "#b45309",
                      }}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="IN CUSTOMS">IN CUSTOMS</option>
                      <option value="CLEARED">CLEARED</option>
                    </select>
                  </td>
                  <td style={{ padding: "8px" }}>
                    <input
                      type="text"
                      placeholder="Write documentation status (e.g. RRA entry assessed, T1 validated)..."
                      value={draftNotes[s.fileNumber] ?? ""}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({
                          ...prev,
                          [s.fileNumber]: e.target.value,
                        }))
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "5px",
                        border: "1px solid #cbd5e1",
                      }}
                    />
                  </td>
                  <td style={{ padding: "8px" }}>
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveClearingStatus(s.fileNumber, currentStatus)
                      }
                      style={{
                        padding: "6px 12px",
                        borderRadius: "5px",
                        border: "none",
                        background: "#0f4c6c",
                        color: "#fff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Update
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ClearingDashboard;
