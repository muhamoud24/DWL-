import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getRequiredDocsForScope } from "../../config/permissionsAndSchema";
import {
  fetchSheetRows,
  getDocumentTrackingSettings,
  listDocumentationScopes,
  recordDocumentMovement,
  saveDocumentTrackingSettings,
  syncMissingDocumentLogs,
  uploadShipmentDocument,
} from "../../services/appApi";

const DEFAULT_TRACKING_DATE = new Date().toISOString().slice(0, 10);

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "The request could not be completed.";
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

function daysSince(dateValue) {
  if (!dateValue) return null;
  const date = new Date(`${dateValue}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.max(0, Math.floor((todayUtc - date.getTime()) / 86400000));
}

function getRequiredMissingEntries(registerRows, documents) {
  const indexed = new Set(documents.map((document) =>
    `${String(document.fileNo || "").trim().toUpperCase()}|${String(document.docType || "").trim().toLowerCase()}`,
  ));
  return registerRows.flatMap((register) => {
    const fileNo = String(register.fileNumber || "").trim();
    if (!fileNo) return [];
    return getRequiredDocsForScope(register.scope)
      .filter((docType) =>
        !indexed.has(`${fileNo.toUpperCase()}|${docType.trim().toLowerCase()}`),
      )
      .map((docType) => ({ fileNo, docType }));
  });
}

function xmlEscape(value) {
  return Array.from(String(value ?? ""))
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    })
    .join("")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function downloadMissingDocuments(rows) {
  const headers = ["FILE NO", "CLIENT", "MISSING DOCUMENT", "LOGGED DATE", "DAYS MISSING", "ALERT"];
  const data = [
    headers,
    ...rows.map((row) => [
      row.fileNumber,
      row.client,
      row.docType,
      row.loggedAt || "",
      row.daysMissing === null ? "" : row.daysMissing,
      row.alert ? "OVERDUE" : "OPEN",
    ]),
  ];
  const xmlRows = data.map((row) =>
    `<ss:Row>${row.map((cell) =>
      `<ss:Cell><ss:Data ss:Type="String">${xmlEscape(cell)}</ss:Data></ss:Cell>`,
    ).join("")}</ss:Row>`,
  ).join("");
  const workbook = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<ss:Workbook xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <ss:Worksheet ss:Name="Missing Documents">
    <ss:Table>${xmlRows}</ss:Table>
  </ss:Worksheet>
</ss:Workbook>`;
  const blob = new Blob(["\uFEFF", workbook], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `missing-documents-${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function OperationsDocumentTracker({ currentUser }) {
  const mounted = useRef(false);
  const [registerRows, setRegisterRows] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [movements, setMovements] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [settings, setSettings] = useState({ missingAlertDays: 7 });
  const [documentForm, setDocumentForm] = useState({
    scope: "",
    fileNo: "",
    client: "",
    docType: "",
    dateReceived: DEFAULT_TRACKING_DATE,
  });
  const [attachment, setAttachment] = useState(null);
  const [movementForm, setMovementForm] = useState({
    docId: "",
    movement: "ISSUED",
    movementDate: DEFAULT_TRACKING_DATE,
    notes: "",
  });
  const [alertDaysInput, setAlertDaysInput] = useState("7");
  const [loading, setLoading] = useState(true);
  const [savingDocument, setSavingDocument] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [register, documentRows, movementRows, availableScopes, trackingSettings] =
        await Promise.all([
          fetchSheetRows("FILE_REGISTER"),
          fetchSheetRows("SHIPMENT_DOCS"),
          fetchSheetRows("DOCUMENT_MOVEMENTS"),
          listDocumentationScopes(),
          getDocumentTrackingSettings(),
        ]);
      if (!mounted.current) return;
      setError("");
      let updatedMovements = movementRows;
      try {
        updatedMovements = await syncMissingDocumentLogs(
          getRequiredMissingEntries(register, documentRows),
        );
      } catch (syncError) {
        if (mounted.current) {
          setError(`Missing-document log could not be updated: ${getErrorMessage(syncError)}`);
        }
      }
      if (!mounted.current) return;
      setRegisterRows(register);
      setDocuments(documentRows);
      setMovements(updatedMovements);
      setScopes(availableScopes);
      setSettings(trackingSettings);
      setAlertDaysInput(String(trackingSettings.missingAlertDays));
      setDocumentForm((previous) => ({
        ...previous,
        scope: previous.scope || availableScopes[0]?.name || "",
      }));
      setMovementForm((previous) => ({
        ...previous,
        docId: previous.docId || documentRows[0]?.docId || "",
      }));
    } catch (loadError) {
      if (mounted.current) setError(getErrorMessage(loadError));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    Promise.resolve().then(() => {
      if (active) return loadData();
    });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, [loadData]);

  const latestMovementByDoc = useMemo(() => {
    const latest = new Map();
    [...movements]
      .sort((left, right) => String(left.recordedAt || "").localeCompare(String(right.recordedAt || "")))
      .forEach((movement) => latest.set(movement.docId, movement));
    return latest;
  }, [movements]);

  const trackedDocuments = useMemo(
    () => documents.map((document) => {
      const lastMovement = latestMovementByDoc.get(document.docId);
      return {
        ...document,
        status: lastMovement?.movement === "ISSUED" ? "OUT" : "AVAILABLE",
        lastMovement,
      };
    }),
    [documents, latestMovementByDoc],
  );

  const missingDocuments = useMemo(() => {
    const received = new Set(
      trackedDocuments
        .map((document) =>
          `${String(document.fileNo || "").trim().toUpperCase()}|${String(document.docType || "").trim().toLowerCase()}`,
        ),
    );
    return registerRows.flatMap((register) => {
      const fileNo = String(register.fileNumber || "").trim();
      return getRequiredDocsForScope(register.scope)
        .filter((docType) =>
          !received.has(`${fileNo.toUpperCase()}|${docType.trim().toLowerCase()}`),
        )
        .map((docType) => {
          const age = daysSince(register.date);
          const missingKey =
            `MISSING|${fileNo.toUpperCase()}|${docType.trim().toLowerCase()}`;
          const loggedEvent = latestMovementByDoc.get(missingKey);
          const loggedAt = loggedEvent?.movement === "MISSING"
            ? String(loggedEvent.recordedAt || "").slice(0, 10)
            : register.date || "";
          const daysMissing = loggedAt ? daysSince(loggedAt) : age;
          return {
            fileNumber: fileNo,
            client: register.client || "",
            docType,
            loggedAt,
            daysMissing,
            alert: daysMissing !== null && daysMissing >= settings.missingAlertDays,
          };
        });
    });
  }, [latestMovementByDoc, registerRows, settings.missingAlertDays, trackedDocuments]);

  const overdueCount = missingDocuments.filter((document) => document.alert).length;
  const canManage = currentUser?.role === "Admin" ||
    (currentUser?.selectedDepartment || currentUser?.department) === "Operations";

  function updateDocumentForm(key, value) {
    setDocumentForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleFileNoChange(fileNo) {
    const register = registerRows.find(
      (row) => String(row.fileNumber || "").trim().toUpperCase() === fileNo.trim().toUpperCase(),
    );
    setDocumentForm((previous) => ({
      ...previous,
      fileNo,
      client: register?.client || previous.client,
      scope: register?.scope?.split(/[,;|]/)[0]?.trim() || previous.scope,
    }));
  }

  async function handleUploadDocument(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setMessage("");
    if (!attachment) {
      setError("Choose a PDF or image to attach.");
      return;
    }
    if (attachment.size > 10 * 1024 * 1024) {
      setError("Documents must be 10 MB or smaller.");
      return;
    }
    setSavingDocument(true);
    try {
      await uploadShipmentDocument({
        scope: documentForm.scope,
        fileNo: documentForm.fileNo.trim(),
        customerName: documentForm.client.trim(),
        docType: documentForm.docType.trim(),
        dateReceived: documentForm.dateReceived,
        fileName: attachment.name,
        mimeType: attachment.type,
        base64Data: await readFileAsDataUrl(attachment),
      });
      setMessage(`Attached "${documentForm.docType}" to the File No ${documentForm.fileNo}.`);
      setDocumentForm((previous) => ({
        ...previous,
        docType: "",
        dateReceived: new Date().toISOString().slice(0, 10),
      }));
      setAttachment(null);
      form.reset();
      await loadData();
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setSavingDocument(false);
    }
  }

  async function handleRecordMovement(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSavingMovement(true);
    try {
      const updated = await recordDocumentMovement(movementForm);
      setMovements(updated);
      setMessage(`Document marked ${movementForm.movement.toLowerCase()}.`);
      setMovementForm((previous) => ({
        ...previous,
        notes: "",
        movementDate: new Date().toISOString().slice(0, 10),
      }));
    } catch (movementError) {
      setError(getErrorMessage(movementError));
    } finally {
      setSavingMovement(false);
    }
  }

  async function handleSaveSettings(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSavingSettings(true);
    try {
      const saved = await saveDocumentTrackingSettings({
        missingAlertDays: Number(alertDaysInput),
      });
      setSettings(saved);
      setMessage(`Missing-document alerts are now shown after ${saved.missingAlertDays} days.`);
    } catch (settingsError) {
      setError(getErrorMessage(settingsError));
    } finally {
      setSavingSettings(false);
    }
  }

  if (loading) return <p className="app-loading">Loading Operations document tracker...</p>;

  return (
    <div className="operations-document-tracker">
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>Operations Document Tracking</h3>
      <p className="setup-help">
        Record document receipt, attach it to the shipment Drive folder, and keep a complete issue/return history.
        Missing-document checks use the required list for each File Register scope.
      </p>
      {error && <p className="login-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}

      {canManage && (
        <form className="admin-form-card" onSubmit={handleSaveSettings}>
          <h4>Missing-document alert age</h4>
          <div className="documentation-folder-fields">
            <div className="field-group">
              <label className="field-label" htmlFor="missing-alert-days">Alert after (days)</label>
              <input
                id="missing-alert-days"
                className="field-input"
                type="number"
                min="1"
                max="365"
                value={alertDaysInput}
                onChange={(event) => setAlertDaysInput(event.target.value)}
                required
              />
            </div>
            <button className="secondary-button" type="submit" disabled={savingSettings}>
              {savingSettings ? "Saving..." : "Save alert setting"}
            </button>
          </div>
        </form>
      )}

      {overdueCount > 0 && (
        <p className="scope-alert" role="status">
          {overdueCount} required document{overdueCount === 1 ? "" : "s"} missing for at least{" "}
          {settings.missingAlertDays} days.
        </p>
      )}

      {canManage && (
        <form className="admin-form-card" onSubmit={handleUploadDocument}>
          <h4>Receive and attach a document</h4>
          {scopes.length === 0 && (
            <p className="scope-alert">Create a scope folder in Documentation before attaching documents.</p>
          )}
          <div className="documentation-folder-fields">
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-scope">Scope</label>
              <select
                id="tracker-scope"
                className="field-input"
                value={documentForm.scope}
                onChange={(event) => updateDocumentForm("scope", event.target.value)}
                required
              >
                <option value="">Choose a scope</option>
                {scopes.map((scope) => <option key={scope.id} value={scope.name}>{scope.name}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-file-no">File No</label>
              <input
                id="tracker-file-no"
                className="field-input"
                list="tracker-file-numbers"
                value={documentForm.fileNo}
                onChange={(event) => handleFileNoChange(event.target.value)}
                required
              />
              <datalist id="tracker-file-numbers">
                {registerRows.map((row) => <option key={row.fileNumber} value={row.fileNumber} />)}
              </datalist>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-client">Client name</label>
              <input
                id="tracker-client"
                className="field-input"
                value={documentForm.client}
                onChange={(event) => updateDocumentForm("client", event.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-document-name">Document name</label>
              <input
                id="tracker-document-name"
                className="field-input"
                value={documentForm.docType}
                onChange={(event) => updateDocumentForm("docType", event.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-date-received">Date received</label>
              <input
                id="tracker-date-received"
                className="field-input"
                type="date"
                value={documentForm.dateReceived}
                onChange={(event) => updateDocumentForm("dateReceived", event.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="tracker-attachment">Attachment (PDF or image)</label>
              <input
                id="tracker-attachment"
                type="file"
                accept="application/pdf,image/*"
                onChange={(event) => setAttachment(event.target.files?.[0] || null)}
                required
              />
            </div>
            <button className="btn-primary" type="submit" disabled={savingDocument || scopes.length === 0}>
              {savingDocument ? "Attaching..." : "Save received document"}
            </button>
          </div>
        </form>
      )}

      <section className="admin-form-card">
        <h4>Available / issued documents</h4>
        <div className="responsive-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>FILE NO</th><th>CLIENT</th><th>DOCUMENT</th><th>DATE RECEIVED</th>
                <th>STATUS</th><th>ATTACHMENT</th>
              </tr>
            </thead>
            <tbody>
              {trackedDocuments.length === 0 ? (
                <tr><td colSpan={6}>No documents have been added to the tracker yet.</td></tr>
              ) : trackedDocuments.map((document) => (
                <tr key={document.docId}>
                  <td>{document.fileNo || "—"}</td>
                  <td>{document.customerName || "—"}</td>
                  <td>{document.docType || document.fileName || "—"}</td>
                  <td>{document.dateReceived || "—"}</td>
                  <td>{document.status}</td>
                  <td>
                    {document.driveFileId ? (
                      <a
                        href={`https://drive.google.com/file/d/${encodeURIComponent(document.driveFileId)}/view`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open file
                      </a>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canManage && (
        <form className="admin-form-card" onSubmit={handleRecordMovement}>
          <h4>Log document issue / return</h4>
          <div className="documentation-folder-fields">
            <div className="field-group">
              <label className="field-label" htmlFor="movement-document">Document</label>
              <select
                id="movement-document"
                className="field-input"
                value={movementForm.docId}
                onChange={(event) => setMovementForm((previous) => ({ ...previous, docId: event.target.value }))}
                required
              >
                <option value="">Choose a document</option>
                {trackedDocuments.map((document) => (
                  <option key={document.docId} value={document.docId}>
                    {document.fileNo} — {document.customerName} — {document.docType}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="movement-type">Movement</label>
              <select
                id="movement-type"
                className="field-input"
                value={movementForm.movement}
                onChange={(event) => setMovementForm((previous) => ({ ...previous, movement: event.target.value }))}
              >
                <option value="ISSUED">Issued from file</option>
                <option value="RETURNED">Returned to file</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="movement-date">Movement date</label>
              <input
                id="movement-date"
                className="field-input"
                type="date"
                value={movementForm.movementDate}
                onChange={(event) => setMovementForm((previous) => ({ ...previous, movementDate: event.target.value }))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="movement-notes">Notes</label>
              <input
                id="movement-notes"
                className="field-input"
                value={movementForm.notes}
                onChange={(event) => setMovementForm((previous) => ({ ...previous, notes: event.target.value }))}
                maxLength={500}
              />
            </div>
            <button
              className="secondary-button"
              type="submit"
              disabled={savingMovement || trackedDocuments.length === 0}
            >
              {savingMovement ? "Saving..." : "Record movement"}
            </button>
          </div>
        </form>
      )}

      <section className="admin-form-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <h4 style={{ marginBottom: "4px" }}>Missing required documents</h4>
            <p className="setup-help" style={{ marginTop: 0 }}>
              Logged date is when the tracker first detected the missing item; overdue status uses the alert age above.
            </p>
          </div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => downloadMissingDocuments(missingDocuments)}
            disabled={missingDocuments.length === 0}
          >
            Download missing-documents XLS
          </button>
        </div>
        <div className="responsive-table">
          <table className="data-table">
            <thead>
              <tr><th>FILE NO</th><th>CLIENT</th><th>MISSING DOCUMENT</th><th>LOGGED DATE</th><th>DAYS MISSING</th><th>ALERT</th></tr>
            </thead>
            <tbody>
              {missingDocuments.length === 0 ? (
                <tr><td colSpan={6}>No required documents are missing.</td></tr>
              ) : missingDocuments.map((document, index) => (
                <tr key={`${document.fileNumber}-${document.docType}-${index}`}>
                  <td>{document.fileNumber}</td>
                  <td>{document.client || "—"}</td>
                  <td>{document.docType}</td>
                  <td>{document.loggedAt || "—"}</td>
                  <td>{document.daysMissing === null ? "—" : document.daysMissing}</td>
                  <td>{document.alert ? "OVERDUE" : "OPEN"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-form-card">
        <h4>Full movement history</h4>
        <div className="responsive-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>MOVEMENT DATE</th><th>FILE NO</th><th>CLIENT</th><th>DOCUMENT</th>
                <th>MOVEMENT</th><th>NOTES</th><th>RECORDED BY</th><th>LOGGED AT</th>
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr><td colSpan={8}>No issue or return movements have been recorded.</td></tr>
              ) : [...movements].sort((left, right) =>
                String(right.recordedAt || "").localeCompare(String(left.recordedAt || "")),
              ).map((movement) => (
                <tr key={movement.movementId}>
                  <td>{movement.movementDate || "—"}</td>
                  <td>{movement.fileNo || "—"}</td>
                  <td>{movement.customerName || "—"}</td>
                  <td>{movement.docType || "—"}</td>
                  <td>{movement.movement || "—"}</td>
                  <td>{movement.notes || "—"}</td>
                  <td>{movement.recordedBy || "—"}</td>
                  <td>{movement.recordedAt || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default OperationsDocumentTracker;
