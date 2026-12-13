const STORAGE_KEY = "dwl_local_test_data_v1";
const TABLE_KEYS = [
  "FILE_REGISTER",
  "REQUISITION",
  "COSTING",
  "CRM_CLIENTS",
  "SHIPMENT_DOCS",
];
const CURRENCIES = ["USD", "RWF", "AED", "EUR", "TSH", "QAR"];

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
    TABLE_KEYS.some((key) => !Array.isArray(data[key]))
  ) {
    throw new Error("Local test data has an unexpected format. Clear it before continuing.");
  }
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

function findRegister(data, fileNo) {
  return data.FILE_REGISTER.find((row) => sameKey(row.fileNumber, fileNo));
}

function linkRegisterFields(tableKey, record, register) {
  if (!register) return record;
  if (tableKey === "REQUISITION") {
    return {
      ...record,
      fileNo: register.fileNumber,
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
        ? { ...row, fileNo: register.fileNumber, awb: register.bookingAwb || "", container: register.container || "" }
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
  Object.assign(row, {
    approvalStatus: decision.decision,
    approvalNote: decision.note || "",
    approvalBy: decision.decidedBy || "Local Test User",
    approvalAt: new Date().toISOString(),
  });
  writeTestData(data);
  return data.REQUISITION;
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
        container: "TESTU100001", description: "Synthetic inland transport test",
        quantity: "1", amountUsd: "850", amountRwf: "", approvalStatus: "PENDING",
      }),
      withRowId("REQUISITION", {
        date: today, requisitionNumber: "TEST-REQ-002", department: "OPERATIONS",
        category: "INSURANCE", fileNo: "TEST-EXP-002", awb: "TST/2026/002",
        container: "TESTU100002", description: "Synthetic cargo insurance test",
        quantity: "1", amountUsd: "", amountRwf: "480000", approvalStatus: "APPROVED",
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
        folderPath: "LOCAL TEST DATA ONLY",
        uploadedBy: "Local Test User",
        updatedAt: new Date().toISOString(),
      },
    ],
  };
}

export function getLocalTestDataSummary() {
  const data = readTestData();
  return {
    total: TABLE_KEYS.reduce((total, key) => total + data[key].length, 0),
    byTable: Object.fromEntries(TABLE_KEYS.map((key) => [key, data[key].length])),
  };
}
