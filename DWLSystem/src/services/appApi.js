import {
  createSampleTestData,
  getLocalTestData,
  getLocalTestDataSummary,
  insertLocalTestRow,
  saveLocalTestData,
  updateLocalFinanceDecision,
  updateLocalTestRows,
} from "./localTestData";

let sessionToken = "";

const PREVIEW_USER = {
  name: "Local UI Preview",
  email: "preview@example.invalid",
  role: "Admin",
  department: "All",
  active: true,
};

const EMPTY_TABLES = {
  FILE_REGISTER: [],
  REQUISITION: [],
  COSTING: [],
  CRM_CLIENTS: [],
  SHIPMENT_DOCS: [],
};

export function isLocalPreviewMode() {
  return (
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname) &&
    ["admin", "test"].includes(new URLSearchParams(window.location.search).get("preview"))
  );
}

export function isLocalTestMode() {
  return (
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get("preview") === "test"
  );
}

function invokeLocalTestMethod(method, args) {
  switch (method) {
    case "getAppStatus":
      return {
        googleEmail: PREVIEW_USER.email,
        adminExists: true,
        configured: true,
        previewMode: true,
        testDataMode: true,
      };
    case "getSession":
      return PREVIEW_USER;
    case "listUsers":
      return [PREVIEW_USER];
    case "getStorageConfiguration":
      return { rootFolderId: "", rootFolderName: "", tables: {} };
    case "fetchAllTables":
      return getLocalTestData();
    case "fetchSheetRows":
      return getLocalTestData()[args[0]] || [];
    case "insertSheetRow":
      return insertLocalTestRow(args[0], args[1]);
    case "updateSheetRowByKey":
      return updateLocalTestRows(args[0], args[1], args[2], args[3]);
    case "updateRequisitionFinanceDecision":
      return updateLocalFinanceDecision(args[0], args[1]);
    case "lookupByFileKey": {
      const fileKey = String(args[0] || "").trim().toUpperCase();
      const data = getLocalTestData();
      return {
        fileKey,
        register: data.FILE_REGISTER.filter((row) => String(row.fileNumber || "").toUpperCase() === fileKey),
        requisitions: data.REQUISITION.filter((row) => String(row.fileNo || "").toUpperCase() === fileKey),
        costing: data.COSTING.filter((row) => String(row.fileReference || "").toUpperCase() === fileKey),
      };
    }
    case "searchDriveItems":
    case "listSpreadsheetTabs":
    case "listDocumentationScopes":
    case "listDriveFolders":
    case "listDriveFiles":
      return [];
    case "getMySigningAssets":
      return { signatureDataUrl: "", stampDataUrl: "" };
    case "getSigningDocumentInfo":
      return { tabs: [], signedCopy: null };
    case "logout":
      return true;
    default:
      throw new Error(
        "This action needs Google Sheets or Drive and is unavailable in local test mode.",
      );
  }
}

export function resetLocalTestData() {
  if (!isLocalTestMode()) {
    throw new Error("Sample data can only be loaded in local test mode.");
  }
  saveLocalTestData(createSampleTestData());
}

export function clearLocalTestData() {
  if (!isLocalTestMode()) {
    throw new Error("Test data can only be cleared in local test mode.");
  }
  saveLocalTestData({
    FILE_REGISTER: [],
    REQUISITION: [],
    COSTING: [],
    CRM_CLIENTS: [],
    SHIPMENT_DOCS: [],
  });
}

export function getLocalTestSummary() {
  if (!isLocalTestMode()) {
    throw new Error("Test data is only available in local test mode.");
  }
  return getLocalTestDataSummary();
}

const authenticatedMethods = new Set([
  "getSession",
  "logout",
  "listUsers",
  "adminCreateUser",
  "adminResetPassword",
  "adminSetUserDepartment",
  "adminSetUserActive",
  "getStorageConfiguration",
  "searchDriveItems",
  "listSpreadsheetTabs",
  "saveStorageConfiguration",
  "fetchAllTables",
  "fetchSheetRows",
  "insertSheetRow",
  "updateSheetRowByKey",
  "attachSignedRequisition",
  "updateRequisitionFinanceDecision",
  "lookupByFileKey",
  "listDocumentationScopes",
  "listDriveFolders",
  "listDriveFiles",
  "resolveDocumentationFolder",
  "uploadShipmentDocument",
  "getMySigningAssets",
  "saveMySigningAsset",
  "removeMySigningAsset",
  "setGoogleSheetSigningCategory",
  "getSigningDocumentInfo",
  "signGoogleSheet",
]);

function invoke(method, ...args) {
  if (isLocalTestMode()) {
    try {
      return Promise.resolve(invokeLocalTestMethod(method, args));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  if (import.meta.env.DEV && isLocalPreviewMode()) {
    if (method === "getAppStatus") {
      return Promise.resolve({
        googleEmail: PREVIEW_USER.email,
        adminExists: true,
        configured: true,
        previewMode: true,
      });
    }
    if (method === "getSession") return Promise.resolve(PREVIEW_USER);
    if (method === "listUsers") return Promise.resolve([PREVIEW_USER]);
    if (method === "getStorageConfiguration") {
      return Promise.resolve({ rootFolderId: "", rootFolderName: "", tables: {} });
    }
    if (method === "fetchAllTables") return Promise.resolve(EMPTY_TABLES);
    if (method === "fetchSheetRows") {
      return Promise.resolve(EMPTY_TABLES[args[0]] || []);
    }
    if (method === "lookupByFileKey") {
      return Promise.resolve({
        fileKey: String(args[0] || "").trim().toUpperCase(),
        register: [],
        requisitions: [],
        costing: [],
      });
    }
    if (method === "getMySigningAssets") {
      return Promise.resolve({ signatureDataUrl: "", stampDataUrl: "" });
    }
    if (method === "getSigningDocumentInfo") {
      return Promise.resolve({ tabs: [], signedCopy: null });
    }
    if (["searchDriveItems", "listSpreadsheetTabs", "listDocumentationScopes", "listDriveFolders", "listDriveFiles"].includes(method)) {
      return Promise.resolve([]);
    }
    if (method === "logout") return Promise.resolve(true);
    return Promise.reject(
      new Error("Local UI preview is read-only; no changes were sent or saved."),
    );
  }

  const runner = globalThis.google?.script?.run;
  if (!runner) {
    return Promise.reject(
      new Error(
        "This app must be opened from its deployed Google Apps Script URL. Local browser storage is disabled.",
      ),
    );
  }

  return new Promise((resolve, reject) => {
    const request = runner
      .withSuccessHandler(resolve)
      .withFailureHandler((error) => {
        reject(new Error(error?.message || "The Google Apps Script request failed."));
      });
    request[method](...args);
  });
}

function invokeAuthenticated(method, ...args) {
  if (import.meta.env.DEV && isLocalPreviewMode()) return invoke(method, ...args);
  if (!sessionToken) {
    return Promise.reject(new Error("Your session has expired. Please sign in again."));
  }
  return invoke(method, sessionToken, ...args);
}

export function setAppSession(token) {
  sessionToken = token || "";
}

export function getAppStatus() {
  return invoke("getAppStatus");
}

export function getSession(token) {
  return invoke("getSession", token);
}

export function getLoginChallenge(email) {
  return invoke("getLoginChallenge", email);
}

export function login(email, passwordHash) {
  return invoke("login", email, passwordHash);
}

export function bootstrapAdmin(payload) {
  return invoke("bootstrapAdmin", payload);
}

export async function logout() {
  if (!sessionToken) return;
  try {
    await invokeAuthenticated("logout");
  } finally {
    setAppSession("");
  }
}

export function listUsers() {
  return invokeAuthenticated("listUsers");
}

export function adminCreateUser(payload) {
  return invokeAuthenticated("adminCreateUser", payload);
}

export function adminResetPassword(email, passwordVerifier) {
  return invokeAuthenticated("adminResetPassword", email, passwordVerifier);
}

export function adminSetUserDepartment(email, department) {
  return invokeAuthenticated("adminSetUserDepartment", email, department);
}

export function adminSetUserActive(email, active) {
  return invokeAuthenticated("adminSetUserActive", email, active);
}

export function getStorageConfiguration() {
  return invokeAuthenticated("getStorageConfiguration");
}

export function searchDriveItems(query, itemType) {
  return invokeAuthenticated("searchDriveItems", query, itemType);
}

export function listSpreadsheetTabs(spreadsheetId) {
  return invokeAuthenticated("listSpreadsheetTabs", spreadsheetId);
}

export function saveStorageConfiguration(configuration) {
  return invokeAuthenticated("saveStorageConfiguration", configuration);
}

export function fetchAllTables() {
  return invokeAuthenticated("fetchAllTables");
}

export function fetchSheetRows(tableKey) {
  return invokeAuthenticated("fetchSheetRows", tableKey);
}

export function insertSheetRow(tableKey, formData) {
  return invokeAuthenticated("insertSheetRow", tableKey, formData);
}

export function updateSheetRowByKey(tableKey, keyField, keyValue, updates) {
  return invokeAuthenticated(
    "updateSheetRowByKey",
    tableKey,
    keyField,
    keyValue,
    updates,
  );
}

export function attachSignedRequisition(requisitionNumber, fileData, fileName, uploadedBy) {
  return invokeAuthenticated(
    "attachSignedRequisition",
    requisitionNumber,
    fileData,
    fileName,
    uploadedBy,
  );
}

export function updateRequisitionFinanceDecision(requisitionNumber, decision) {
  return invokeAuthenticated(
    "updateRequisitionFinanceDecision",
    requisitionNumber,
    decision,
  );
}

export function lookupByFileKey(fileKey) {
  return invokeAuthenticated("lookupByFileKey", fileKey);
}

export function listDocumentationScopes() {
  return invokeAuthenticated("listDocumentationScopes");
}

export function listDriveFolders(parentFolderId) {
  return invokeAuthenticated("listDriveFolders", parentFolderId);
}

export function listDriveFiles(parentFolderId) {
  return invokeAuthenticated("listDriveFiles", parentFolderId);
}

export function resolveDocumentationFolder(scope, customerName, fileNo) {
  return invokeAuthenticated("resolveDocumentationFolder", scope, customerName, fileNo);
}

export function uploadShipmentDocument(document) {
  return invokeAuthenticated("uploadShipmentDocument", document);
}

export function getMySigningAssets() {
  return invokeAuthenticated("getMySigningAssets");
}

export function saveMySigningAsset(assetType, dataUrl) {
  return invokeAuthenticated("saveMySigningAsset", assetType, dataUrl);
}

export function removeMySigningAsset(assetType) {
  return invokeAuthenticated("removeMySigningAsset", assetType);
}

export function setGoogleSheetSigningCategory(spreadsheetId, category) {
  return invokeAuthenticated("setGoogleSheetSigningCategory", spreadsheetId, category);
}

export function getSigningDocumentInfo(spreadsheetId) {
  return invokeAuthenticated("getSigningDocumentInfo", spreadsheetId);
}

export function signGoogleSheet(spreadsheetId, sheetName, signatureCell, stampCell) {
  return invokeAuthenticated(
    "signGoogleSheet",
    spreadsheetId,
    sheetName,
    signatureCell,
    stampCell,
  );
}

export function getSessionToken() {
  return sessionToken;
}

export function isAuthenticatedMethod(method) {
  return authenticatedMethods.has(method);
}
