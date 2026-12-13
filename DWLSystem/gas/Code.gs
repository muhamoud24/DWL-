const PROPERTY_PREFIX = "DWL_USER_";
const AUTH_ADMIN_EXISTS = "DWL_ADMIN_EXISTS";
const STORAGE_CONFIG_KEY = "DWL_STORAGE_CONFIG";
const SESSION_TTL_SECONDS = 21600;
const DEFAULT_HEADER_ROW = 1;
const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
const SIGNATURE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const EMPTY_SIGNING_IMAGE_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/U3sAAAAASUVORK5CYII=";
const DUMMY_SALT = "MDEyMzQ1Njc4OWFiY2RlZg==";
const SIGNATURE_DEPARTMENTS = {
  REQUISITION: ["Operations", "Finance"],
  COSTING: ["Operations", "Finance"],
  SHIPMENT: ["Operations", "Sales", "Finance", "Clearing"],
  OTHER: ["Operations", "Sales", "Finance", "Clearing"],
};

const TABLE_DEPARTMENTS = {
  FILE_REGISTER: ["Operations", "Sales", "Clearing"],
  REQUISITION: ["Operations", "Finance"],
  COSTING: ["Operations", "Finance"],
  CRM_CLIENTS: ["Operations", "Sales", "Finance"],
  SHIPMENT_DOCS: ["Operations", "Sales", "Finance", "Clearing"],
};

const DEFAULT_HEADERS = {
  FILE_REGISTER: [
    "FILE NUMBER", "CLIENT", "CONTAINER", "SHIPPING LINE", "FT",
    "BOOKING/AWB", "DATE", "AB", "SERVICES", "SCOPE", "BORDERS",
    "POL", "POD", "Clearing Agency", "GROSS WEIGHT", "CARGO (USD)",
    "CARGO (RWF)", "CARGO (AED)", "CARGO (EUR)", "CARGO (TSH)", "CARGO (QAR)",
  ],
  REQUISITION: [
    "DATE", "REF NO", "DEPARTMENT", "CATEGORY", "FILE NO", "BL/AWB",
    "CONTAINER NO", "TRUCK NO", "DESCRIPTION/SERVICE", "QTY",
    "AMOUNT/USD", "AMOUNT/RWF", "MOMO CODE", "APPROVAL STATUS",
  ],
  COSTING: [
    "CUSTOMER", "SALES CONTACT", "DATE", "GENERAL SERVICE", "FILE REFERENCE",
    "BL NO/REF", "CONTAINER NOs", "COST(SERVICE)", "SUPPLIER",
    "ACTUAL COSTS (USD)", "ACTUAL COSTS (RWF)", "VAT AMOUNT", "INVOICE NO",
    "REFUND (USD)", "REFUND (RWF)", "INCOME (USD)", "INCOME (RWF)",
    "VAT AMOUNT (USD)", "VAT AMOUNT (RWF)", "PROFIT",
  ],
  CRM_CLIENTS: [
    "CLIENT CODE", "COMPANY / CLIENT NAME", "CONTACT PERSON", "PHONE", "EMAIL",
    "TIN / TAX ID", "PIPELINE STAGE", "LEAD SOURCE", "EST. DEAL VALUE (USD)",
    "PAYMENT TERMS", "NEXT FOLLOW-UP DATE", "ACCOUNT OWNER (SALES)", "NOTES",
  ],
  SHIPMENT_DOCS: [
    "DOC ID", "DRIVE FILE ID", "SCOPE", "CUSTOMER NAME", "FILE NO",
    "DOCUMENT TYPE", "FILE NAME", "MIME TYPE", "FOLDER PATH", "UPLOADED BY",
    "UPDATED AT",
  ],
};

const REQUIRED_KEYS = {
  FILE_REGISTER: ["fileNumber"],
  REQUISITION: ["requisitionNumber", "fileNo"],
  COSTING: ["fileReference"],
  CRM_CLIENTS: ["clientCode", "companyName"],
  SHIPMENT_DOCS: ["docId", "driveFileId"],
};

const REQUIRED_TABLE_FIELDS = {
  FILE_REGISTER: [
    "fileNumber", "client", "container", "shippingLine", "ft", "bookingAwb",
    "date", "abRef", "services", "scope", "borders", "pol", "pod",
    "clearingAgency", "grossWeight", "USD", "RWF", "AED", "EUR", "TSH", "QAR",
  ],
  REQUISITION: [
    "date", "requisitionNumber", "department", "category", "fileNo", "awb",
    "container", "truck", "description", "quantity", "amountUsd", "amountRwf",
    "momoCode", "approvalStatus", "approvalNote", "approvalBy", "approvalAt",
    "signedCopyName", "signedCopyId", "signedCopyLink", "signedCopyMimeType",
    "signedUploadedBy", "signedUploadedAt", "financeDocName", "financeDocId",
    "financeDocLink", "financeDocMimeType",
  ],
  COSTING: [
    "customer", "salesContact", "date", "generalService", "fileReference",
    "blNoRef", "containerNos", "costService", "supplier", "actualCostUsd",
    "actualCostRwf", "costVatAmount", "invoiceNo", "refundUsd", "refundRwf",
    "incomeUsd", "incomeRwf", "incomeVatUsd", "incomeVatRwf", "profit",
  ],
  CRM_CLIENTS: [
    "clientCode", "companyName", "contactPerson", "phone", "email", "tinNumber",
    "pipelineStage", "leadSource", "estimatedValueUsd", "creditTerms",
    "nextFollowUp", "accountOwner", "notes",
  ],
  SHIPMENT_DOCS: [
    "docId", "driveFileId", "scope", "customerName", "fileNo", "docType",
    "fileName", "mimeType", "folderPath", "uploadedBy", "updatedAt",
  ],
};

const FIELD_LABELS = {
  fileNumber: "FILE NUMBER",
  client: "CLIENT",
  container: "CONTAINER",
  bookingAwb: "BOOKING/AWB",
  scope: "SCOPE",
  requisitionNumber: "REF NO",
  fileNo: "FILE NO",
  awb: "BL/AWB",
  approvalStatus: "APPROVAL STATUS",
  approvalNote: "APPROVAL NOTE",
  approvalBy: "APPROVAL BY",
  approvalAt: "APPROVAL AT",
  signedCopyName: "SIGNED COPY NAME",
  signedCopyId: "SIGNED COPY ID",
  signedCopyLink: "SIGNED COPY LINK",
  signedCopyMimeType: "SIGNED COPY MIME TYPE",
  signedUploadedBy: "SIGNED UPLOADED BY",
  signedUploadedAt: "SIGNED UPLOADED AT",
  financeDocName: "FINANCE DOC NAME",
  financeDocId: "FINANCE DOC ID",
  financeDocLink: "FINANCE DOC LINK",
  financeDocMimeType: "FINANCE DOC MIME TYPE",
  fileReference: "FILE REFERENCE",
  customer: "CUSTOMER",
  blNoRef: "BL NO/REF",
  containerNos: "CONTAINER NOs",
  clientCode: "CLIENT CODE",
  companyName: "COMPANY / CLIENT NAME",
  docId: "DOC ID",
  driveFileId: "DRIVE FILE ID",
  customerName: "CUSTOMER NAME",
  docType: "DOCUMENT TYPE",
  fileName: "FILE NAME",
  mimeType: "MIME TYPE",
  folderPath: "FOLDER PATH",
  uploadedBy: "UPLOADED BY",
  updatedAt: "UPDATED AT",
};

const HEADER_ALIASES = {
  FILE_REGISTER: {
    fileno: "fileNumber",
    cargousd: "USD",
    cargorwf: "RWF",
    cargoaed: "AED",
    cargoeur: "EUR",
    cargotsh: "TSH",
    cargoqar: "QAR",
    grossweight: "grossWeight",
    booking: "bookingAwb",
    awb: "bookingAwb",
    ab: "abRef",
    clearingagency: "clearingAgency",
  },
  REQUISITION: {
    refno: "requisitionNumber",
    refnorequisitionno: "requisitionNumber",
    requisitionno: "requisitionNumber",
    filenumber: "fileNo",
    bl: "awb",
    blawb: "awb",
    containerno: "container",
    qty: "quantity",
    amountusd: "amountUsd",
    amountrwf: "amountRwf",
    approvalstatus: "approvalStatus",
    approvalnote: "approvalNote",
    approvalby: "approvalBy",
    approvalat: "approvalAt",
    signedcopyname: "signedCopyName",
    signedcopyid: "signedCopyId",
    signedcopylink: "signedCopyLink",
    signedcopymimetype: "signedCopyMimeType",
    signeduploadedby: "signedUploadedBy",
    signeduploadedat: "signedUploadedAt",
    financedocname: "financeDocName",
    financedocid: "financeDocId",
    financedoclink: "financeDocLink",
    financedocmimetype: "financeDocMimeType",
  },
  COSTING: {
    fileno: "fileReference",
    filenumber: "fileReference",
    containernos: "containerNos",
    actualcostusd: "actualCostUsd",
    actualcostsusd: "actualCostUsd",
    actualcostsrwf: "actualCostRwf",
    actualcostsrwf: "actualCostRwf",
    vatamount: "costVatAmount",
    vatamountusd: "incomeVatUsd",
    vatamountrwf: "incomeVatRwf",
    refundusd: "refundUsd",
    refundrwf: "refundRwf",
    incomeusd: "incomeUsd",
    incomerwf: "incomeRwf",
    incomevatusd: "incomeVatUsd",
    incomevatrwf: "incomeVatRwf",
  },
  CRM_CLIENTS: {
    companyname: "companyName",
    companyclientname: "companyName",
    emailaddress: "email",
    tintaxid: "tinNumber",
    pipeline: "pipelineStage",
    stage: "pipelineStage",
    estimatedvalueusd: "estimatedValueUsd",
    estdealvalueusd: "estimatedValueUsd",
    creditterms: "creditTerms",
    paymentterms: "creditTerms",
    nextfollowupdate: "nextFollowUp",
    accountowner: "accountOwner",
  },
  SHIPMENT_DOCS: {
    docid: "docId",
    drivefileid: "driveFileId",
    customer: "customerName",
    filenumber: "fileNo",
    doctype: "docType",
    documenttype: "docType",
    filename: "fileName",
    mimetype: "mimeType",
    folderpath: "folderPath",
    uploadedby: "uploadedBy",
    updatedat: "updatedAt",
  },
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("DIAMOND Worldwide Logistics")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function assertUniqueFileNumber_(fileNumber) {
  const target = String(fileNumber || "").trim().toUpperCase();
  if (!target) throw new Error("File No is required.");
  const duplicate = readTable_("FILE_REGISTER").some(function (row) {
    const existing = String(row.fileNumber || "").trim().toUpperCase();
    return existing === target;
  });
  if (duplicate) throw new Error("File No '" + fileNumber + "' already exists in the File Register.");
}

function getAppStatus() {
  return {
    googleEmail: getGoogleEmail_(),
    adminExists: PropertiesService.getScriptProperties().getProperty(AUTH_ADMIN_EXISTS) === "true",
    configured: Boolean(getStorageConfig_().rootFolderId),
  };
}

function getGoogleEmail_() {
  const activeEmail = Session.getActiveUser().getEmail();
  const email = activeEmail || Session.getEffectiveUser().getEmail();
  return String(email || "").trim().toLowerCase();
}

function requireGoogleEmail_() {
  const email = getGoogleEmail_();
  if (!email) {
    throw new Error("Google did not provide your account email. Use a company Google Workspace account and authorize the web app.");
  }
  return email;
}

function userPropertyKey_(email) {
  return PROPERTY_PREFIX + Utilities.base64EncodeWebSafe(String(email).toLowerCase()).replace(/=+$/g, "");
}

function readUser_(email) {
  const value = PropertiesService.getScriptProperties().getProperty(userPropertyKey_(email));
  return value ? JSON.parse(value) : null;
}

function writeUser_(user) {
  PropertiesService.getScriptProperties().setProperty(
    userPropertyKey_(user.email),
    JSON.stringify(user),
  );
}

function publicUser_(user) {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    active: user.active,
  };
}

function validateVerifier_(verifier) {
  if (
    !verifier ||
    !/^[A-Za-z0-9+/]{22}==?$/.test(verifier.salt || "") ||
    !/^[A-Za-z0-9+/]{43}=$/.test(verifier.passwordHash || "")
  ) {
    throw new Error("Password verifier is invalid. Create a new password and try again.");
  }
}

function requirePassword_(passwordHash, user) {
  if (!user || !user.active || !constantTimeEquals_(user.passwordHash, passwordHash)) {
    throw new Error("Invalid email or password.");
  }
}

function constantTimeEquals_(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function createSession_(user) {
  const token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  CacheService.getScriptCache().put(
    "DWL_SESSION_" + token,
    JSON.stringify({ email: user.email, createdAt: Date.now() }),
    SESSION_TTL_SECONDS,
  );
  return { token: token, user: publicUser_(user) };
}

function requireSession_(token) {
  if (!token || typeof token !== "string") {
    throw new Error("Your session has expired. Please sign in again.");
  }
  const cached = CacheService.getScriptCache().get("DWL_SESSION_" + token);
  if (!cached) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  const session = JSON.parse(cached);
  if (session.email !== requireGoogleEmail_()) {
    CacheService.getScriptCache().remove("DWL_SESSION_" + token);
    throw new Error("This session belongs to a different Google account.");
  }
  const user = readUser_(session.email);
  if (!user || !user.active) {
    CacheService.getScriptCache().remove("DWL_SESSION_" + token);
    throw new Error("This account is inactive. Contact your administrator.");
  }
  return { token: token, user: user };
}

function requireAdmin_(token) {
  const session = requireSession_(token);
  if (session.user.role !== "Admin") {
    throw new Error("Administrator access is required for this action.");
  }
  return session;
}

function getLoginChallenge(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || normalizedEmail !== getGoogleEmail_()) {
    return { salt: DUMMY_SALT };
  }
  const user = readUser_(normalizedEmail);
  return { salt: user && user.active ? user.salt : DUMMY_SALT };
}

function login(email, passwordHash) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (normalizedEmail !== requireGoogleEmail_()) {
    throw new Error("Sign in with the Google account assigned to this app login.");
  }
  const user = readUser_(normalizedEmail);
  requirePassword_(passwordHash, user);
  return createSession_(user);
}

function bootstrapAdmin(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const properties = PropertiesService.getScriptProperties();
    if (properties.getProperty(AUTH_ADMIN_EXISTS) === "true") {
      throw new Error("An administrator already exists. Ask the administrator to create your login.");
    }
    const expectedSecret = properties.getProperty("BOOTSTRAP_ADMIN_SECRET");
    const activeEmail = requireGoogleEmail_();
    if (!expectedSecret || !constantTimeEquals_(expectedSecret, String(payload.bootstrapSecret || ""))) {
      throw new Error("The one-time administrator setup secret is invalid.");
    }
    if (String(payload.email || "").trim().toLowerCase() !== activeEmail) {
      throw new Error("The administrator email must match the authorized Google account.");
    }
    validateVerifier_(payload);
    if (readUser_(activeEmail)) {
      throw new Error("An account already exists for this Google email.");
    }
    const user = {
      name: String(payload.name || "").trim(),
      email: activeEmail,
      role: "Admin",
      department: "All",
      active: true,
      salt: payload.salt,
      passwordHash: payload.passwordHash,
    };
    if (!user.name) throw new Error("Administrator name is required.");
    writeUser_(user);
    properties.setProperty(AUTH_ADMIN_EXISTS, "true");
    properties.deleteProperty("BOOTSTRAP_ADMIN_SECRET");
    return createSession_(user);
  } finally {
    lock.releaseLock();
  }
}

function getSession(token) {
  return publicUser_(requireSession_(token).user);
}

function logout(token) {
  requireSession_(token);
  CacheService.getScriptCache().remove("DWL_SESSION_" + token);
  return true;
}

function listUsers(token) {
  requireAdmin_(token);
  const properties = PropertiesService.getScriptProperties().getProperties();
  return Object.keys(properties)
    .filter(function (key) { return key.indexOf(PROPERTY_PREFIX) === 0; })
    .map(function (key) { return publicUser_(JSON.parse(properties[key])); })
    .sort(function (left, right) { return left.name.localeCompare(right.name); });
}

function adminCreateUser(token, payload) {
  requireAdmin_(token);
  const email = String(payload.email || "").trim().toLowerCase();
  const name = String(payload.name || "").trim();
  const department = String(payload.department || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid company email.");
  if (!name) throw new Error("Staff name is required.");
  if (["Operations", "Sales", "Finance", "Clearing"].indexOf(department) < 0) {
    throw new Error("Choose a valid department.");
  }
  validateVerifier_(payload);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (readUser_(email)) throw new Error("An account already exists for that email.");
    writeUser_({
      name: name,
      email: email,
      role: "Department",
      department: department,
      active: true,
      salt: payload.salt,
      passwordHash: payload.passwordHash,
    });
  } finally {
    lock.releaseLock();
  }
  return true;
}

function adminResetPassword(token, email, verifier) {
  requireAdmin_(token);
  const user = readUser_(String(email || "").trim().toLowerCase());
  if (!user || user.role === "Admin") throw new Error("Select an active staff account.");
  validateVerifier_(verifier);
  user.salt = verifier.salt;
  user.passwordHash = verifier.passwordHash;
  writeUser_(user);
  return true;
}

function adminSetUserDepartment(token, email, department) {
  requireAdmin_(token);
  if (["Operations", "Sales", "Finance", "Clearing"].indexOf(department) < 0) {
    throw new Error("Choose a valid department.");
  }
  const user = readUser_(String(email || "").trim().toLowerCase());
  if (!user || user.role === "Admin") throw new Error("Select a staff account.");
  user.department = department;
  writeUser_(user);
  return true;
}

function adminSetUserActive(token, email, active) {
  requireAdmin_(token);
  const user = readUser_(String(email || "").trim().toLowerCase());
  if (!user || user.role === "Admin") throw new Error("Select a staff account.");
  user.active = Boolean(active);
  writeUser_(user);
  return true;
}

function getStorageConfig_() {
  const value = PropertiesService.getScriptProperties().getProperty(STORAGE_CONFIG_KEY);
  return value ? JSON.parse(value) : { rootFolderId: "", rootFolderName: "", tables: {} };
}

function getStorageConfiguration(token) {
  requireAdmin_(token);
  return getStorageConfig_();
}

function escapeDriveQuery_(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function searchDriveItems(token, query, itemType) {
  requireAdmin_(token);
  if (itemType !== "folder" && itemType !== "spreadsheet") {
    throw new Error("Search is only supported for folders and Google Sheets.");
  }
  const mimeType = itemType === "folder"
    ? "application/vnd.google-apps.folder"
    : "application/vnd.google-apps.spreadsheet";
  const clauses = ["trashed = false", "mimeType = '" + mimeType + "'"];
  if (String(query || "").trim()) {
    clauses.push("name contains '" + escapeDriveQuery_(query.trim()) + "'");
  }
  const response = Drive.Files.list({
    q: clauses.join(" and "),
    fields: "files(id,name,mimeType,webViewLink,parents)",
    pageSize: 100,
    orderBy: "name",
    corpora: "allDrives",
    includeItemsFromAllDrives: true,
    supportsAllDrives: true,
  });
  return (response.files || []).map(function (file) {
    return { id: file.id, name: file.name, mimeType: file.mimeType, webViewLink: file.webViewLink };
  });
}

function listSpreadsheetTabs(token, spreadsheetId) {
  requireAdmin_(token);
  return SpreadsheetApp.openById(spreadsheetId).getSheets().map(function (sheet) {
    return sheet.getName();
  });
}

function saveStorageConfiguration(token, configuration) {
  requireAdmin_(token);
  if (!configuration || !configuration.rootFolderId) {
    throw new Error("Choose the company Drive root folder first.");
  }
  const root = Drive.Files.get(configuration.rootFolderId, {
    fields: "id,name,mimeType",
    supportsAllDrives: true,
  });
  if (root.mimeType !== "application/vnd.google-apps.folder") {
    throw new Error("The selected company root must be a Drive folder.");
  }

  const tables = configuration.tables || {};
  Object.keys(DEFAULT_HEADERS).forEach(function (tableKey) {
    const mapping = tables[tableKey];
    if (!mapping || !mapping.spreadsheetId || !mapping.tabName) {
      throw new Error("Select a spreadsheet and tab for " + tableKey + ".");
    }
    const spreadsheet = SpreadsheetApp.openById(mapping.spreadsheetId);
    if (!isWithinRoot_(mapping.spreadsheetId, root.id)) {
      throw new Error("The " + tableKey + " spreadsheet must be inside the selected company Drive root.");
    }
    const sheet = spreadsheet.getSheetByName(mapping.tabName);
    if (!sheet) throw new Error("Tab '" + mapping.tabName + "' was not found in " + mapping.spreadsheetName + ".");
    const headerRow = Math.max(1, Number(mapping.headerRow) || DEFAULT_HEADER_ROW);
    let headers = sheet.getRange(headerRow, 1, 1, Math.max(sheet.getLastColumn(), 1)).getDisplayValues()[0];
    if (headers.every(function (header) { return !String(header).trim(); })) {
      sheet.getRange(headerRow, 1, 1, DEFAULT_HEADERS[tableKey].length).setValues([DEFAULT_HEADERS[tableKey]]);
    }
    headers = sheet.getRange(headerRow, 1, 1, Math.max(sheet.getLastColumn(), 1)).getDisplayValues()[0];
    REQUIRED_TABLE_FIELDS[tableKey].forEach(function (field) {
      if (findColumn_(tableKey, headers, field) < 0) {
        const newColumn = sheet.getLastColumn() + 1;
        const canonicalHeader = DEFAULT_HEADERS[tableKey].find(function (header) {
          return fieldForHeader_(tableKey, header) === field;
        });
        const label = FIELD_LABELS[field] || canonicalHeader || field;
        sheet.getRange(headerRow, newColumn).setValue(label);
        headers.push(label);
      }
    });
    mapping.headerRow = headerRow;
  });

  const saved = {
    rootFolderId: root.id,
    rootFolderName: root.name,
    tables: tables,
  };
  PropertiesService.getScriptProperties().setProperty(STORAGE_CONFIG_KEY, JSON.stringify(saved));
  return saved;
}

function requireTableConfig_(tableKey) {
  const mapping = getStorageConfig_().tables[tableKey];
  if (!mapping || !mapping.spreadsheetId || !mapping.tabName) {
    throw new Error("Google Sheets setup is incomplete. Ask the administrator to finish Drive Setup.");
  }
  return mapping;
}

function openTable_(tableKey) {
  const mapping = requireTableConfig_(tableKey);
  const spreadsheet = SpreadsheetApp.openById(mapping.spreadsheetId);
  const sheet = spreadsheet.getSheetByName(mapping.tabName);
  if (!sheet) throw new Error("Configured tab '" + mapping.tabName + "' no longer exists.");
  const headerRow = Math.max(1, Number(mapping.headerRow) || DEFAULT_HEADER_ROW);
  const lastColumn = sheet.getLastColumn();
  if (!lastColumn) throw new Error("The configured " + tableKey + " sheet has no column headings.");
  const headers = sheet.getRange(headerRow, 1, 1, lastColumn).getDisplayValues()[0];
  return { sheet: sheet, mapping: mapping, headerRow: headerRow, headers: headers };
}

function normalizeHeader_(header) {
  return String(header || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function fieldForHeader_(tableKey, header) {
  const normalized = normalizeHeader_(header);
  const alias = (HEADER_ALIASES[tableKey] || {})[normalized];
  if (alias) return alias;
  const tableKeys = Object.keys(DEFAULT_HEADERS);
  const known = {
    FILE_REGISTER: [
      "fileNumber", "client", "container", "shippingLine", "ft", "bookingAwb", "date",
      "abRef", "services", "scope", "borders", "pol", "pod", "clearingAgency",
      "grossWeight", "USD", "RWF", "AED", "EUR", "TSH", "QAR", "clearingStatus",
      "clearingDocNote", "clearingUpdatedAt",
    ],
    REQUISITION: [
      "date", "requisitionNumber", "department", "category", "fileNo", "awb", "container",
      "truck", "description", "quantity", "amountUsd", "amountRwf", "momoCode",
      "approvalStatus", "approvalNote", "approvalBy", "approvalAt", "signedCopyName",
      "signedCopyId", "signedCopyLink", "signedCopyMimeType", "signedUploadedBy",
      "signedUploadedAt", "financeDocName", "financeDocId", "financeDocLink",
      "financeDocMimeType",
    ],
    COSTING: [
      "customer", "salesContact", "date", "generalService", "fileReference", "blNoRef",
      "containerNos", "costService", "supplier", "actualCostUsd", "actualCostRwf",
      "costVatAmount", "invoiceNo", "refundUsd", "refundRwf", "incomeUsd", "incomeRwf",
      "incomeVatUsd", "incomeVatRwf", "profit",
    ],
    CRM_CLIENTS: [
      "clientCode", "companyName", "contactPerson", "phone", "email", "tinNumber",
      "pipelineStage", "leadSource", "estimatedValueUsd", "creditTerms", "nextFollowUp",
      "accountOwner", "notes",
    ],
    SHIPMENT_DOCS: [
      "docId", "driveFileId", "scope", "customerName", "fileNo", "docType", "fileName",
      "mimeType", "folderPath", "uploadedBy", "updatedAt",
    ],
  };
  if (tableKeys.indexOf(tableKey) < 0) return "";
  return (known[tableKey] || []).find(function (field) {
    return normalizeHeader_(field) === normalized;
  }) || "";
}

function findColumn_(tableKey, headers, field) {
  return headers.findIndex(function (header) {
    return fieldForHeader_(tableKey, header) === field;
  });
}

function readTable_(tableKey) {
  const context = openTable_(tableKey);
  const lastRow = context.sheet.getLastRow();
  if (lastRow <= context.headerRow) return [];
  const values = context.sheet.getRange(
    context.headerRow + 1,
    1,
    lastRow - context.headerRow,
    context.headers.length,
  ).getDisplayValues();
  return values.map(function (row, index) {
    const record = { rowId: tableKey + "_" + (context.headerRow + index + 1) };
    row.forEach(function (value, columnIndex) {
      const field = fieldForHeader_(tableKey, context.headers[columnIndex]);
      if (field) record[field] = value;
    });
    record._sheetRow = context.headerRow + index + 1;
    return record;
  }).filter(function (record) {
    return Object.keys(record).some(function (key) {
      return key !== "rowId" && key !== "_sheetRow" && String(record[key] || "").trim();
    });
  });
}

function canAccessTable_(user, tableKey) {
  return user.role === "Admin" || (TABLE_DEPARTMENTS[tableKey] || []).indexOf(user.department) >= 0;
}

function requireTableAccess_(user, tableKey) {
  if (!canAccessTable_(user, tableKey)) {
    throw new Error("Your account does not have access to the " + tableKey + " department data.");
  }
}

function canWriteTable_(user, tableKey) {
  if (user.role === "Admin") return true;
  const department = user.department;
  if (tableKey === "FILE_REGISTER") return department === "Operations" || department === "Sales";
  if (tableKey === "REQUISITION") return department === "Operations" || department === "Finance";
  if (tableKey === "COSTING") return department === "Operations" || department === "Finance";
  if (tableKey === "CRM_CLIENTS") {
    return department === "Operations" || department === "Sales" || department === "Finance";
  }
  return tableKey === "SHIPMENT_DOCS" && TABLE_DEPARTMENTS[tableKey].indexOf(department) >= 0;
}

function requireTableWrite_(user, tableKey) {
  if (!canWriteTable_(user, tableKey)) {
    throw new Error("Your department cannot edit " + tableKey + ".");
  }
}

function fetchAllTables(token) {
  const user = requireSession_(token).user;
  const result = {};
  Object.keys(DEFAULT_HEADERS).forEach(function (tableKey) {
    result[tableKey] = canAccessTable_(user, tableKey) ? readTable_(tableKey) : [];
  });
  return result;
}

function fetchSheetRows(token, tableKey) {
  const user = requireSession_(token).user;
  requireTableAccess_(user, tableKey);
  return readTable_(tableKey);
}

function appendCanonicalRow_(tableKey, record) {
  const context = openTable_(tableKey);
  const row = context.headers.map(function (header) {
    const key = fieldForHeader_(tableKey, header);
    return key ? record[key] || "" : "";
  });
  context.sheet.appendRow(row);
  SpreadsheetApp.flush();
  return record;
}

function registerRecordForFile_(fileNo) {
  if (!fileNo) return null;
  return readTable_("FILE_REGISTER").find(function (row) {
    return String(row.fileNumber || "").trim().toUpperCase() === String(fileNo).trim().toUpperCase();
  }) || null;
}

function applyRegisterFields_(tableKey, record, register) {
  if (!register) return record;
  const linked = Object.assign({}, record);
  if (tableKey === "REQUISITION") {
    linked.fileNo = register.fileNumber;
    linked.awb = register.bookingAwb || linked.awb;
    linked.container = register.container || linked.container;
  } else if (tableKey === "COSTING") {
    linked.fileReference = register.fileNumber;
    linked.customer = register.client || linked.customer;
    linked.blNoRef = register.bookingAwb || linked.blNoRef;
    linked.containerNos = register.container || linked.containerNos;
  }
  return linked;
}

function insertSheetRow(token, tableKey, formData) {
  const user = requireSession_(token).user;
  requireTableAccess_(user, tableKey);
  requireTableWrite_(user, tableKey);
  let record = Object.assign({}, formData, {
    rowId: tableKey + "_" + Date.now() + "_" + Utilities.getUuid().slice(0, 8),
  });
  if (tableKey === "FILE_REGISTER") {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      assertUniqueFileNumber_(formData.fileNumber);
      ["USD", "RWF", "AED", "EUR", "TSH", "QAR"].forEach(function (currency) {
        record[currency] = formData.cargoCurrency === currency ? formData.cargoValue || "" : "";
      });
      appendCanonicalRow_(tableKey, record);
      return record;
    } finally {
      lock.releaseLock();
    }
  } else if (tableKey === "REQUISITION") {
    record.amountUsd = formData.reqCurrency === "USD" ? formData.reqAmount || "" : "";
    record.amountRwf = formData.reqCurrency === "RWF" ? formData.reqAmount || "" : "";
    record.approvalStatus = "PENDING";
    record = applyRegisterFields_(tableKey, record, registerRecordForFile_(formData.fileNo));
  } else if (tableKey === "COSTING") {
    record.actualCostUsd = formData.actualCostCurrency === "USD" ? formData.actualCostAmount || "" : "";
    record.actualCostRwf = formData.actualCostCurrency === "RWF" ? formData.actualCostAmount || "" : "";
    record.refundUsd = formData.refundCurrency === "USD" ? formData.refundAmount || "" : "";
    record.refundRwf = formData.refundCurrency === "RWF" ? formData.refundAmount || "" : "";
    record.incomeUsd = formData.incomeCurrency === "USD" ? formData.incomeAmount || "" : "";
    record.incomeRwf = formData.incomeCurrency === "RWF" ? formData.incomeAmount || "" : "";
    record.incomeVatUsd = formData.incomeVatCurrency === "USD" ? formData.incomeVatAmount || "" : "";
    record.incomeVatRwf = formData.incomeVatCurrency === "RWF" ? formData.incomeVatAmount || "" : "";
    record = applyRegisterFields_(tableKey, record, registerRecordForFile_(formData.fileReference));
  }
  appendCanonicalRow_(tableKey, record);
  return record;
}

function updateCells_(tableKey, sheetRow, updates) {
  const context = openTable_(tableKey);
  let changed = 0;
  Object.keys(updates).forEach(function (field) {
    const column = findColumn_(tableKey, context.headers, field);
    if (column < 0) throw new Error("The " + tableKey + " sheet has no column for " + field + ".");
    context.sheet.getRange(sheetRow, column + 1).setValue(updates[field]);
    changed += 1;
  });
  if (!changed) throw new Error("None of the changed fields exist in the configured sheet headings.");
}

function updateRowsByKey_(tableKey, keyField, keyValue, updates) {
  const context = openTable_(tableKey);
  const keyColumn = findColumn_(tableKey, context.headers, keyField);
  if (keyColumn < 0) throw new Error("The " + tableKey + " sheet has no " + keyField + " column.");
  Object.keys(updates).forEach(function (field) {
    if (findColumn_(tableKey, context.headers, field) < 0) {
      throw new Error("The " + tableKey + " sheet has no column for " + field + ".");
    }
  });
  const lastRow = context.sheet.getLastRow();
  if (lastRow <= context.headerRow) throw new Error("No matching " + tableKey + " row was found.");
  const keys = context.sheet.getRange(context.headerRow + 1, keyColumn + 1, lastRow - context.headerRow, 1).getDisplayValues();
  const target = String(keyValue || "").trim().toUpperCase();
  const matchingRows = [];
  keys.forEach(function (row, index) {
    if (String(row[0] || "").trim().toUpperCase() === target) {
      const rowNumber = context.headerRow + index + 1;
      updateCells_(tableKey, rowNumber, updates);
      matchingRows.push(rowNumber);
    }
  });
  if (!matchingRows.length) throw new Error("No matching " + tableKey + " row was found for " + keyValue + ".");
  SpreadsheetApp.flush();
  return matchingRows;
}

function syncRegisterToRelatedTables_(registerRow) {
  const fileNo = registerRow.fileNumber;
  if (!fileNo) return;
  const requisitions = readTable_("REQUISITION").filter(function (row) {
    return String(row.fileNo || "").trim().toUpperCase() === String(fileNo).trim().toUpperCase();
  });
  requisitions.forEach(function (row) {
    updateCells_("REQUISITION", row._sheetRow, {
      fileNo: fileNo,
      awb: registerRow.bookingAwb || "",
      container: registerRow.container || "",
    });
  });
  const costings = readTable_("COSTING").filter(function (row) {
    return String(row.fileReference || "").trim().toUpperCase() === String(fileNo).trim().toUpperCase();
  });
  costings.forEach(function (row) {
    updateCells_("COSTING", row._sheetRow, {
      fileReference: fileNo,
      customer: registerRow.client || "",
      blNoRef: registerRow.bookingAwb || "",
      containerNos: registerRow.container || "",
    });
  });
}

function updateSheetRowByKey(token, tableKey, keyField, keyValue, updates) {
  const user = requireSession_(token).user;
  requireTableAccess_(user, tableKey);
  if (tableKey === "FILE_REGISTER" && user.role !== "Admin" && user.department === "Clearing") {
    const allowed = ["clearingStatus", "clearingDocNote", "clearingUpdatedAt"];
    if (Object.keys(updates).some(function (key) { return allowed.indexOf(key) < 0; })) {
      throw new Error("Clearing staff can only edit clearing status and notes.");
    }
  } else {
    requireTableWrite_(user, tableKey);
  }

  const registerLock = tableKey === "FILE_REGISTER" ? LockService.getScriptLock() : null;
  if (registerLock) registerLock.waitLock(10000);
  try {
    let normalizedUpdates = Object.assign({}, updates);
    if (tableKey === "FILE_REGISTER" && normalizedUpdates.cargoCurrency) {
      ["USD", "RWF", "AED", "EUR", "TSH", "QAR"].forEach(function (currency) {
        normalizedUpdates[currency] =
          normalizedUpdates.cargoCurrency === currency ? normalizedUpdates.cargoValue || "" : "";
      });
      delete normalizedUpdates.cargoCurrency;
      delete normalizedUpdates.cargoValue;
    }
    delete normalizedUpdates.requestedBy;
    if (tableKey === "FILE_REGISTER") {
      const registerRow = readTable_(tableKey).find(function (row) {
        return String(row[keyField] || "").trim().toUpperCase() === String(keyValue || "").trim().toUpperCase();
      });
      if (!registerRow) throw new Error("No matching File Register row was found.");
      if (
        normalizedUpdates.fileNumber &&
        String(normalizedUpdates.fileNumber).trim().toUpperCase() !==
          String(keyValue).trim().toUpperCase()
      ) {
        throw new Error("File No is the permanent relationship key and cannot be changed after creation.");
      }
      updateRowsByKey_(tableKey, keyField, keyValue, normalizedUpdates);
      const updated = Object.assign({}, registerRow, normalizedUpdates);
      syncRegisterToRelatedTables_(updated);
    } else {
      updateRowsByKey_(tableKey, keyField, keyValue, normalizedUpdates);
    }
    return readTable_(tableKey);
  } finally {
    if (registerLock) registerLock.releaseLock();
  }
}

function lookupByFileKey(token, fileKey) {
  const user = requireSession_(token).user;
  const key = String(fileKey || "").trim().toUpperCase();
  const result = { fileKey: key, register: [], requisitions: [], costing: [] };
  if (!key) return result;
  ["FILE_REGISTER", "REQUISITION", "COSTING"].forEach(function (tableKey) {
    if (!canAccessTable_(user, tableKey)) return;
    const rows = readTable_(tableKey);
    if (tableKey === "FILE_REGISTER") {
      result.register = rows.filter(function (row) { return String(row.fileNumber || "").toUpperCase() === key; });
    } else if (tableKey === "REQUISITION") {
      result.requisitions = rows.filter(function (row) { return String(row.fileNo || "").toUpperCase() === key; });
    } else {
      result.costing = rows.filter(function (row) { return String(row.fileReference || "").toUpperCase() === key; });
    }
  });
  return result;
}

function getConfiguredRoot_() {
  const rootId = getStorageConfig_().rootFolderId;
  if (!rootId) throw new Error("Company Drive setup is incomplete. Ask the administrator to select the Drive root.");
  return rootId;
}

function getDriveItem_(fileId) {
  return Drive.Files.get(fileId, {
    fields: "id,name,mimeType,parents,webViewLink,modifiedTime,appProperties",
    supportsAllDrives: true,
  });
}

function isWithinRoot_(fileId, rootId) {
  let currentId = fileId;
  for (let depth = 0; depth < 8 && currentId; depth += 1) {
    if (currentId === rootId) return true;
    const current = getDriveItem_(currentId);
    currentId = current.parents && current.parents.length ? current.parents[0] : "";
  }
  return false;
}

function requireWithinRoot_(fileId) {
  const rootId = getConfiguredRoot_();
  if (!isWithinRoot_(fileId, rootId)) {
    throw new Error("The selected folder is outside the configured company Drive root.");
  }
}

function listChildren_(parentId, mimeType) {
  requireWithinRoot_(parentId);
  const q = "'" + escapeDriveQuery_(parentId) + "' in parents and trashed = false" +
    (mimeType ? " and mimeType = '" + mimeType + "'" : "");
  const response = Drive.Files.list({
    q: q,
    fields: "files(id,name,mimeType,parents,webViewLink,modifiedTime,appProperties)",
    pageSize: 100,
    orderBy: "name",
    includeItemsFromAllDrives: true,
    supportsAllDrives: true,
  });
  return (response.files || []).map(function (file) {
    return {
      id: file.id,
      name: file.name,
      mimeType: file.mimeType,
      webViewLink: file.webViewLink || "",
      modifiedTime: file.modifiedTime || "",
      docType: file.appProperties && file.appProperties.dwlDocType || "",
      isSignedCopy: Boolean(file.appProperties && file.appProperties.dwlOriginalFileId),
      originalFileId: file.appProperties && file.appProperties.dwlOriginalFileId || "",
      signingCategory: file.appProperties && file.appProperties.dwlSigningCategory || "",
    };
  });
}

function listDocumentationScopes(token) {
  requireSession_(token);
  return listChildren_(getConfiguredRoot_(), "application/vnd.google-apps.folder");
}

function listDriveFolders(token, parentFolderId) {
  requireSession_(token);
  return listChildren_(parentFolderId, "application/vnd.google-apps.folder");
}

function listDriveFiles(token, parentFolderId) {
  requireSession_(token);
  return listChildren_(parentFolderId, null).filter(function (item) {
    return item.mimeType !== "application/vnd.google-apps.folder";
  });
}

function getMySigningAssets(token) {
  requireSession_(token);
  const properties = PropertiesService.getUserProperties();
  return {
    signatureDataUrl: readPrivateSigningAsset_(
      properties.getProperty("DWL_SIGNING_SIGNATURE_FILE_ID"),
      properties.getProperty("DWL_SIGNING_SIGNATURE_ACTIVE") === "true",
    ),
    stampDataUrl: readPrivateSigningAsset_(
      properties.getProperty("DWL_SIGNING_STAMP_FILE_ID"),
      properties.getProperty("DWL_SIGNING_STAMP_ACTIVE") === "true",
    ),
  };
}

function saveMySigningAsset(token, assetType, dataUrl) {
  requireSession_(token);
  const propertyKey = signingAssetPropertyKey_(assetType);
  const blob = decodeSigningAsset_(dataUrl, assetType);
  const properties = PropertiesService.getUserProperties();
  const existingId = properties.getProperty(propertyKey);
  const file = existingId
    ? Drive.Files.update({ name: assetType + ".png", mimeType: "image/png" }, existingId, blob, {
      supportsAllDrives: true,
      fields: "id",
    })
    : Drive.Files.create({
      name: assetType + ".png",
      mimeType: "image/png",
      parents: ["appDataFolder"],
    }, blob, {
      fields: "id",
    });
  properties.setProperty(propertyKey, file.id);
  properties.setProperty(signingAssetActivePropertyKey_(assetType), "true");
  return getMySigningAssets(token);
}

function removeMySigningAsset(token, assetType) {
  requireSession_(token);
  const propertyKey = signingAssetPropertyKey_(assetType);
  const properties = PropertiesService.getUserProperties();
  const fileId = properties.getProperty(propertyKey);
  if (fileId) {
    const emptyBlob = Utilities.newBlob(
      Utilities.base64Decode(EMPTY_SIGNING_IMAGE_BASE64),
      "image/png",
      assetType + ".png",
    );
    Drive.Files.update({ name: assetType + ".png", mimeType: "image/png" }, fileId, emptyBlob, {
      supportsAllDrives: true,
      fields: "id",
    });
  }
  properties.setProperty(signingAssetActivePropertyKey_(assetType), "false");
  return getMySigningAssets(token);
}

function signingAssetActivePropertyKey_(assetType) {
  if (assetType === "signature") return "DWL_SIGNING_SIGNATURE_ACTIVE";
  if (assetType === "stamp") return "DWL_SIGNING_STAMP_ACTIVE";
  throw new Error("Choose a signature or stamp image.");
}

function signingAssetPropertyKey_(assetType) {
  if (assetType === "signature") return "DWL_SIGNING_SIGNATURE_FILE_ID";
  if (assetType === "stamp") return "DWL_SIGNING_STAMP_FILE_ID";
  throw new Error("Choose a signature or stamp image.");
}

function decodeSigningAsset_(dataUrl, assetType) {
  const match = String(dataUrl || "").match(/^data:image\/png;base64,([\s\S]+)$/);
  if (!match) throw new Error("Signature and stamp images must be PNG files.");
  const bytes = Utilities.base64Decode(match[1]);
  if (!bytes.length || bytes.length > SIGNATURE_IMAGE_MAX_BYTES) {
    throw new Error("Signature and stamp images must be 2 MB or smaller.");
  }
  const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];
  if (pngHeader.some(function (value, index) { return bytes[index] !== value; })) {
    throw new Error("The selected " + assetType + " is not a valid PNG image.");
  }
  return Utilities.newBlob(bytes, "image/png", assetType + ".png");
}

function readPrivateSigningAsset_(fileId, isActive) {
  if (!fileId || !isActive) return "";
  const blob = DriveApp.getFileById(fileId).getBlob();
  return "data:image/png;base64," + Utilities.base64Encode(blob.getBytes());
}

function signingDepartmentAllowed_(user, category) {
  const categoryKey = String(category || "").trim().toUpperCase();
  const allowedDepartments = SIGNATURE_DEPARTMENTS[categoryKey];
  if (!allowedDepartments) throw new Error("Choose a valid document signing category.");
  return user.role === "Admin" || allowedDepartments.indexOf(user.department) !== -1;
}

function getSignableSpreadsheet_(user, spreadsheetId) {
  requireWithinRoot_(spreadsheetId);
  const file = getDriveItem_(spreadsheetId);
  if (file.mimeType !== "application/vnd.google-apps.spreadsheet") {
    throw new Error("Only Google Sheets documents can be signed.");
  }
  if (file.appProperties && file.appProperties.dwlOriginalFileId) {
    throw new Error("Open the original Google Sheet; signed copies cannot be signed again.");
  }
  const configuredTables = getStorageConfig_().tables || {};
  const isDatabaseTable = Object.keys(configuredTables).some(function (key) {
    return configuredTables[key] && configuredTables[key].spreadsheetId === spreadsheetId;
  });
  if (isDatabaseTable) {
    throw new Error("The configured business database spreadsheet cannot be signed. Choose a separate document sheet.");
  }
  const category = file.appProperties && file.appProperties.dwlSigningCategory;
  if (!SIGNATURE_DEPARTMENTS[category]) {
    throw new Error("An administrator must assign a signing category to this document first.");
  }
  if (!signingDepartmentAllowed_(user, category)) {
    throw new Error("Your department is not authorized to sign this document category.");
  }
  return file;
}

function setGoogleSheetSigningCategory(token, spreadsheetId, category) {
  requireAdmin_(token);
  requireWithinRoot_(spreadsheetId);
  const normalizedCategory = String(category || "").trim().toUpperCase();
  if (!SIGNATURE_DEPARTMENTS[normalizedCategory]) {
    throw new Error("Choose a valid document signing category.");
  }
  const file = getDriveItem_(spreadsheetId);
  if (file.mimeType !== "application/vnd.google-apps.spreadsheet") {
    throw new Error("Only Google Sheets documents can be assigned a signing category.");
  }
  if (file.appProperties && file.appProperties.dwlOriginalFileId) {
    throw new Error("Assign a category to the original Google Sheet, not its signed copy.");
  }
  const configuredTables = getStorageConfig_().tables || {};
  const isDatabaseTable = Object.keys(configuredTables).some(function (key) {
    return configuredTables[key] && configuredTables[key].spreadsheetId === spreadsheetId;
  });
  if (isDatabaseTable) {
    throw new Error("Configured business database spreadsheets cannot be assigned for signing.");
  }
  if (findSignedCopy_(file)) {
    throw new Error("A signing category cannot be changed after a signed copy has been created.");
  }
  const appProperties = Object.assign({}, file.appProperties || {}, {
    dwlSigningCategory: normalizedCategory,
  });
  Drive.Files.update({ appProperties: appProperties }, spreadsheetId, {
    supportsAllDrives: true,
    fields: "id,appProperties",
  });
  return { signingCategory: normalizedCategory };
}

function getSigningDocumentInfo(token, spreadsheetId) {
  const session = requireSession_(token);
  const file = getSignableSpreadsheet_(session.user, spreadsheetId);
  const tabs = SpreadsheetApp.openById(file.id).getSheets().map(function (sheet) {
    return sheet.getName();
  });
  return {
    tabs: tabs,
    signingCategory: file.appProperties.dwlSigningCategory,
    signedCopy: findSignedCopy_(file),
  };
}

function findSignedCopy_(originalFile) {
  const query = "'" + escapeDriveQuery_(originalFile.parents && originalFile.parents[0] || "") +
    "' in parents and trashed = false and mimeType = 'application/vnd.google-apps.spreadsheet' and " +
    "appProperties has { key='dwlOriginalFileId' and value='" + escapeDriveQuery_(originalFile.id) + "' }";
  const response = Drive.Files.list({
    q: query,
    fields: "files(id,name,mimeType,webViewLink,parents,appProperties)",
    pageSize: 10,
    includeItemsFromAllDrives: true,
    supportsAllDrives: true,
  });
  const matches = (response.files || []).filter(function (file) {
    return file.appProperties && file.appProperties.dwlOriginalFileId === originalFile.id;
  });
  if (matches.length > 1) {
    throw new Error("More than one signed copy exists for this document. Ask an administrator to review the Drive folder.");
  }
  if (!matches.length) return null;
  return {
    id: matches[0].id,
    name: matches[0].name,
    webViewLink: matches[0].webViewLink || "",
    category: matches[0].appProperties.dwlSigningCategory || "",
  };
}

function validateSigningCell_(sheet, cellAddress, label) {
  const normalized = String(cellAddress || "").replace(/\$/g, "").trim().toUpperCase();
  if (!/^[A-Z]{1,3}[1-9][0-9]*$/.test(normalized)) {
    throw new Error("Enter a single cell address for " + label + " (for example, H20).");
  }
  const range = sheet.getRange(normalized);
  if (!range.isBlank()) {
    throw new Error("The " + label + " position is not empty. Choose an unused cell.");
  }
  return { address: normalized, row: range.getRow(), column: range.getColumn() };
}

function validateImageArea_(sheet, position, rowCount, columnCount, label) {
  if (position.row + rowCount - 1 > sheet.getMaxRows() ||
    position.column + columnCount - 1 > sheet.getMaxColumns()) {
    throw new Error("The " + label + " image needs more blank rows and columns around its position.");
  }
  const area = sheet.getRange(position.row, position.column, rowCount, columnCount);
  if (!area.isBlank()) {
    throw new Error("The " + label + " image area is not empty. Choose a clear space on the sheet.");
  }
}

function signingBox_(position, rowCount, columnCount) {
  return {
    top: position.row,
    left: position.column,
    bottom: position.row + rowCount - 1,
    right: position.column + columnCount - 1,
  };
}

function signingBoxesOverlap_(first, second) {
  return first.top <= second.bottom && first.bottom >= second.top &&
    first.left <= second.right && first.right >= second.left;
}

function loggedSigningPosition_(sheet, address, rowCount, columnCount) {
  if (!address) return null;
  const range = sheet.getRange(String(address));
  return signingBox_({ row: range.getRow(), column: range.getColumn() }, rowCount, columnCount);
}

function safeSheetText_(value) {
  const text = String(value || "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function getPrivateSigningBlob_(assetType) {
  const properties = PropertiesService.getUserProperties();
  const fileId = properties.getProperty(signingAssetPropertyKey_(assetType));
  if (!fileId || properties.getProperty(signingAssetActivePropertyKey_(assetType)) !== "true") {
    throw new Error("Upload your personal " + assetType + " image before signing.");
  }
  return DriveApp.getFileById(fileId).getBlob();
}

function ensureSignatureLog_(spreadsheet) {
  const logName = "_DWL_SIGNATURE_LOG";
  let log = spreadsheet.getSheetByName(logName);
  const headers = ["Signed At", "Signer", "Google Account", "Department", "Category", "Sheet", "Signature Cell", "Stamp Cell", "Original File ID"];
  if (log) {
    const actual = log.getRange(1, 1, 1, headers.length).getValues()[0];
    if (headers.some(function (header, index) { return actual[index] !== header; })) {
      throw new Error("The signing log tab exists but has an unexpected layout.");
    }
  } else {
    log = spreadsheet.insertSheet(logName);
    log.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  log.hideSheet();
  return log;
}

function signGoogleSheet(token, spreadsheetId, sheetName, signatureCell, stampCell) {
  const session = requireSession_(token);
  const user = session.user;
  const original = getSignableSpreadsheet_(user, spreadsheetId);
  const category = original.appProperties.dwlSigningCategory;
  const signatureBlob = getPrivateSigningBlob_("signature");
  const stampAddress = String(stampCell || "").trim();
  const stampBlob = stampAddress ? getPrivateSigningBlob_("stamp") : null;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error("Another document signature is being saved. Please try again.");
  try {
    const originalSpreadsheet = SpreadsheetApp.openById(original.id);
    const originalSheet = originalSpreadsheet.getSheetByName(String(sheetName || ""));
    if (!originalSheet) throw new Error("Choose a valid tab in the selected Google Sheet.");
    if (originalSheet.getName() === "_DWL_SIGNATURE_LOG") {
      throw new Error("The internal signature log cannot be signed.");
    }
    const signaturePosition = validateSigningCell_(originalSheet, signatureCell, "signature");
    if (signaturePosition.row + 4 > originalSheet.getMaxRows()) {
      throw new Error("The signature position needs four blank rows beneath it for signer details.");
    }
    validateImageArea_(originalSheet, signaturePosition, 3, 3, "signature");
    const signerNamePosition = originalSheet.getRange(signaturePosition.row + 3, signaturePosition.column);
    const signedAtPosition = originalSheet.getRange(signaturePosition.row + 4, signaturePosition.column);
    if (!signerNamePosition.isBlank() || !signedAtPosition.isBlank()) {
      throw new Error("The signature position needs four blank rows beneath it for signer details.");
    }
    let stampPosition = null;
    if (stampAddress) {
      stampPosition = validateSigningCell_(originalSheet, stampAddress, "stamp");
      validateImageArea_(originalSheet, stampPosition, 4, 2, "stamp");
      const stampOverlapsSignature = stampPosition.row <= signaturePosition.row + 4 &&
        stampPosition.row + 3 >= signaturePosition.row &&
        stampPosition.column <= signaturePosition.column + 2 &&
        stampPosition.column + 1 >= signaturePosition.column;
      if (stampOverlapsSignature) {
        throw new Error("Choose a stamp position separate from the signature and signer details.");
      }
    }

    let signedCopy = findSignedCopy_(original);
    if (!signedCopy) {
      const created = Drive.Files.copy({
        name: original.name + " - Signed Copy",
        parents: original.parents || [],
        appProperties: {
          dwlOriginalFileId: original.id,
          dwlSigningCategory: String(category).toUpperCase(),
        },
      }, original.id, {
        supportsAllDrives: true,
        fields: "id,name,webViewLink,parents",
      });
      signedCopy = {
        id: created.id,
        name: created.name,
        webViewLink: created.webViewLink || "",
        category: String(category).toUpperCase(),
      };
    }

    if (signedCopy.category && signedCopy.category !== String(category).toUpperCase()) {
      throw new Error("This signed copy is already assigned to a different signing category.");
    }

    const signedSpreadsheet = SpreadsheetApp.openById(signedCopy.id);
    const signedSheet = signedSpreadsheet.getSheetByName(String(sheetName));
    if (!signedSheet) throw new Error("The selected tab is missing from the signed copy.");
    const log = ensureSignatureLog_(signedSpreadsheet);
    const logLastRow = log.getLastRow();
    let priorEntries = [];
    if (logLastRow > 1) {
      priorEntries = log.getRange(2, 1, logLastRow - 1, 9).getValues();
    }
    const signedSignaturePosition = validateSigningCell_(signedSheet, signaturePosition.address, "signature");
    validateImageArea_(signedSheet, signedSignaturePosition, 3, 3, "signature");
    const signedNamePosition = signedSheet.getRange(signaturePosition.row + 3, signaturePosition.column);
    const signedCopyAtPosition = signedSheet.getRange(signaturePosition.row + 4, signaturePosition.column);
    if (!signedNamePosition.isBlank() || !signedCopyAtPosition.isBlank()) {
      throw new Error("The signer detail cells are already in use on the signed copy.");
    }
    let signedStampPosition = null;
    if (stampPosition) {
      signedStampPosition = validateSigningCell_(signedSheet, stampPosition.address, "stamp");
      validateImageArea_(signedSheet, signedStampPosition, 4, 2, "stamp");
    }
    const signatureBox = signingBox_(signaturePosition, 5, 3);
    const stampBox = stampPosition ? signingBox_(stampPosition, 4, 2) : null;
    if (stampBox && signingBoxesOverlap_(signatureBox, stampBox)) {
      throw new Error("Choose a stamp position separate from the signature and signer details.");
    }
    priorEntries.forEach(function (entry) {
      if (entry[5] !== String(sheetName)) return;
      const previousSignatureBox = loggedSigningPosition_(signedSheet, entry[6], 5, 3);
      const previousStampBox = loggedSigningPosition_(signedSheet, entry[7], 4, 2);
      if (previousSignatureBox && signingBoxesOverlap_(signatureBox, previousSignatureBox)) {
        throw new Error("That signature area overlaps a previous signer on the signed copy.");
      }
      if (previousStampBox && signingBoxesOverlap_(signatureBox, previousStampBox)) {
        throw new Error("That signature area overlaps a previous stamp on the signed copy.");
      }
      if (stampBox && previousSignatureBox && signingBoxesOverlap_(stampBox, previousSignatureBox)) {
        throw new Error("That stamp area overlaps a previous signer on the signed copy.");
      }
      if (stampBox && previousStampBox && signingBoxesOverlap_(stampBox, previousStampBox)) {
        throw new Error("That stamp area overlaps a previous stamp on the signed copy.");
      }
    });

    const signatureImage = signedSheet.insertImage(signatureBlob, signedSignaturePosition.column, signedSignaturePosition.row);
    signatureImage.setWidth(220).setHeight(60);
    signedSheet.getRange(signaturePosition.row + 3, signaturePosition.column)
      .setValue("Signed by: " + safeSheetText_(user.name));
    signedSheet.getRange(signaturePosition.row + 4, signaturePosition.column)
      .setValue(new Date());
    if (stampPosition) {
      signedSheet.insertImage(stampBlob, signedStampPosition.column, signedStampPosition.row)
        .setWidth(80).setHeight(80);
    }
    log.appendRow([
      new Date(),
      safeSheetText_(user.name),
      user.email,
      user.department,
      String(category).toUpperCase(),
      String(sheetName),
      signaturePosition.address,
      stampPosition ? stampPosition.address : "",
      original.id,
    ]);
    SpreadsheetApp.flush();
    return {
      id: signedCopy.id,
      name: signedCopy.name,
      webViewLink: signedCopy.webViewLink,
      signedAt: new Date().toISOString(),
    };
  } finally {
    lock.releaseLock();
  }
}

function resolveDocumentationFolder(token, scope, customerName, fileNo) {
  requireSession_(token);
  if (!scope || !customerName || !fileNo) {
    throw new Error("Scope, client, and File No are required.");
  }
  return resolveShipmentFolder_(scope, customerName, fileNo);
}

function findChildFolder_(parentId, folderName) {
  const q = "'" + escapeDriveQuery_(parentId) + "' in parents and name = '" +
    escapeDriveQuery_(folderName) + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  const response = Drive.Files.list({
    q: q,
    fields: "files(id,name)",
    pageSize: 10,
    includeItemsFromAllDrives: true,
    supportsAllDrives: true,
  });
  return response.files && response.files.length ? response.files[0] : null;
}

function findOrCreateChildFolder_(parentId, folderName) {
  const existing = findChildFolder_(parentId, folderName);
  if (existing) return existing;
  return Drive.Files.create({
    name: folderName,
    mimeType: "application/vnd.google-apps.folder",
    parents: [parentId],
  }, null, {
    supportsAllDrives: true,
    fields: "id,name",
  });
}

function resolveShipmentFolder_(scope, customerName, fileNo) {
  const rootId = getConfiguredRoot_();
  const scopeFolder = findChildFolder_(rootId, scope);
  if (!scopeFolder) throw new Error("The Drive root has no scope folder named '" + scope + "'.");
  const customerFolder = findOrCreateChildFolder_(scopeFolder.id, customerName);
  const fileFolder = findOrCreateChildFolder_(customerFolder.id, fileNo);
  return {
    id: fileFolder.id,
    path: scopeFolder.name + " / " + customerFolder.name + " / " + fileFolder.name,
    scope: scopeFolder.name,
    customerName: customerFolder.name,
    fileNo: fileFolder.name,
  };
}

function decodeFile_(dataUrl, fileName, mimeType) {
  const match = String(dataUrl || "").match(/^data:([^;,]+)?;base64,([\s\S]+)$/);
  if (!match) throw new Error("The selected document is not a valid data URL.");
  const bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > DOCUMENT_MAX_BYTES) throw new Error("Documents must be 10 MB or smaller.");
  const actualMime = mimeType || match[1] || "application/octet-stream";
  if (actualMime !== "application/pdf" && actualMime.indexOf("image/") !== 0) {
    throw new Error("Only PDF and image documents can be uploaded.");
  }
  return Utilities.newBlob(bytes, actualMime, fileName);
}

function upsertDocumentRecord_(record, existingDocId) {
  const rows = readTable_("SHIPMENT_DOCS");
  if (existingDocId) {
    const existing = rows.find(function (row) {
      return row.docId === existingDocId || row.driveFileId === record.driveFileId;
    });
    if (existing) {
      updateCells_("SHIPMENT_DOCS", existing._sheetRow, record);
      return;
    }
  }
  appendCanonicalRow_("SHIPMENT_DOCS", record);
}

function uploadShipmentDocument(token, document) {
  const user = requireSession_(token).user;
  requireTableAccess_(user, "SHIPMENT_DOCS");
  requireTableWrite_(user, "SHIPMENT_DOCS");
  const scope = String(document.scope || "").trim();
  const customerName = String(document.customerName || "").trim();
  const fileNo = String(document.fileNo || "").trim();
  const docType = String(document.docType || "").trim();
  const fileName = String(document.fileName || "").trim();
  if (!scope || !customerName || !fileNo || !docType || !fileName) {
    throw new Error("Scope, client, file number, document type, and file name are required.");
  }
  const destination = resolveShipmentFolder_(scope, customerName, fileNo);
  const blob = decodeFile_(document.base64Data, fileName, document.mimeType);
  let driveFile;
  const existingId = String(document.existingDriveFileId || "");
  const metadata = {
    name: docType + "_" + fileName,
    appProperties: { dwlDocType: docType },
  };
  if (existingId) {
    const existing = getDriveItem_(existingId);
    requireWithinRoot_(existingId);
    if (!existing.parents || existing.parents.indexOf(destination.id) < 0) {
      throw new Error("The document is not inside the currently selected shipment folder.");
    }
    driveFile = Drive.Files.update(metadata, existingId, blob, {
      supportsAllDrives: true,
      fields: "id,name,mimeType,webViewLink,modifiedTime",
    });
  } else {
    metadata.parents = [destination.id];
    driveFile = Drive.Files.create(metadata, blob, {
      supportsAllDrives: true,
      fields: "id,name,mimeType,webViewLink,modifiedTime",
    });
  }
  const record = {
    docId: existingId || Utilities.getUuid(),
    driveFileId: driveFile.id,
    scope: scope,
    customerName: customerName,
    fileNo: fileNo,
    docType: docType,
    fileName: driveFile.name,
    mimeType: driveFile.mimeType || document.mimeType,
    folderPath: destination.path,
    uploadedBy: user.email,
    updatedAt: driveFile.modifiedTime || new Date().toISOString(),
  };
  upsertDocumentRecord_(record, existingId);
  return listDriveFiles(token, destination.id);
}

function getShipmentContext_(fileNo) {
  const register = registerRecordForFile_(fileNo);
  if (!register) throw new Error("File No '" + fileNo + "' was not found in the File Register.");
  if (!register.scope || !register.client) {
    throw new Error("Add the shipment scope and client to the File Register before attaching documents.");
  }
  return resolveShipmentFolder_(register.scope, register.client, register.fileNumber);
}

function uploadApprovalAttachment_(fileData, fileName, fileNo, typeName, userEmail) {
  if (!fileData || !fileName) return null;
  const destination = getShipmentContext_(fileNo);
  const blob = decodeFile_(fileData, typeName + "_" + fileName, "");
  const created = Drive.Files.create({ name: blob.getName(), parents: [destination.id] }, blob, {
    supportsAllDrives: true,
    fields: "id,name,mimeType,webViewLink",
  });
  upsertDocumentRecord_({
    docId: Utilities.getUuid(),
    driveFileId: created.id,
    scope: destination.scope,
    customerName: destination.customerName,
    fileNo: destination.fileNo,
    docType: typeName,
    fileName: created.name,
    mimeType: created.mimeType || "application/pdf",
    folderPath: destination.path,
    uploadedBy: userEmail,
    updatedAt: new Date().toISOString(),
  }, "");
  return created;
}

function attachSignedRequisition(token, requisitionNumber, fileData, fileName, uploadedBy) {
  const session = requireSession_(token);
  if (session.user.role !== "Admin" && session.user.department !== "Operations") {
    throw new Error("Only Operations or an administrator can attach a signed requisition.");
  }
  const row = readTable_("REQUISITION").find(function (item) {
    return item.requisitionNumber === requisitionNumber;
  });
  if (!row) throw new Error("Requisition " + requisitionNumber + " was not found.");
  const uploaded = uploadApprovalAttachment_(fileData, fileName, row.fileNo, "SIGNED REQUISITION", session.user.email);
  const updates = {
    signedCopyName: uploaded ? uploaded.name : "",
    signedCopyId: uploaded ? uploaded.id : "",
    signedCopyLink: uploaded ? uploaded.webViewLink : "",
    signedCopyMimeType: uploaded ? uploaded.mimeType : "",
    signedUploadedBy: uploadedBy || session.user.email,
    signedUploadedAt: new Date().toISOString(),
  };
  updateRowsByKey_("REQUISITION", "requisitionNumber", requisitionNumber, updates);
  return readTable_("REQUISITION");
}

function updateRequisitionFinanceDecision(token, requisitionNumber, decision) {
  const session = requireSession_(token);
  if (session.user.role !== "Admin" && session.user.department !== "Finance") {
    throw new Error("Only Finance or an administrator can approve requisitions.");
  }
  if (!["APPROVED", "DISAPPROVED"].includes(decision.decision)) {
    throw new Error("Choose APPROVED or DISAPPROVED.");
  }
  const row = readTable_("REQUISITION").find(function (item) {
    return item.requisitionNumber === requisitionNumber;
  });
  if (!row) throw new Error("Requisition " + requisitionNumber + " was not found.");
  const uploaded = uploadApprovalAttachment_(
    decision.fileDataUrl,
    decision.fileName,
    row.fileNo,
    "FINANCE DECISION",
    session.user.email,
  );
  const updates = {
    approvalStatus: decision.decision,
    approvalNote: decision.note || "",
    approvalBy: session.user.email,
    approvalAt: new Date().toISOString(),
  };
  if (uploaded) {
    updates.financeDocName = uploaded.name;
    updates.financeDocId = uploaded.id;
    updates.financeDocLink = uploaded.webViewLink || "";
    updates.financeDocMimeType = uploaded.mimeType || "";
  }
  updateRowsByKey_("REQUISITION", "requisitionNumber", requisitionNumber, updates);
  return readTable_("REQUISITION");
}
