const STORAGE_KEY = "dwl_local_test_data_v1";
const TABLE_KEYS = [
  "FILE_REGISTER",
  "REQUISITION",
  "COSTING",
  "CRM_CLIENTS",
  "SHIPMENT_DOCS",
  "DOCUMENT_MOVEMENTS",
];
const CURRENCIES = ["USD", "RWF", "AED", "EUR", "TSH", "QAR"];
const CATEGORY_STORAGE_KEY = "dwl_local_test_requisition_categories_v1";
const SCOPE_STORAGE_KEY = "dwl_local_test_document_scopes_v1";
const TRACKING_SETTINGS_KEY = "dwl_local_test_tracking_settings_v1";
const DEFAULT_CATEGORIES = [
  "INSURANCE",
  "TRANSPORT",
  "CUSTOMS / BORDER",
  "PORT CHARGES",
  "HANDLING",
  "OFFICE / ADMIN",
  "OTHER",
];

function emptyTestData() {
  return Object.fromEntries(TABLE_KEYS.map((key) => [key, []]));
}

function readTestData() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return emptyTestData();

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Local test data is invalid. Clear it before continuing.");
  }

  if (
    !data ||
    typeof data !== "object" ||
    TABLE_KEYS.some((key) => key !== "DOCUMENT_MOVEMENTS" && !Array.isArray(data[key]))
  ) {
    throw new Error("Local test data has an unexpected format. Clear it before continuing.");
  }
  if (!Array.isArray(data.DOCUMENT_MOVEMENTS)) data.DOCUMENT_MOVEMENTS = [];
  return data;
}

function writeTestData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event("dwl-local-test-data-updated"));
  } catch (error) {
    throw new Error(
      error instanceof DOMException && error.name === "QuotaExceededError"
        ? "Browser storage is full; remove some test records and try again."
        : "Local test data could not be saved in this browser.",
    );
  }
}

function withRowId(tableKey, record) {
  return {
    ...record,
    rowId: `${tableKey}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
  };
}

function sameKey(left, right) {
  return String(left || "").trim().toUpperCase() ===
    String(right || "").trim().toUpperCase();
}

function hasControlCharacters(value) {
  return Array.from(String(value || "")).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function findRegister(data, fileNo) {
  return data.FILE_REGISTER.find((row) => sameKey(row.fileNumber, fileNo));
}

function linkRegisterFields(tableKey, record, register) {
  if (!register) return record;
  if (tableKey === "REQUISITION") {
    return {
      ...record,
      fileNo: register.fileNumber,
      client: register.client || record.client,
      awb: register.bookingAwb || record.awb,
      container: register.container || record.container,
    };
  }
  if (tableKey === "COSTING") {
    return {
      ...record,
      fileReference: register.fileNumber,
      customer: register.client || record.customer,
      blNoRef: register.bookingAwb || record.blNoRef,
      containerNos: register.container || record.containerNos,
    };
  }
  return record;
}

function toCanonicalRecord(tableKey, formData) {
  const record = { ...formData };
  delete record.requestedBy;

  if (tableKey === "FILE_REGISTER") {
    for (const currency of CURRENCIES) {
      record[currency] = formData.cargoCurrency === currency
        ? formData.cargoValue || ""
        : "";
    }
    delete record.cargoCurrency;
    delete record.cargoValue;
  } else if (tableKey === "REQUISITION") {
    record.amountUsd = formData.reqCurrency === "USD" ? formData.reqAmount || "" : "";
    record.amountRwf = formData.reqCurrency === "RWF" ? formData.reqAmount || "" : "";
    record.approvalStatus = "PENDING";
    record.paymentStatus = "UNPAID";
    delete record.reqCurrency;
    delete record.reqAmount;
  } else if (tableKey === "COSTING") {
    const currencyFields = [
      ["actualCost", "actualCostCurrency", "actualCostAmount"],
      ["refund", "refundCurrency", "refundAmount"],
      ["income", "incomeCurrency", "incomeAmount"],
      ["incomeVat", "incomeVatCurrency", "incomeVatAmount"],
    ];
    for (const [prefix, currencyKey, amountKey] of currencyFields) {
      for (const currency of ["USD", "RWF"]) {
        record[`${prefix}${currency === "USD" ? "Usd" : "Rwf"}`] =
          formData[currencyKey] === currency ? formData[amountKey] || "" : "";
      }
      delete record[currencyKey];
      delete record[amountKey];
    }
  }
  return record;
}

export function getLocalTestData() {
  return readTestData();
}

export function saveLocalTestData(data) {
  writeTestData(data);
}

export function insertLocalTestRow(tableKey, formData) {
  if (!TABLE_KEYS.includes(tableKey) || tableKey === "SHIPMENT_DOCS") {
    throw new Error("This record type cannot be added in local test mode.");
  }
  const data = readTestData();
  const record = withRowId(tableKey, toCanonicalRecord(tableKey, formData));

  if (
    tableKey === "FILE_REGISTER" &&
    data.FILE_REGISTER.some((row) => sameKey(row.fileNumber, record.fileNumber))
  ) {
    throw new Error(`File No ${record.fileNumber} already exists in local test data.`);
  }
  if (tableKey === "REQUISITION") {
    if (!findRegister(data, record.fileNo)) {
      throw new Error("Choose a File No that exists in the File Register.");
    }
    if (data.REQUISITION.some((row) => sameKey(row.requisitionNumber, record.requisitionNumber))) {
      throw new Error(`Requisition Ref ${record.requisitionNumber} already exists in local test data.`);
    }
  }

  const linked = ["REQUISITION", "COSTING"].includes(tableKey)
    ? linkRegisterFields(
        tableKey,
        record,
        findRegister(data, tableKey === "REQUISITION" ? record.fileNo : record.fileReference),
      )
    : record;
  data[tableKey].push(linked);
  writeTestData(data);
  return linked;
}

export function updateLocalTestRows(tableKey, keyField, keyValue, updates) {
  if (!TABLE_KEYS.includes(tableKey) || tableKey === "SHIPMENT_DOCS") {
    throw new Error("This record type cannot be updated in local test mode.");
  }
  const data = readTestData();
  const targetIndex = data[tableKey].findIndex((row) => sameKey(row[keyField], keyValue));
  if (targetIndex < 0) {
    throw new Error(`No matching ${tableKey} row was found for ${keyValue}.`);
  }

  const normalizedUpdates = { ...updates };
  delete normalizedUpdates.requestedBy;
  if (tableKey === "FILE_REGISTER") {
    if (
      normalizedUpdates.fileNumber &&
      !sameKey(normalizedUpdates.fileNumber, keyValue)
    ) {
      throw new Error("File No cannot be changed after creation.");
    }
    if (normalizedUpdates.cargoCurrency) {
      for (const currency of CURRENCIES) {
        normalizedUpdates[currency] =
          normalizedUpdates.cargoCurrency === currency
            ? normalizedUpdates.cargoValue || ""
            : "";
      }
      delete normalizedUpdates.cargoCurrency;
      delete normalizedUpdates.cargoValue;
    }
  }
  data[tableKey][targetIndex] = {
    ...data[tableKey][targetIndex],
    ...normalizedUpdates,
  };

  if (tableKey === "FILE_REGISTER") {
    const register = data.FILE_REGISTER[targetIndex];
    data.REQUISITION = data.REQUISITION.map((row) =>
      sameKey(row.fileNo, keyValue)
        ? {
            ...row,
            fileNo: register.fileNumber,
            client: register.client || "",
            awb: register.bookingAwb || "",
            container: register.container || "",
          }
        : row,
    );
    data.COSTING = data.COSTING.map((row) =>
      sameKey(row.fileReference, keyValue)
        ? { ...row, fileReference: register.fileNumber, customer: register.client || "", blNoRef: register.bookingAwb || "", containerNos: register.container || "" }
        : row,
    );
  }

  writeTestData(data);
  return data[tableKey];
}

export function updateLocalFinanceDecision(requisitionNumber, decision) {
  if (decision.fileDataUrl) {
    throw new Error("Attachments require Google Drive and are unavailable in local test mode.");
  }
  if (!["APPROVED", "DISAPPROVED"].includes(decision.decision)) {
    throw new Error("Choose APPROVED or DISAPPROVED.");
  }
  const data = readTestData();
  const row = data.REQUISITION.find((item) =>
    sameKey(item.requisitionNumber, requisitionNumber),
  );
  if (!row) throw new Error(`Requisition ${requisitionNumber} was not found.`);
  if (row.paymentStatus === "PAID" && decision.decision !== "APPROVED") {
    throw new Error("A paid requisition cannot be disapproved.");
  }
  const costIndex = data.COSTING.findIndex((item) =>
    sameKey(item.requisitionNumber, requisitionNumber),
  );
  if (decision.decision === "DISAPPROVED") {
    if (costIndex >= 0) data.COSTING.splice(costIndex, 1);
  } else {
    const register = findRegister(data, row.fileNo);
    const paid = row.paymentStatus === "PAID";
    const cost = {
      customer: row.client || register?.client || "",
      date: row.date || new Date().toISOString().slice(0, 10),
      generalService: row.category || "",
      fileReference: row.fileNo || "",
      blNoRef: row.awb || register?.bookingAwb || "",
      containerNos: row.container || register?.container || "",
      costService: row.description || row.category || "",
      plannedCostUsd: paid ? "" : row.amountUsd || "",
      plannedCostRwf: paid ? "" : row.amountRwf || "",
      actualCostUsd: paid ? row.amountUsd || "" : "",
      actualCostRwf: paid ? row.amountRwf || "" : "",
      requisitionNumber: row.requisitionNumber,
      costStatus: paid ? "ACTUAL" : "PLANNED",
    };
    if (costIndex >= 0) Object.assign(data.COSTING[costIndex], cost);
    else data.COSTING.push(withRowId("COSTING", cost));
  }
  Object.assign(row, {
    approvalStatus: decision.decision,
    approvalNote: decision.note || "",
    approvalBy: decision.decidedBy || "Local Test User",
    approvalAt: new Date().toISOString(),
  });
  writeTestData(data);
  return data.REQUISITION;
}

export function markLocalRequisitionPaid(requisitionNumber, paidBy = "Local Test User") {
  const data = readTestData();
  const row = data.REQUISITION.find((item) => sameKey(item.requisitionNumber, requisitionNumber));
  if (!row) throw new Error(`Requisition ${requisitionNumber} was not found.`);
  if (row.approvalStatus !== "APPROVED") {
    throw new Error("Only an approved requisition can be marked as paid.");
  }
  row.paymentStatus = "PAID";
  row.paidAt = new Date().toISOString();
  row.paidBy = paidBy;
  const register = findRegister(data, row.fileNo);
  const cost = {
    customer: row.client || register?.client || "",
    date: row.date || new Date().toISOString().slice(0, 10),
    generalService: row.category || "",
    fileReference: row.fileNo || "",
    blNoRef: row.awb || register?.bookingAwb || "",
    containerNos: row.container || register?.container || "",
    costService: row.description || row.category || "",
    plannedCostUsd: "",
    plannedCostRwf: "",
    actualCostUsd: row.amountUsd || "",
    actualCostRwf: row.amountRwf || "",
    requisitionNumber: row.requisitionNumber,
    costStatus: "ACTUAL",
  };
  const costIndex = data.COSTING.findIndex((item) =>
    sameKey(item.requisitionNumber, requisitionNumber),
  );
  if (costIndex >= 0) Object.assign(data.COSTING[costIndex], cost);
  else data.COSTING.push(withRowId("COSTING", cost));
  writeTestData(data);
  return data.REQUISITION;
}

export function getLocalRequisitionCategories() {
  const raw = window.localStorage.getItem(CATEGORY_STORAGE_KEY);
  if (!raw) return DEFAULT_CATEGORIES;
  try {
    const custom = JSON.parse(raw);
    if (!Array.isArray(custom) || custom.some((value) => typeof value !== "string")) {
      throw new Error();
    }
    return [...DEFAULT_CATEGORIES, ...custom];
  } catch {
    throw new Error("Local test categories are invalid. Clear local test data before continuing.");
  }
}

export function addLocalRequisitionCategory(name) {
  const category = String(name || "").trim().replace(/\s+/g, " ").toUpperCase();
  if (category.length < 2 || category.length > 60) {
    throw new Error("Enter a category name between 2 and 60 characters.");
  }
  const all = getLocalRequisitionCategories();
  const existing = all.find((item) => item.toUpperCase() === category);
  if (existing) return all;
  if (all.length >= 50) throw new Error("The reusable category limit has been reached.");
  const custom = all.slice(DEFAULT_CATEGORIES.length);
  custom.push(category);
  window.localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(custom));
  return [...DEFAULT_CATEGORIES, ...custom];
}

export function clearLocalRequisitionCategories() {
  window.localStorage.removeItem(CATEGORY_STORAGE_KEY);
}

export function clearLocalDocumentSettings() {
  window.localStorage.removeItem(SCOPE_STORAGE_KEY);
  window.localStorage.removeItem(TRACKING_SETTINGS_KEY);
}

export function listLocalDocumentationScopes() {
  const raw = window.localStorage.getItem(SCOPE_STORAGE_KEY);
  let custom = [];
  if (raw) {
    try {
      custom = JSON.parse(raw);
      if (!Array.isArray(custom) || custom.some((name) => typeof name !== "string")) {
        throw new Error();
      }
    } catch {
      throw new Error("Local test scopes are invalid. Clear local test data before continuing.");
    }
  }
  return [...new Set(["Air", "CHB", "IHE", "IHI", "TBL", ...custom])].map((name) => ({
    id: `local-scope:${encodeURIComponent(name)}`,
    name,
    mimeType: "application/vnd.google-apps.folder",
    webViewLink: "",
    modifiedTime: "",
  }));
}

export function createLocalDocumentationScope(name) {
  const scopeName = String(name || "").trim().replace(/\s+/g, " ");
  if (scopeName.length < 2 || scopeName.length > 60 || /[\\/:*?"<>|]/.test(scopeName) || hasControlCharacters(scopeName)) {
    throw new Error("Enter a scope name between 2 and 60 characters without file-path characters.");
  }
  const scopes = listLocalDocumentationScopes();
  const existing = scopes.find((scope) => scope.name.toLowerCase() === scopeName.toLowerCase());
  if (existing) return existing;
  const raw = window.localStorage.getItem(SCOPE_STORAGE_KEY);
  const custom = raw ? JSON.parse(raw) : [];
  custom.push(scopeName);
  window.localStorage.setItem(SCOPE_STORAGE_KEY, JSON.stringify(custom));
  return {
    id: `local-scope:${encodeURIComponent(scopeName)}`,
    name: scopeName,
    mimeType: "application/vnd.google-apps.folder",
    webViewLink: "",
    modifiedTime: "",
  };
}

function localFolderDetails(folderId) {
  if (typeof folderId !== "string" || !folderId.startsWith("local-")) return null;
  const parts = folderId.split(":");
  if (parts.length !== 2) return null;
  const details = parts[1].split("|").map((part) => decodeURIComponent(part));
  if (parts[0] === "local-scope") return { scope: details[0] };
  if (parts[0] === "local-customer" && details.length === 2) {
    return { scope: details[0], customerName: details[1] };
  }
  if (parts[0] === "local-file" && details.length === 3) {
    return { scope: details[0], customerName: details[1], fileNo: details[2] };
  }
  return null;
}

function localFolderId(type, ...parts) {
  return `local-${type}:${parts.map((part) => encodeURIComponent(String(part || ""))).join("|")}`;
}

export function listLocalDriveFolders(parentFolderId) {
  const parent = localFolderDetails(parentFolderId);
  if (!parent) return [];
  const rows = getLocalTestData().SHIPMENT_DOCS.filter((row) =>
    row.scope === parent.scope &&
    (!parent.customerName || row.customerName === parent.customerName),
  );
  const names = parent.customerName
    ? [...new Set(rows.map((row) => row.fileNo))]
    : [...new Set(rows.map((row) => row.customerName))];
  return names.map((name) => ({
    id: parent.customerName
      ? localFolderId("file", parent.scope, parent.customerName, name)
      : localFolderId("customer", parent.scope, name),
    name,
    mimeType: "application/vnd.google-apps.folder",
    webViewLink: "",
    modifiedTime: "",
  }));
}

export function resolveLocalDocumentationFolder(scope, customerName, fileNo) {
  const cleanScope = String(scope || "").trim();
  const cleanClient = String(customerName || "").trim();
  const cleanFileNo = String(fileNo || "").trim();
  if (!cleanScope || !cleanClient || !cleanFileNo) {
    throw new Error("Scope, client, and File No are required.");
  }
  return {
    id: localFolderId("file", cleanScope, cleanClient, cleanFileNo),
    path: `${cleanScope} / ${cleanClient} / ${cleanFileNo}`,
    scope: cleanScope,
    customerName: cleanClient,
    fileNo: cleanFileNo,
  };
}

export function listLocalDriveFiles(parentFolderId) {
  const folder = localFolderDetails(parentFolderId);
  if (!folder?.fileNo) return [];
  return getLocalTestData().SHIPMENT_DOCS
    .filter((row) =>
      row.scope === folder.scope &&
      row.customerName === folder.customerName &&
      row.fileNo === folder.fileNo,
    )
    .map((row) => ({
      id: row.driveFileId,
      name: row.fileName,
      docType: row.docType,
      mimeType: row.mimeType,
      webViewLink: "",
      modifiedTime: row.updatedAt,
    }));
}

export function insertLocalShipmentDocument(document) {
  const data = readTestData();
  const destination = resolveLocalDocumentationFolder(
    document.scope,
    document.customerName,
    document.fileNo,
  );
  const existing = document.existingDriveFileId
    ? data.SHIPMENT_DOCS.find((row) => row.driveFileId === document.existingDriveFileId)
    : null;
  const record = {
    docId: existing?.docId || `LOCAL-DOC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    driveFileId: existing?.driveFileId || `LOCAL-DRIVE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    scope: destination.scope,
    customerName: destination.customerName,
    fileNo: destination.fileNo,
    docType: String(document.docType || "").trim(),
    fileName: `${String(document.docType || "").trim()}_${String(document.fileName || "").trim()}`,
    mimeType: document.mimeType || "",
    dateReceived: document.dateReceived || new Date().toISOString().slice(0, 10),
    folderPath: destination.path,
    uploadedBy: "Local Test User",
    updatedAt: new Date().toISOString(),
  };
  if (existing) {
    data.SHIPMENT_DOCS = data.SHIPMENT_DOCS.map((row) =>
      row.docId === existing.docId ? record : row,
    );
  } else {
    data.SHIPMENT_DOCS.push(record);
  }
  writeTestData(data);
  return listLocalDriveFiles(destination.id);
}

export function insertLocalDocumentMovement(payload) {
  const data = readTestData();
  const document = data.SHIPMENT_DOCS.find((row) => row.docId === payload.docId);
  if (!document) throw new Error("The selected document is not in the document index.");
  const previous = data.DOCUMENT_MOVEMENTS
    .filter((row) => row.docId === payload.docId)
    .sort((left, right) => String(right.recordedAt).localeCompare(String(left.recordedAt)))[0];
  const movement = String(payload.movement || "").toUpperCase();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.movementDate || "")) ||
      Number.isNaN(Date.parse(`${payload.movementDate}T00:00:00Z`))) {
    throw new Error("Enter a valid movement date.");
  }
  if (!["ISSUED", "RETURNED"].includes(movement)) {
    throw new Error("Choose Issued or Returned.");
  }
  if (previous?.movement === movement) {
    throw new Error(`This document is already marked as ${movement.toLowerCase()}.`);
  }
  data.DOCUMENT_MOVEMENTS.push({
    movementId: `LOCAL-MOVE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    docId: document.docId,
    driveFileId: document.driveFileId,
    fileNo: document.fileNo,
    customerName: document.customerName,
    docType: document.docType,
    movement,
    movementDate: payload.movementDate,
    notes: String(payload.notes || "").trim(),
    recordedBy: "Local Test User",
    recordedAt: new Date().toISOString(),
  });
  writeTestData(data);
  return data.DOCUMENT_MOVEMENTS;
}

export function syncLocalMissingDocumentLogs(missingEntries) {
  if (!Array.isArray(missingEntries) || missingEntries.length > 10000) {
    throw new Error("The missing-document list is invalid or too large.");
  }
  const data = readTestData();
  const liveMissing = new Map();
  missingEntries.forEach((entry) => {
    const fileNo = String(entry?.fileNo || "").trim();
    const docType = String(entry?.docType || "").trim();
    const register = data.FILE_REGISTER.find((row) => sameKey(row.fileNumber, fileNo));
    if (!fileNo || !docType || !register) {
      throw new Error("Each missing-document entry must use a File No in the File Register and include a document name.");
    }
    const indexed = data.SHIPMENT_DOCS.some((row) =>
      sameKey(row.fileNo, fileNo) && String(row.docType || "").trim().toLowerCase() === docType.toLowerCase(),
    );
    if (!indexed) {
      liveMissing.set(
        `MISSING|${fileNo.toUpperCase()}|${docType.toLowerCase()}`,
        { fileNo, docType, register },
      );
    }
  });
  const latestByDoc = new Map();
  [...data.DOCUMENT_MOVEMENTS]
    .sort((left, right) => String(left.recordedAt || "").localeCompare(String(right.recordedAt || "")))
    .forEach((event) => latestByDoc.set(event.docId, event));

  liveMissing.forEach((entry, docId) => {
    if (latestByDoc.get(docId)?.movement === "MISSING") return;
    const record = {
      movementId: `LOCAL-MOVE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      docId,
      driveFileId: "",
      fileNo: entry.fileNo,
      customerName: entry.register.client || "",
      docType: entry.docType,
      movement: "MISSING",
      movementDate: new Date().toISOString().slice(0, 10),
      notes: "Auto-logged: required document is not indexed.",
      recordedBy: "Local Test User",
      recordedAt: new Date().toISOString(),
    };
    data.DOCUMENT_MOVEMENTS.push(record);
    latestByDoc.set(docId, record);
  });

  latestByDoc.forEach((latest, docId) => {
    if (latest.movement !== "MISSING" || liveMissing.has(docId)) return;
    const indexed = data.SHIPMENT_DOCS.some((row) =>
      sameKey(row.fileNo, latest.fileNo) &&
      String(row.docType || "").trim().toLowerCase() === String(latest.docType || "").trim().toLowerCase(),
    );
    if (!indexed) return;
    data.DOCUMENT_MOVEMENTS.push({
      movementId: `LOCAL-MOVE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      docId,
      driveFileId: "",
      fileNo: latest.fileNo || "",
      customerName: latest.customerName || "",
      docType: latest.docType || "",
      movement: "RECEIVED",
      movementDate: new Date().toISOString().slice(0, 10),
      notes: "Auto-closed: required document is now indexed.",
      recordedBy: "Local Test User",
      recordedAt: new Date().toISOString(),
    });
  });
  writeTestData(data);
  return data.DOCUMENT_MOVEMENTS;
}

export function getLocalDocumentTrackingSettings() {
  const raw = window.localStorage.getItem(TRACKING_SETTINGS_KEY);
  if (!raw) return { missingAlertDays: 7 };
  try {
    const settings = JSON.parse(raw);
    const days = Number(settings.missingAlertDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error();
    return { missingAlertDays: days };
  } catch {
    throw new Error("Local document tracking settings are invalid.");
  }
}

export function saveLocalDocumentTrackingSettings(settings) {
  const days = Number(settings?.missingAlertDays);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Choose an alert age from 1 to 365 days.");
  }
  const saved = { missingAlertDays: days };
  window.localStorage.setItem(TRACKING_SETTINGS_KEY, JSON.stringify(saved));
  return saved;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createSampleTestData() {
  const today = dateOffset(0);
  const nextWeek = dateOffset(7);
  const register = (fileNumber, client, scope, container, bookingAwb, weight, cargo) => ({
    fileNumber,
    client,
    scope,
    services: "IMPORT",
    container,
    bookingAwb,
    shippingLine: "TEST OCEAN LINE",
    ft: "40'HC",
    date: today,
    borders: "TEST BORDER",
    pol: "PORT EXAMPLE",
    pod: "KIGALI TEST DEPOT",
    clearingAgency: "TEST CLEARING CO.",
    grossWeight: String(weight),
    USD: String(cargo),
  });

  return {
    FILE_REGISTER: [
      withRowId("FILE_REGISTER", register("TEST-IMP-001", "Example Coffee Trading (TEST)", "CHB", "TESTU100001", "TST/2026/001", 18400, 32500)),
      withRowId("FILE_REGISTER", register("TEST-EXP-002", "Sample Orchard Exporters (TEST)", "IHE", "TESTU100002", "TST/2026/002", 9200, 14800)),
    ],
    REQUISITION: [
      withRowId("REQUISITION", {
        date: today, requisitionNumber: "TEST-REQ-001", department: "OPERATIONS",
        category: "TRANSPORT", fileNo: "TEST-IMP-001", awb: "TST/2026/001",
        client: "Example Coffee Trading (TEST)",
        container: "TESTU100001", description: "Synthetic inland transport test",
        quantity: "1", amountUsd: "850", amountRwf: "", approvalStatus: "PENDING", paymentStatus: "UNPAID",
      }),
      withRowId("REQUISITION", {
        date: today, requisitionNumber: "TEST-REQ-002", department: "OPERATIONS",
        category: "INSURANCE", fileNo: "TEST-EXP-002", awb: "TST/2026/002",
        client: "Sample Orchard Exporters (TEST)",
        container: "TESTU100002", description: "Synthetic cargo insurance test",
        quantity: "1", amountUsd: "", amountRwf: "480000", approvalStatus: "APPROVED", paymentStatus: "UNPAID",
      }),
    ],
    COSTING: [
      withRowId("COSTING", {
        customer: "Example Coffee Trading (TEST)", salesContact: "Test Sales Rep",
        date: today, generalService: "TEST IMPORT CLEARANCE", fileReference: "TEST-IMP-001",
        blNoRef: "TST/2026/001", containerNos: "TESTU100001",
        costService: "Synthetic freight", supplier: "Example Supplier (TEST)",
        actualCostUsd: "1800", actualCostRwf: "", costVatAmount: "0",
        refundUsd: "0", refundRwf: "", incomeUsd: "3250", incomeRwf: "",
        incomeVatUsd: "0", incomeVatRwf: "", profit: "1450",
      }),
      withRowId("COSTING", {
        customer: "Sample Orchard Exporters (TEST)", date: today,
        generalService: "INSURANCE", fileReference: "TEST-EXP-002",
        blNoRef: "TST/2026/002", containerNos: "TESTU100002",
        costService: "Synthetic cargo insurance test", plannedCostUsd: "",
        plannedCostRwf: "480000", actualCostUsd: "", actualCostRwf: "",
        requisitionNumber: "TEST-REQ-002", costStatus: "PLANNED",
      }),
      withRowId("COSTING", {
        customer: "Sample Orchard Exporters (TEST)", salesContact: "Test Sales Rep",
        date: today, generalService: "TEST EXPORT CLEARANCE", fileReference: "TEST-EXP-002",
        blNoRef: "TST/2026/002", containerNos: "TESTU100002",
        costService: "Synthetic handling", supplier: "Sample Vendor (TEST)",
        actualCostUsd: "920", actualCostRwf: "", costVatAmount: "0",
        refundUsd: "0", refundRwf: "", incomeUsd: "1480", incomeRwf: "",
        incomeVatUsd: "0", incomeVatRwf: "", profit: "560",
      }),
    ],
    CRM_CLIENTS: [
      withRowId("CRM_CLIENTS", {
        clientCode: "TEST-CL-001", companyName: "Example Coffee Trading (TEST)",
        contactPerson: "Alex Example", phone: "TEST ONLY",
        email: "coffee@example.invalid", tinNumber: "TEST-TIN-001",
        pipelineStage: "ACTIVE CLIENT", leadSource: "REFERRAL",
        estimatedValueUsd: "32500", creditTerms: "NET 30 DAYS",
        nextFollowUp: nextWeek, accountOwner: "Test Sales Rep",
        notes: "Synthetic record for local UI testing only.",
      }),
      withRowId("CRM_CLIENTS", {
        clientCode: "TEST-CL-002", companyName: "Sample Orchard Exporters (TEST)",
        contactPerson: "Jamie Sample", phone: "TEST ONLY",
        email: "orchard@example.invalid", tinNumber: "TEST-TIN-002",
        pipelineStage: "QUOTE SENT", leadSource: "WEBSITE / INBOUND",
        estimatedValueUsd: "14800", creditTerms: "PREPAID / COD",
        nextFollowUp: nextWeek, accountOwner: "Test Sales Rep",
        notes: "Synthetic pipeline entry for local UI testing only.",
      }),
      withRowId("CRM_CLIENTS", {
        clientCode: "TEST-CL-003", companyName: "Fictional Freight Partners (TEST)",
        contactPerson: "Taylor Demo", phone: "TEST ONLY",
        email: "freight@example.invalid", tinNumber: "TEST-TIN-003",
        pipelineStage: "LEAD", leadSource: "PARTNER AGENT",
        estimatedValueUsd: "6200", creditTerms: "PREPAID / COD",
        nextFollowUp: nextWeek, accountOwner: "Test Sales Rep",
        notes: "Synthetic lead for local UI testing only.",
      }),
    ],
    SHIPMENT_DOCS: [
      ...["Bill of Lading (BL)", "Commercial Invoice", "Packing List", "RRA Customs Entry", "Tax Clearance / Receipt"].map((docType, index) => ({
        docId: `TEST-DOC-CHB-${index + 1}`,
        scope: "CHB",
        customerName: "Example Coffee Trading (TEST)",
        fileNo: "TEST-IMP-001",
        docType,
        fileName: `TEST_${index + 1}.pdf`,
        mimeType: "application/pdf",
        dateReceived: today,
        folderPath: "LOCAL TEST DATA ONLY",
        uploadedBy: "Local Test User",
        updatedAt: new Date().toISOString(),
      })),
      {
        docId: "TEST-DOC-IHE-1",
        scope: "IHE",
        customerName: "Sample Orchard Exporters (TEST)",
        fileNo: "TEST-EXP-002",
        docType: "Commercial Invoice",
        fileName: "TEST_INVOICE.pdf",
        mimeType: "application/pdf",
        dateReceived: today,
        folderPath: "LOCAL TEST DATA ONLY",
        uploadedBy: "Local Test User",
        updatedAt: new Date().toISOString(),
      },
    ],
    DOCUMENT_MOVEMENTS: [],
  };
}

export function getLocalTestDataSummary() {
  const data = readTestData();
  return {
    total: TABLE_KEYS.reduce((total, key) => total + data[key].length, 0),
    byTable: Object.fromEntries(TABLE_KEYS.map((key) => [key, data[key].length])),
  };
}
