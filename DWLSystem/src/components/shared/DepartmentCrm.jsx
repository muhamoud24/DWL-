// src/components/shared/DepartmentCrm.jsx
import { useEffect, useMemo, useState } from "react";
import {
  canEditCrm,
  CRM_PIPELINE_STAGES,
  CRM_SCHEMA,
  DEPARTMENT_CONFIG,
  normalizePipelineStage,
} from "../../config/permissionsAndSchema";
import { fetchAllTables, insertSheetRow } from "../../services/sheetsApi";

function DepartmentCrm({ currentUser, activeDepartment }) {
  const [clients, setClients] = useState([]);
  const [registerRows, setRegisterRows] = useState([]);
  const [costingRows, setCostingRows] = useState([]);
  const [formValues, setFormValues] = useState({
    pipelineStage: "NEW LEAD",
    creditTerms: "PREPAID / COD",
  });
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const editable = canEditCrm(currentUser, activeDepartment);
  const crmTitle = DEPARTMENT_CONFIG[activeDepartment]?.crmTitle || "Department CRM";

  useEffect(() => {
    loadCrmData();
  }, [activeDepartment]);

  async function loadCrmData() {
    const db = await fetchAllTables();
    setClients(db.CRM_CLIENTS || []);
    setRegisterRows(db.FILE_REGISTER || []);
    setCostingRows(db.COSTING || []);
  }

  async function handleAddClient(e) {
    e.preventDefault();
    if (!editable) return;

    setErrorMsg("");
    try {
      await insertSheetRow("CRM_CLIENTS", formValues);
      setStatusMsg(`Added ${formValues.companyName} (${formValues.clientCode}) to CRM.`);
      setFormValues({ pipelineStage: "NEW LEAD", creditTerms: "PREPAID / COD" });
      try {
        await loadCrmData();
      } catch (error) {
        setErrorMsg(
          error instanceof Error
            ? `Record saved, but CRM refresh failed: ${error.message}`
            : "Record saved, but CRM could not be refreshed.",
        );
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "The CRM record could not be saved.");
    }
  }

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchesStage =
        stageFilter === "ALL" ||
        normalizePipelineStage(c.pipelineStage) === stageFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q || Object.values(c).some((v) => String(v || "").toLowerCase().includes(q));
      return matchesStage && matchesSearch;
    });
  }, [clients, search, stageFilter]);

  return (
    <div>
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>{crmTitle}</h3>

      {editable && (
        <form
          onSubmit={handleAddClient}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "16px",
            background: "#ffffff",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
              gap: "12px",
            }}
          >
            {CRM_SCHEMA.fields.map((field) => (
              <div key={field.key} style={{ display: "flex", flexDirection: "column" }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                  {field.label} {field.required && <span style={{ color: "#dc2626" }}>*</span>}
                </label>
                {field.type === "select" ? (
                  <select
                    value={formValues[field.key] || ""}
                    onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  >
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type || "text"}
                    required={field.required}
                    placeholder={field.placeholder || ""}
                    value={formValues[field.key] || ""}
                    onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  />
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="submit"
              style={{
                background: "#0f4c6c",
                color: "#fff",
                border: "none",
                padding: "9px 16px",
                borderRadius: "6px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Register Client Account
            </button>
            {statusMsg && <span style={{ color: "#15803d", fontWeight: 600 }}>{statusMsg}</span>}
            {errorMsg && <span role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>{errorMsg}</span>}
          </div>
        </form>
      )}

      {/* Search & Stage Filter */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
        <input
          type="text"
          placeholder="Search client, TIN, contact, owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: "1 1 240px", padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
        />
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
        >
          <option value="ALL">All Stages</option>
          {CRM_PIPELINE_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </div>

      {/* CRM Directory Table */}
      <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
          <thead>
            <tr style={{ background: "#dce6f1", textAlign: "left" }}>
              <th style={{ padding: "8px" }}>CODE</th>
              <th style={{ padding: "8px" }}>COMPANY NAME</th>
              <th style={{ padding: "8px" }}>STAGE</th>
              <th style={{ padding: "8px" }}>CONTACT</th>
              {activeDepartment === "Finance" ? (
                <>
                  <th style={{ padding: "8px" }}>TIN</th>
                  <th style={{ padding: "8px" }}>CREDIT TERMS</th>
                  <th style={{ padding: "8px" }}>BILLED INCOME (USD)</th>
                </>
              ) : (
                <>
                  <th style={{ padding: "8px" }}>ACCOUNT OWNER</th>
                  <th style={{ padding: "8px" }}>TOTAL SHIPMENTS</th>
                  <th style={{ padding: "8px" }}>NOTES</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {filteredClients.map((client, idx) => {
              const nameUpper = (client.companyName || "").toUpperCase();
              const shipmentCount = registerRows.filter(
                (r) => (r.client || "").toUpperCase() === nameUpper
              ).length;
              const billedUsd = costingRows
                .filter((r) => (r.customer || "").toUpperCase() === nameUpper)
                .reduce((sum, r) => sum + (parseFloat(r.incomeUsd) || 0), 0);

              return (
                <tr key={idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "8px", fontWeight: 700 }}>{client.clientCode}</td>
                  <td style={{ padding: "8px", fontWeight: 600 }}>{client.companyName}</td>
                  <td style={{ padding: "8px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        background: "#e0f2fe",
                        color: "#0369a1",
                      }}
                    >
                      {client.pipelineStage}
                    </span>
                  </td>
                  <td style={{ padding: "8px" }}>
                    {client.contactPerson} {client.phone ? `(${client.phone})` : ""}
                  </td>
                  {activeDepartment === "Finance" ? (
                    <>
                      <td style={{ padding: "8px" }}>{client.tinNumber || "—"}</td>
                      <td style={{ padding: "8px" }}>{client.creditTerms || "—"}</td>
                      <td style={{ padding: "8px", fontWeight: 700 }}>
                        ${billedUsd.toLocaleString()}
                      </td>
                    </>
                  ) : (
                    <>
                      <td style={{ padding: "8px" }}>{client.accountOwner || "—"}</td>
                      <td style={{ padding: "8px", fontWeight: 700 }}>{shipmentCount}</td>
                      <td style={{ padding: "8px" }}>{client.notes || "—"}</td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DepartmentCrm;