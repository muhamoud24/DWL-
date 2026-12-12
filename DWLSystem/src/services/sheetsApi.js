// src/services/sheetsApi.js
import { REGISTER_CURRENCIES } from "../config/permissionsAndSchema";

const STORAGE_KEY = "dwl_master_sheets_v4";

const SEED_DB = {
  CRM_CLIENTS: [
    {
      clientCode: "CL-001",
      companyName: "BROWNS PLANTATIONS RWANDA LTD",
      contactPerson: "Operations Desk",
      phone: "+250 788 000 111",
      email: "logistics@brownsplantations.rw",
      tinNumber: "100293847",
      pipelineStage: "VIP ACCOUNT",
      creditTerms: "NET 30 DAYS",
      accountOwner: "Sales Team",
      notes: "Regular 40' export shipments via Rusumo -> Mombasa",
    },
  ],
  FILE_REGISTER: [
    {
      fileNumber: "E70010126",
      client: "BROWNS PLANTATIONS RWANDA LTD",
      container: "CSNU7533995",
      shippingLine: "N/A",
      ft: "40'",
      bookingAwb: "002/2026",
      date: "2026-01-05",
      abRef: "BLACK",
      services: "EXPORT",
      scope: "IHE",
      borders: "RUSUMO",
      pol: "KIBEHO",
      pod: "MOMBASA",
      clearingAgency: "DIAMOND",
      grossWeight: "26490.0",
      USD: "49960",
      RWF: "",
      AED: "",
      EUR: "",
      TSH: "",
      QAR: "",
    },
  ],
  REQUISITION: [],
  COSTING: [],
};

function readDb() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DB));
    return SEED_DB;
  }
  return JSON.parse(raw);
}

function writeDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export async function fetchAllTables() {
  return readDb();
}

export async function fetchSheetRows(tableKey) {
  const db = readDb();
  return db[tableKey] || [];
}

// Appends directly to the end of the sheet register (just like a real Google Sheet row append)
export async function insertSheetRow(tableKey, formData) {
  const db = readDb();
  let formattedRow = {
    ...formData,
    rowId: `${tableKey}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };

  if (tableKey === "FILE_REGISTER") {
    REGISTER_CURRENCIES.forEach((curr) => {
      formattedRow[curr] = formData.cargoCurrency === curr ? formData.cargoValue || "" : "";
    });
  }

  if (tableKey === "REQUISITION") {
    formattedRow.amountUsd = formData.reqCurrency === "USD" ? formData.reqAmount || "" : "";
    formattedRow.amountRwf = formData.reqCurrency === "RWF" ? formData.reqAmount || "" : "";
    formattedRow.approvalStatus = "PENDING";
  }

  if (tableKey === "COSTING") {
    formattedRow.actualCostUsd = formData.actualCostCurrency === "USD" ? formData.actualCostAmount || "" : "";
    formattedRow.actualCostRwf = formData.actualCostCurrency === "RWF" ? formData.actualCostAmount || "" : "";
    formattedRow.refundUsd = formData.refundCurrency === "USD" ? formData.refundAmount || "" : "";
    formattedRow.refundRwf = formData.refundCurrency === "RWF" ? formData.refundAmount || "" : "";
    formattedRow.incomeUsd = formData.incomeCurrency === "USD" ? formData.incomeAmount || "" : "";
    formattedRow.incomeRwf = formData.incomeCurrency === "RWF" ? formData.incomeAmount || "" : "";
    formattedRow.incomeVatUsd = formData.incomeVatCurrency === "USD" ? formData.incomeVatAmount || "" : "";
    formattedRow.incomeVatRwf = formData.incomeVatCurrency === "RWF" ? formData.incomeVatAmount || "" : "";
  }

  if (!db[tableKey]) db[tableKey] = [];
  db[tableKey].push(formattedRow);
  writeDb(db);
  return formattedRow;
}

// Operations / Operations Manager / Admin: Attach signed paper copy
export async function attachSignedRequisition(requisitionNumber, fileDataUrl, fileName, uploadedBy) {
  const db = readDb();
  if (!db.REQUISITION) return [];

  db.REQUISITION = db.REQUISITION.map((row) => {
    if (row.requisitionNumber === requisitionNumber) {
      return {
        ...row,
        signedCopyDataUrl: fileDataUrl,
        signedCopyName: fileName,
        signedUploadedBy: uploadedBy || "Operations",
        signedUploadedAt: new Date().toLocaleDateString(),
      };
    }
    return row;
  });

  writeDb(db);
  return db.REQUISITION;
}

// Finance (and Admin): Approve or Disapprove and attach decision document
export async function updateRequisitionFinanceDecision(
  requisitionNumber,
  { decision, note, fileDataUrl, fileName, decidedBy }
) {
  const db = readDb();
  if (!db.REQUISITION) return [];

  db.REQUISITION = db.REQUISITION.map((row) => {
    if (row.requisitionNumber === requisitionNumber) {
      return {
        ...row,
        approvalStatus: decision, // "APPROVED" | "DISAPPROVED"
        approvalNote: note || "",
        approvalBy: decidedBy || "Finance",
        approvalAt: new Date().toLocaleDateString(),
        financeDocDataUrl: fileDataUrl || row.financeDocDataUrl || "",
        financeDocName: fileName || row.financeDocName || "",
      };
    }
    return row;
  });

  writeDb(db);
  return db.REQUISITION;
}

export async function lookupByFileKey(fileKey) {
  const key = (fileKey || "").trim().toUpperCase();
  const db = readDb();

  return {
    fileKey: key,
    register: (db.FILE_REGISTER || []).filter((r) => (r.fileNumber || "").toUpperCase() === key),
    requisitions: (db.REQUISITION || []).filter((r) => (r.fileNo || "").toUpperCase() === key),
    costing: (db.COSTING || []).filter((r) => (r.fileReference || "").toUpperCase() === key),
  };
}