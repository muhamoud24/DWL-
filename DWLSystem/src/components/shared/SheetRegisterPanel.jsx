// src/components/shared/SheetRegisterPanel.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  canApproveRequisition,
  canEditSheet,
  canUploadSignedRequisition,
  normalizeDocumentationScopes,
  DOCUMENTATION_SCOPES,
  REQUISITION_CATEGORIES,
  REGISTER_CURRENCIES,
  SHEETS_SCHEMA,
  STANDARD_CURRENCIES,
} from "../../config/permissionsAndSchema";
import {
  attachSignedRequisition,
  fetchSheetRows,
  insertSheetRow,
  lookupByFileKey,
  updateSheetRowByKey,
  updateRequisitionFinanceDecision,
  addRequisitionCategory,
  getRequisitionCategories,
  listDocumentationScopes,
  markRequisitionPaid,
} from "../../services/sheetsApi";
import { isDateInPeriod } from "../../utils/dateFilters";
import RequisitionVoucherModal from "./RequisitionVoucherModal";

function getDefaultFormState(sheetKey) {
  if (sheetKey === "FILE_REGISTER") {
    return { cargoCurrency: "USD", cargoValue: "", scope: [] };
  }
  if (sheetKey === "REQUISITION") {
    return { department: "OPERATIONS", quantity: "1", reqCurrency: "RWF", reqAmount: "" };
  }
  if (sheetKey === "COSTING") {
    return {
      actualCostCurrency: "USD",
      actualCostAmount: "",
      refundCurrency: "USD",
      refundAmount: "",
      incomeCurrency: "USD",
      incomeAmount: "",
      incomeVatCurrency: "USD",
      incomeVatAmount: "",
    };
  }
  return {};
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected document could not be read."));
    };
    reader.onerror = () => reject(reader.error || new Error("The selected document could not be read."));
    reader.readAsDataURL(file);
  });
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function SheetRegisterPanel({ currentUser, activeDepartment, sheetKey }) {
  const schema = SHEETS_SCHEMA[sheetKey];
  const editable = canEditSheet(currentUser, activeDepartment, sheetKey);
  const canUploadSigned = canUploadSignedRequisition(currentUser);
  const canFinanceApprove = canApproveRequisition(currentUser);

  const [rows, setRows] = useState([]);
  const [registerRows, setRegisterRows] = useState([]);
  const [requisitionCategories, setRequisitionCategories] = useState(REQUISITION_CATEGORIES);
  const [scopeFolders, setScopeFolders] = useState([]);
  const [formValues, setFormValues] = useState(() => getDefaultFormState(sheetKey));
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [saveCategoryForReuse, setSaveCategoryForReuse] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [periodFilter, setPeriodFilter] = useState("ALL");
  const [linkedFileData, setLinkedFileData] = useState(null);
  const [editingKey, setEditingKey] = useState("");

  // Modals: Printable PDF Voucher, Document Preview, and Finance Approval Modal
  const [voucherRow, setVoucherRow] = useState(null);
  const [docPreviewModal, setDocPreviewModal] = useState(null);
  const [financeActionRow, setFinanceActionRow] = useState(null);
  const [financeDecision, setFinanceDecision] = useState("APPROVED");
  const [financeNote, setFinanceNote] = useState("");
  const [financeFile, setFinanceFile] = useState(null);

  const loadRows = useCallback(async () => {
    try {
      const data = await fetchSheetRows(sheetKey);
      setRows(data);
      setErrorMessage("");
    } catch (error) {
      setRows([]);
      setErrorMessage(getErrorMessage(error));
    }
  }, [sheetKey]);

  useEffect(() => {
    let active = true;
    fetchSheetRows(sheetKey)
      .then((data) => {
        if (active) {
          setRows(data);
          setErrorMessage("");
        }
      })
      .catch((error) => {
        if (active) {
          setRows([]);
          setErrorMessage(getErrorMessage(error));
        }
      });
    return () => {
      active = false;
    };
  }, [sheetKey, activeDepartment]);

  useEffect(() => {
    let active = true;
    if (sheetKey === "REQUISITION") {
      Promise.all([fetchSheetRows("FILE_REGISTER"), getRequisitionCategories()])
        .then(([register, categories]) => {
          if (!active) return;
          setRegisterRows(register);
          setRequisitionCategories(categories);
        })
        .catch((loadError) => {
          if (active) setErrorMessage(getErrorMessage(loadError));
        });
    }
    if (sheetKey === "FILE_REGISTER") {
      listDocumentationScopes()
        .then((folders) => {
          if (active) setScopeFolders(folders);
        })
        .catch((loadError) => {
          if (active) setErrorMessage(getErrorMessage(loadError));
        });
    }
    return () => {
      active = false;
    };
  }, [sheetKey, activeDepartment]);

  function updateField(key, value) {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!editable) return;

    try {
      setErrorMessage("");
      const selectedCategory =
        sheetKey === "REQUISITION" && formValues.category === "__CUSTOM_CATEGORY__"
          ? customCategoryInput.trim().replace(/\s+/g, " ").toUpperCase()
          : formValues.category;
      if (sheetKey === "REQUISITION" && !selectedCategory) {
        throw new Error("Choose or enter a requisition category.");
      }
      if (
        sheetKey === "REQUISITION" &&
        formValues.category === "__CUSTOM_CATEGORY__" &&
        saveCategoryForReuse
      ) {
        setRequisitionCategories(await addRequisitionCategory(selectedCategory));
      }
      const payload = {
        ...formValues,
        ...(sheetKey === "REQUISITION" ? { category: selectedCategory } : {}),
        ...(sheetKey === "FILE_REGISTER"
          ? { scope: (formValues.scope || []).join(", ") }
          : {}),
        requestedBy: currentUser?.name || currentUser?.email || "Staff",
      };

      const isEditing = Boolean(editingKey);
      const saved = isEditing
        ? await updateSheetRowByKey(
            sheetKey,
            schema.relationalKeyField,
            editingKey,
            payload,
          )
        : await insertSheetRow(sheetKey, payload);
      const keyVal = formValues[schema.relationalKeyField] || "Record";
      setStatusMessage(
        isEditing
          ? `Updated [${editingKey}] in ${schema.title}; linked records were synchronized.`
          : `Appended [${keyVal}] directly to ${schema.title}.`,
      );
      setEditingKey("");
      setFormValues(getDefaultFormState(sheetKey));
      setCustomCategoryInput("");
      setSaveCategoryForReuse(false);
      await loadRows();

      if (sheetKey === "REQUISITION" && !isEditing) {
        setVoucherRow(saved);
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  function handleFileNoSelection(fileNo) {
    const register = registerRows.find(
      (row) => String(row.fileNumber || "").trim().toUpperCase() === fileNo.trim().toUpperCase(),
    );
    setFormValues((previous) => ({
      ...previous,
      fileNo,
      client: register?.client || "",
      awb: register?.bookingAwb || "",
      container: register?.container || "",
    }));
  }

  function handleEditFileRegister(row) {
    const cargoCurrency = REGISTER_CURRENCIES.find((currency) => row[currency]) || "USD";
    const values = Object.fromEntries(
      schema.fields.map((field) => [field.key, row[field.key] || ""]),
    );
    setFormValues({
      ...getDefaultFormState(sheetKey),
      ...values,
      cargoCurrency,
      cargoValue: row[cargoCurrency] || "",
      scope: normalizeDocumentationScopes(row.scope),
    });
    setEditingKey(row.fileNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  // Operations / Operations Manager / Admin: Save signed paper copy
  async function handleUploadSignedPhoto(requisitionNumber, file) {
    if (!file || !canUploadSigned) return;
    try {
      setErrorMessage("");
      const updated = await attachSignedRequisition(
        requisitionNumber,
        await readFileAsDataUrl(file),
        file.name,
        currentUser?.name || currentUser?.email
      );
      setRows(updated);
      setStatusMessage(`Signed requisition saved for ${requisitionNumber}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  // Finance (and Admin): Submit Approve / Disapprove + Attach Decision Copy
  async function handleSubmitFinanceDecision(e) {
    e.preventDefault();
    if (!financeActionRow || !canFinanceApprove) return;

    try {
      setErrorMessage("");
      const fileDataUrl = financeFile ? await readFileAsDataUrl(financeFile) : "";
      const updated = await updateRequisitionFinanceDecision(
        financeActionRow.requisitionNumber,
        {
          decision: financeDecision,
          note: financeNote,
          fileDataUrl,
          fileName: financeFile?.name || "",
          decidedBy: currentUser?.name || currentUser?.email || "Finance",
        }
      );
      setRows(updated);
      setStatusMessage(
        `Requisition ${financeActionRow.requisitionNumber} marked as ${financeDecision}.`
      );
      setFinanceActionRow(null);
      setFinanceNote("");
      setFinanceFile(null);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  async function handleMarkRequisitionPaid(row) {
    try {
      setErrorMessage("");
      setRows(await markRequisitionPaid(row.requisitionNumber));
      setStatusMessage(`Requisition ${row.requisitionNumber} marked paid and moved to actual Costing.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q || Object.values(row).some((v) => String(v || "").toLowerCase().includes(q));
      const rowDate = row.date || "";
      const matchesFrom = !dateFrom || (rowDate && rowDate >= dateFrom);
      const matchesTo = !dateTo || (rowDate && rowDate <= dateTo);
      const matchesPeriod =
        sheetKey === "REQUISITION" ? isDateInPeriod(rowDate, periodFilter) : true;

      return matchesSearch && matchesFrom && matchesTo && matchesPeriod;
    });
  }, [rows, searchQuery, dateFrom, dateTo, periodFilter, sheetKey]);

  const scopeOptions = useMemo(() => {
    const options = new Map();
    [...DOCUMENTATION_SCOPES, ...scopeFolders.map((folder) => folder.name)].forEach((name) => {
      const key = String(name).trim().toUpperCase();
      if (!options.has(key)) options.set(key, name);
    });
    return [...options.values()];
  }, [scopeFolders]);

  const periodTotals = useMemo(() => {
    if (sheetKey !== "REQUISITION") return null;
    return filteredRows.reduce(
      (acc, r) => ({
        usd: acc.usd + (parseFloat(r.amountUsd) || 0),
        rwf: acc.rwf + (parseFloat(r.amountRwf) || 0),
      }),
      { usd: 0, rwf: 0 }
    );
  }, [filteredRows, sheetKey]);

  function handleExportCsv() {
    if (filteredRows.length === 0) {
      alert("No rows match the selected range.");
      return;
    }
    const headers = schema.tableColumns.map((col) => col.label);
    const lines = [
      headers.join(","),
      ...filteredRows.map((row) =>
        schema.tableColumns
          .map((col) => `"${String(row[col.key] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const periodTag = periodFilter !== "ALL" ? `_${periodFilter}` : "";
    const rangeTag = dateFrom || dateTo ? `_${dateFrom || "start"}_to_${dateTo || "end"}` : "";
    a.download = `${schema.tabName}${periodTag}${rangeTag}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleInspectRelational(row) {
    const fileKey = row[schema.relationalKeyField];
    if (!fileKey) return;
    const data = await lookupByFileKey(fileKey);
    setLinkedFileData(data);
  }

  return (
    <div>
      {errorMessage && (
        <p role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>
          Unable to complete this request: {errorMessage}
        </p>
      )}
      {editable ? (
        <form
          onSubmit={handleFormSubmit}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "16px",
            background: "#ffffff",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: "12px", color: "#0f172a" }}>
            {schema.title} — {editingKey ? `Edit ${editingKey}` : "Register Form"}
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
              gap: "12px",
            }}
          >
            {schema.fields.map((field) => {
              const options = field.key === "scope" ? scopeOptions : field.options || [];
              const isCustomCategory =
                field.key === "category" && formValues.category === "__CUSTOM_CATEGORY__";
              const canSaveCategory =
                currentUser?.role === "Admin" ||
                (currentUser?.selectedDepartment || currentUser?.department) === "Operations";
              return (
                <div
                  key={field.key}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gridColumn: field.type === "multi-select" ? "1 / -1" : undefined,
                  }}
                >
                  {field.type !== "multi-select" && (
                    <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                      {field.label} {field.required && <span style={{ color: "#dc2626" }}>*</span>}
                    </label>
                  )}
                  {field.type === "multi-select" ? (
                    <fieldset
                      style={{
                        margin: 0,
                        padding: "10px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                      }}
                    >
                      <legend style={{ padding: "0 4px", fontSize: "0.78rem", fontWeight: 700 }}>
                        {field.label}
                      </legend>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 18px" }}>
                        {options.map((option) => (
                          <label
                            key={option}
                            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                          >
                            <input
                              type="checkbox"
                              checked={(formValues[field.key] || []).includes(option.toUpperCase())}
                              onChange={(event) => {
                                const selected = new Set(formValues[field.key] || []);
                                if (event.target.checked) selected.add(option.toUpperCase());
                                else selected.delete(option.toUpperCase());
                                updateField(
                                  field.key,
                                  options
                                    .map((scope) => scope.toUpperCase())
                                    .filter((scope) => selected.has(scope)),
                                );
                              }}
                            />
                            {option}
                          </label>
                        ))}
                      </div>
                      <small style={{ display: "block", marginTop: "8px", color: "#64748b" }}>
                        Select any combination of scopes.
                      </small>
                    </fieldset>
                  ) : field.type === "file-number" ? (
                    <select
                      required={field.required}
                      value={formValues.fileNo || ""}
                      onChange={(event) => handleFileNoSelection(event.target.value)}
                      style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                    >
                      <option value="">-- Select File No --</option>
                      {registerRows.map((row) => (
                        <option key={row.fileNumber} value={row.fileNumber}>
                          {row.fileNumber}{row.client ? ` — ${row.client}` : ""}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "category" ? (
                    <>
                      <select
                        required={field.required && !isCustomCategory}
                        value={isCustomCategory ? "__CUSTOM_CATEGORY__" : formValues.category || ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          updateField("category", value);
                          if (value !== "__CUSTOM_CATEGORY__") {
                            setCustomCategoryInput("");
                            setSaveCategoryForReuse(false);
                          }
                        }}
                        style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                      >
                        <option value="">-- Select --</option>
                        {[...new Set(requisitionCategories)].map((category) => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                        <option value="__CUSTOM_CATEGORY__">Add a custom category…</option>
                      </select>
                      {isCustomCategory && (
                        <>
                          <input
                            className="field-input"
                            aria-label="Custom requisition category"
                            placeholder="Enter a category for this requisition"
                            value={customCategoryInput}
                            onChange={(event) => setCustomCategoryInput(event.target.value)}
                            required
                          />
                          {canSaveCategory && (
                            <label style={{ marginTop: "6px", fontSize: "0.82rem" }}>
                              <input
                                type="checkbox"
                                checked={saveCategoryForReuse}
                                onChange={(event) => setSaveCategoryForReuse(event.target.checked)}
                              />{" "}
                              Save this category for reuse
                            </label>
                          )}
                        </>
                      )}
                    </>
                  ) : field.type === "readonly" ? (
                    <input
                      className="field-input"
                      value={formValues[field.key] || ""}
                      readOnly
                      aria-readonly="true"
                      placeholder="Automatically filled from File Register"
                    />
                  ) : field.type === "select" ? (
                    <select
                      required={field.required}
                      disabled={Boolean(editingKey && field.key === schema.relationalKeyField)}
                      value={formValues[field.key] || ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                    >
                      <option value="">-- Select --</option>
                      {options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type || "text"}
                      step={field.type === "number" ? "any" : undefined}
                      required={field.required}
                      disabled={
                        Boolean(editingKey && field.key === schema.relationalKeyField) ||
                        Boolean(field.autoFromRegister && formValues[field.key])
                      }
                      placeholder={field.placeholder || ""}
                      value={formValues[field.key] || ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                    />
                  )}
                </div>
              );
            })}

            {sheetKey === "FILE_REGISTER" && (
              <>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                    CARGO CURRENCY
                  </label>
                  <select
                    value={formValues.cargoCurrency || "USD"}
                    onChange={(e) => updateField("cargoCurrency", e.target.value)}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  >
                    {REGISTER_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                    CARGO VALUE ({formValues.cargoCurrency || "USD"})
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={formValues.cargoValue || ""}
                    onChange={(e) => updateField("cargoValue", e.target.value)}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </>
            )}

            {sheetKey === "REQUISITION" && (
              <>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                    CURRENCY
                  </label>
                  <select
                    value={formValues.reqCurrency || "RWF"}
                    onChange={(e) => updateField("reqCurrency", e.target.value)}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  >
                    {STANDARD_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                    TOTAL AMOUNT ({formValues.reqCurrency || "RWF"})
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="0.00"
                    value={formValues.reqAmount || ""}
                    onChange={(e) => updateField("reqAmount", e.target.value)}
                    style={{ padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </>
            )}

            {sheetKey === "COSTING" &&
              [
                { label: "ACTUAL COSTS", currKey: "actualCostCurrency", amtKey: "actualCostAmount" },
                { label: "REFUND", currKey: "refundCurrency", amtKey: "refundAmount" },
                { label: "INCOME", currKey: "incomeCurrency", amtKey: "incomeAmount" },
                { label: "VAT AMOUNT (INCOME)", currKey: "incomeVatCurrency", amtKey: "incomeVatAmount" },
              ].map((block) => (
                <div
                  key={block.amtKey}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    padding: "8px",
                    background: "#f8fafc",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, marginBottom: "4px" }}>
                    {block.label}
                  </label>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <select
                      value={formValues[block.currKey] || "USD"}
                      onChange={(e) => updateField(block.currKey, e.target.value)}
                      style={{ padding: "7px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
                    >
                      {STANDARD_CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={formValues[block.amtKey] || ""}
                      onChange={(e) => updateField(block.amtKey, e.target.value)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        padding: "7px",
                        borderRadius: "5px",
                        border: "1px solid #cbd5e1",
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>

          <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="submit"
              style={{
                background: "#c81e1e",
                color: "#fff",
                border: "none",
                padding: "9px 18px",
                borderRadius: "6px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {editingKey
                ? "Save Changes"
                : sheetKey === "REQUISITION"
                ? "Append to Register & Download PDF Voucher"
                : `Append to ${schema.title}`}
            </button>
            {editingKey && (
              <button
                type="button"
                onClick={() => {
                  setEditingKey("");
                  setFormValues(getDefaultFormState(sheetKey));
                }}
                style={{
                  padding: "9px 14px",
                  borderRadius: "5px",
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Cancel Edit
              </button>
            )}
            {statusMessage && <span style={{ color: "#15803d", fontWeight: 600 }}>{statusMessage}</span>}
          </div>
        </form>
      ) : (
        <p style={{ padding: "10px 14px", background: "#f1f5f9", color: "#334155", borderRadius: "6px" }}>
          Read-Only View: {activeDepartment} can inspect and export {schema.title} records here.
        </p>
      )}

      {/* Daily / Weekly / Monthly Period Switcher for Requisition Sheet */}
      {sheetKey === "REQUISITION" && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
            padding: "10px 14px",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "8px",
            marginBottom: "12px",
          }}
        >
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#1e3a8a" }}>
              Requisition Period:
            </span>
            {[
              { id: "ALL", label: "All Records" },
              { id: "DAILY", label: "Daily (Today)" },
              { id: "WEEKLY", label: "Weekly (7 Days)" },
              { id: "MONTHLY", label: "Monthly (This Month)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriodFilter(tab.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "none",
                  background: periodFilter === tab.id ? "#1d4ed8" : "#ffffff",
                  color: periodFilter === tab.id ? "#ffffff" : "#1e293b",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {periodTotals && (
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>
              Period Total: ${periodTotals.usd.toLocaleString()} USD |{" "}
              {periodTotals.rwf.toLocaleString()} RWF
            </div>
          )}
        </div>
      )}

      {/* Search, Date Range & Export Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "flex-end",
          padding: "12px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          marginBottom: "14px",
        }}
      >
        <div style={{ flex: "1 1 240px" }}>
          <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>
            Search {schema.title}
          </label>
          <input
            type="text"
            placeholder="File No, Client, Container, Invoice..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%", padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
          />
        </div>
        <div>
          <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{ padding: "7px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
          />
        </div>
        <div>
          <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{ padding: "7px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setSearchQuery("");
            setDateFrom("");
            setDateTo("");
            setPeriodFilter("ALL");
          }}
          style={{ padding: "8px 12px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#fff" }}
        >
          Reset
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          style={{
            padding: "8px 14px",
            borderRadius: "5px",
            border: "none",
            background: "#0f4c6c",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Download Range ({filteredRows.length})
        </button>
      </div>

      {/* Data Table */}
      <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
          <thead>
            <tr style={{ background: "#dce6f1", textAlign: "left" }}>
              <th style={{ padding: "8px", borderBottom: "1px solid #94a3b8" }}>KEY LINK</th>
              {sheetKey === "FILE_REGISTER" && editable && (
                <th style={{ padding: "8px", borderBottom: "1px solid #94a3b8" }}>ACTIONS</th>
              )}
              {sheetKey === "REQUISITION" && (
                <>
                  <th style={{ padding: "8px", borderBottom: "1px solid #94a3b8", whiteSpace: "nowrap" }}>
                    PDF VOUCHER & SIGNED COPY (OPS / ADMIN)
                  </th>
                  <th style={{ padding: "8px", borderBottom: "1px solid #94a3b8", whiteSpace: "nowrap" }}>
                    FINANCE APPROVAL STATUS
                  </th>
                </>
              )}
              {schema.tableColumns.map((col) => (
                <th key={col.key} style={{ padding: "8px", borderBottom: "1px solid #94a3b8", whiteSpace: "nowrap" }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    schema.tableColumns.length +
                    (sheetKey === "REQUISITION" ? 3 : 1) +
                    (sheetKey === "FILE_REGISTER" && editable ? 1 : 0)
                  }
                  style={{ padding: "16px", textAlign: "center" }}
                >
                  No records match this view in {schema.title}.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const status = String(row.approvalStatus || "PENDING").toUpperCase();
                const paymentStatus = String(row.paymentStatus || "UNPAID").toUpperCase();
                return (
                  <tr key={row.rowId || idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={() => handleInspectRelational(row)}
                        style={{
                          padding: "3px 8px",
                          fontSize: "0.75rem",
                          background: "#e0f2fe",
                          color: "#0369a1",
                          border: "1px solid #7dd3fc",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontWeight: 700,
                        }}
                      >
                        View File
                      </button>
                    </td>

                    {sheetKey === "FILE_REGISTER" && editable && (
                      <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          onClick={() => handleEditFileRegister(row)}
                          style={{
                            padding: "4px 8px",
                            border: "1px solid #cbd5e1",
                            borderRadius: "4px",
                            background: "#fff",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    )}

                    {sheetKey === "REQUISITION" && (
                      <>
                        {/* Column 1: Download PDF Voucher + Operations/Manager/Admin Signed Copy Upload */}
                        <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => setVoucherRow(row)}
                              style={{
                                padding: "4px 8px",
                                fontSize: "0.74rem",
                                background: "#0f4c6c",
                                color: "#fff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontWeight: 700,
                              }}
                            >
                              Download PDF
                            </button>

                            {row.signedCopyId ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setDocPreviewModal({
                                    title: `Signed Requisition Copy — ${row.requisitionNumber}`,
                                    meta: `Saved by ${row.signedUploadedBy} on ${row.signedUploadedAt}`,
                                    driveFileId: row.signedCopyId,
                                  })
                                }
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "0.74rem",
                                  background: "#dcfce7",
                                  color: "#15803d",
                                  border: "1px solid #86efac",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                View Signed ✓
                              </button>
                            ) : canUploadSigned ? (
                              <label
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "0.74rem",
                                  background: "#fef3c7",
                                  color: "#b45309",
                                  border: "1px solid #fcd34d",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                + Save Signed Copy
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  style={{ display: "none" }}
                                  onChange={(e) =>
                                    handleUploadSignedPhoto(row.requisitionNumber, e.target.files?.[0])
                                  }
                                />
                              </label>
                            ) : (
                              <span style={{ fontSize: "0.74rem", color: "#64748b" }}>
                                Awaiting Ops Signed Copy
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Column 2: Finance Exclusive Approve / Disapprove & Decision File */}
                        <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span
                              style={{
                                padding: "3px 8px",
                                borderRadius: "999px",
                                fontSize: "0.72rem",
                                fontWeight: 800,
                                background:
                                  status === "APPROVED"
                                    ? "#dcfce7"
                                    : status === "DISAPPROVED"
                                    ? "#fee2e2"
                                    : "#f1f5f9",
                                color:
                                  status === "APPROVED"
                                    ? "#15803d"
                                    : status === "DISAPPROVED"
                                    ? "#b91c1c"
                                    : "#475569",
                              }}
                            >
                              {status}
                            </span>

                            {row.financeDocId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDocPreviewModal({
                                    title: `Finance ${status} Document — ${row.requisitionNumber}`,
                                    meta: `${status} by ${row.approvalBy} on ${row.approvalAt}${
                                      row.approvalNote ? ` | Note: ${row.approvalNote}` : ""
                                    }`,
                                    driveFileId: row.financeDocId,
                                  })
                                }
                                style={{
                                  padding: "3px 7px",
                                  fontSize: "0.72rem",
                                  background: "#e0f2fe",
                                  color: "#0369a1",
                                  border: "1px solid #7dd3fc",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                View Attachment
                              </button>
                            )}

                            {canFinanceApprove && status === "APPROVED" && paymentStatus !== "PAID" && (
                              <button
                                type="button"
                                onClick={() => handleMarkRequisitionPaid(row)}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "0.74rem",
                                  background: "#15803d",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                Mark paid
                              </button>
                            )}

                            {paymentStatus === "PAID" && (
                              <span
                                title={row.paidAt ? `Paid at ${row.paidAt}` : ""}
                                style={{ fontSize: "0.72rem", color: "#15803d", fontWeight: 800 }}
                              >
                                PAID
                              </span>
                            )}

                            {canFinanceApprove && paymentStatus !== "PAID" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFinanceActionRow(row);
                                  setFinanceDecision(
                                    status === "DISAPPROVED" ? "DISAPPROVED" : "APPROVED"
                                  );
                                  setFinanceNote(row.approvalNote || "");
                                  setFinanceFile(null);
                                }}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "0.74rem",
                                  background: "#1e293b",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                Approve / Disapprove
                              </button>
                            )}
                          </div>
                        </td>
                      </>
                    )}

                    {schema.tableColumns.map((col) => (
                      <td key={col.key} style={{ padding: "8px", whiteSpace: "nowrap" }}>
                        {row[col.key] || "—"}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Printable / Downloadable PDF Requisition Voucher Modal */}
      {voucherRow && (
        <RequisitionVoucherModal
          requisition={voucherRow}
          currentUser={currentUser}
          onClose={() => setVoucherRow(null)}
        />
      )}

      {/* Finance Exclusive Approve / Disapprove & Attachment Modal */}
      {financeActionRow && canFinanceApprove && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onSubmit={handleSubmitFinanceDecision}
            style={{
              background: "#fff",
              borderRadius: "8px",
              maxWidth: "480px",
              width: "100%",
              padding: "20px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            }}
          >
            <h3 style={{ marginTop: 0, color: "#0f172a" }}>
              Finance Review — {financeActionRow.requisitionNumber}
            </h3>
            <p style={{ fontSize: "0.84rem", color: "#475569", marginTop: 0 }}>
              File: <strong>{financeActionRow.fileNo}</strong> | Description:{" "}
              <strong>{financeActionRow.description}</strong>
            </p>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, marginBottom: "4px" }}>
                Decision
              </label>
              <select
                value={financeDecision}
                onChange={(e) => setFinanceDecision(e.target.value)}
                style={{ width: "100%", padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
              >
                <option value="APPROVED">APPROVED (Signed & Authorised)</option>
                <option value="DISAPPROVED">DISAPPROVED (Rejected)</option>
              </select>
            </div>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, marginBottom: "4px" }}>
                Finance Remarks / Reason
              </label>
              <input
                type="text"
                placeholder="Optional approval note or rejection reason..."
                value={financeNote}
                onChange={(e) => setFinanceNote(e.target.value)}
                style={{ width: "100%", padding: "8px", borderRadius: "5px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, marginBottom: "4px" }}>
                Attach Signed Approved / Disapproved Document (PDF or Image)
              </label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setFinanceFile(e.target.files?.[0] || null)}
                style={{ fontSize: "0.82rem" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setFinanceActionRow(null)}
                style={{ padding: "8px 14px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#fff" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "8px 16px",
                  borderRadius: "5px",
                  border: "none",
                  background: financeDecision === "APPROVED" ? "#15803d" : "#b91c1c",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Save {financeDecision}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Document / Signed Copy Preview Modal */}
      {docPreviewModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "8px",
              maxWidth: "760px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "18px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <div>
                <strong>{docPreviewModal.title}</strong>
                <div style={{ fontSize: "0.8rem", color: "#475569" }}>{docPreviewModal.meta}</div>
              </div>
              <button
                type="button"
                onClick={() => setDocPreviewModal(null)}
                style={{ padding: "6px 12px", borderRadius: "5px", border: "1px solid #cbd5e1", cursor: "pointer" }}
              >
                Close
              </button>
            </div>

            {docPreviewModal.driveFileId ? (
              <iframe
                src={`https://drive.google.com/file/d/${encodeURIComponent(docPreviewModal.driveFileId)}/preview`}
                title="Document Preview"
                style={{ width: "100%", height: "70vh", border: "1px solid #cbd5e1" }}
              />
            ) : (
              <p role="alert">This attachment has no Google Drive file ID.</p>
            )}
          </div>
        </div>
      )}

      {linkedFileData && (
        <div
          style={{
            marginTop: "16px",
            padding: "14px",
            background: "#f0f9ff",
            border: "1px solid #7dd3fc",
            borderRadius: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h4 style={{ margin: 0 }}>
              Relational File Lookup — Key: <strong>{linkedFileData.fileKey}</strong>
            </h4>
            <button type="button" onClick={() => setLinkedFileData(null)}>
              Close
            </button>
          </div>
          <p style={{ margin: "8px 0 0", fontSize: "0.86rem" }}>
            File Register: <strong>{linkedFileData.register.length}</strong> | Requisitions:{" "}
            <strong>{linkedFileData.requisitions.length}</strong> | Costing:{" "}
            <strong>{linkedFileData.costing.length}</strong>
          </p>
        </div>
      )}
    </div>
  );
}

export default SheetRegisterPanel;