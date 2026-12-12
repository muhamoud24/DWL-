// src/config/permissionsAndSchema.js

export const DEPARTMENTS = ["Sales", "Operations", "Finance", "Clearing"];

export const REGISTER_CURRENCIES = ["USD", "RWF", "AED", "EUR", "TSH", "QAR"];
export const STANDARD_CURRENCIES = ["USD", "RWF"];

export const DEPARTMENT_CONFIG = {
  Operations: {
    label: "Operations",
    hasCrm: true,
    crmTitle: "Operations Client & Partner CRM",
    sheets: ["FILE_REGISTER", "REQUISITION", "COSTING"],
    editableSheets: ["FILE_REGISTER", "REQUISITION", "COSTING"],
  },
  Sales: {
    label: "Sales",
    hasCrm: true,
    crmTitle: "Sales Pipeline & Client CRM",
    sheets: ["FILE_REGISTER"],
    editableSheets: ["FILE_REGISTER"],
  },
  Finance: {
    label: "Finance",
    hasCrm: true,
    crmTitle: "Client Billing & Credit CRM",
    sheets: ["COSTING", "REQUISITION"],
    editableSheets: ["COSTING", "REQUISITION"],
  },
  Clearing: {
    label: "Clearing",
    hasCrm: false,
    crmTitle: null,
    sheets: ["FILE_REGISTER"],
    editableSheets: [],
  },
};

export function isAdminUser(currentUser) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  return currentUser?.role === "Admin" || userDept === "All";
}

export function canEditSheet(currentUser, activeDepartment, sheetKey) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  if (isAdminUser(currentUser) || userDept === "Operations") {
    return true;
  }
  if (userDept !== activeDepartment) return false;
  return (DEPARTMENT_CONFIG[activeDepartment]?.editableSheets || []).includes(
    sheetKey,
  );
}

export function canEditCrm(currentUser, activeDepartment) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  if (isAdminUser(currentUser) || userDept === "Operations") {
    return true;
  }
  return userDept === activeDepartment;
}

// Requisition Workflow Role Helpers
export function canUploadSignedRequisition(currentUser) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  const role = currentUser?.role || "";
  return (
    isAdminUser(currentUser) ||
    userDept === "Operations" ||
    role === "Operations Manager"
  );
}

export function canApproveRequisition(currentUser) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  return isAdminUser(currentUser) || userDept === "Finance";
}

export const CRM_SCHEMA = {
  fields: [
    {
      key: "clientCode",
      label: "CLIENT CODE",
      required: true,
      placeholder: "e.g. CL-001",
    },
    {
      key: "companyName",
      label: "COMPANY / CLIENT NAME",
      required: true,
      placeholder: "e.g. BROWNS PLANTATIONS RWANDA LTD",
    },
    {
      key: "contactPerson",
      label: "CONTACT PERSON",
      required: true,
      placeholder: "Full Name",
    },
    { key: "phone", label: "PHONE", placeholder: "+250 78..." },
    {
      key: "email",
      label: "EMAIL",
      type: "email",
      placeholder: "client@company.com",
    },
    { key: "tinNumber", label: "TIN / TAX ID", placeholder: "RRA TIN" },
    {
      key: "pipelineStage",
      label: "STAGE / STATUS",
      type: "select",
      options: [
        "LEAD",
        "QUOTE SENT",
        "ACTIVE CLIENT",
        "VIP ACCOUNT",
        "ON HOLD",
      ],
    },
    {
      key: "creditTerms",
      label: "PAYMENT TERMS",
      type: "select",
      options: ["PREPAID / COD", "NET 15 DAYS", "NET 30 DAYS", "NET 45 DAYS"],
    },
    {
      key: "accountOwner",
      label: "ACCOUNT OWNER (SALES)",
      placeholder: "Assigned Rep",
    },
    {
      key: "notes",
      label: "NOTES / ROUTE PREFERENCE",
      placeholder: "e.g. Mombasa - Kigali Tea Exports",
    },
  ],
};

export const SHEETS_SCHEMA = {
  FILE_REGISTER: {
    key: "FILE_REGISTER",
    title: "File Register 2026",
    driveFileName: "FILE REGISTER 2026",
    tabName: "REGISTER",
    relationalKeyField: "fileNumber",
    fields: [
      {
        key: "fileNumber",
        label: "FILE NUMBER",
        required: true,
        placeholder: "e.g. E70010126",
      },
      {
        key: "client",
        label: "CLIENT",
        required: true,
        placeholder: "e.g. BROWNS PLANTATIONS RWANDA LTD",
      },
      { key: "container", label: "CONTAINER", placeholder: "e.g. CSNU7533995" },
      {
        key: "shippingLine",
        label: "SHIPPING LINE",
        placeholder: "e.g. MAERSK / N/A",
      },
      {
        key: "ft",
        label: "FT",
        type: "select",
        options: ["20'", "40'", "40'HC", "LCL", "AIR", "N/A"],
      },
      { key: "bookingAwb", label: "BOOKING/AWB", placeholder: "e.g. 002/2026" },
      { key: "date", label: "DATE", type: "date", required: true },
      { key: "abRef", label: "AB", placeholder: "e.g. BLACK" },
      {
        key: "services",
        label: "SERVICES",
        type: "select",
        options: ["EXPORT", "IMPORT", "TRANSIT", "LOCAL"],
      },
      { key: "scope", label: "SCOPE", placeholder: "e.g. IHE" },
      { key: "borders", label: "BORDERS", placeholder: "e.g. RUSUMO / GATUNA" },
      { key: "pol", label: "POL", placeholder: "e.g. KIBEHO" },
      { key: "pod", label: "POD", placeholder: "e.g. MOMBASA" },
      {
        key: "clearingAgency",
        label: "Clearing Agency",
        placeholder: "e.g. DIAMOND",
      },
      {
        key: "grossWeight",
        label: "GROSS WEIGHT",
        type: "number",
        placeholder: "e.g. 26490.0",
      },
    ],
    tableColumns: [
      { key: "fileNumber", label: "FILE NUMBER" },
      { key: "client", label: "CLIENT" },
      { key: "container", label: "CONTAINER" },
      { key: "shippingLine", label: "SHIPPING LINE" },
      { key: "ft", label: "FT" },
      { key: "bookingAwb", label: "BOOKING/AWB" },
      { key: "date", label: "DATE" },
      { key: "abRef", label: "AB" },
      { key: "services", label: "SERVICES" },
      { key: "scope", label: "SCOPE" },
      { key: "borders", label: "BORDERS" },
      { key: "pol", label: "POL" },
      { key: "pod", label: "POD" },
      { key: "clearingAgency", label: "Clearing Agency" },
      { key: "grossWeight", label: "GROSS WEIGHT" },
      { key: "USD", label: "CARGO (USD)" },
      { key: "RWF", label: "CARGO (RWF)" },
      { key: "AED", label: "CARGO (AED)" },
      { key: "EUR", label: "CARGO (EUR)" },
      { key: "TSH", label: "CARGO (TSH)" },
      { key: "QAR", label: "CARGO (QAR)" },
    ],
  },

  REQUISITION: {
    key: "REQUISITION",
    title: "Requisition Sheet",
    driveFileName: "REQUISITIONS 2026",
    tabName: "REQUISITIONS",
    relationalKeyField: "fileNo",
    fields: [
      { key: "date", label: "DATE", type: "date", required: true },
      {
        key: "requisitionNumber",
        label: "REF NO / REQUISITION NO",
        required: true,
        placeholder: "e.g. DRQ-1005-O-05/26",
      },
      {
        key: "department",
        label: "DEPARTMENT",
        type: "select",
        options: ["OPERATIONS", "SALES", "FINANCE", "CLEARING"],
      },
      {
        key: "category",
        label: "CATEGORY",
        type: "select",
        required: true,
        options: [
          "INSURANCE",
          "TRANSPORT",
          "CUSTOMS / BORDER",
          "PORT CHARGES",
          "HANDLING",
          "OFFICE / ADMIN",
          "OTHER",
        ],
      },
      {
        key: "fileNo",
        label: "FILE NO",
        required: true,
        placeholder: "e.g. E70890526 (BPL)",
      },
      { key: "awb", label: "BL / AWB", placeholder: "e.g. 032/2026" },
      {
        key: "container",
        label: "CONTAINER NO",
        placeholder: "e.g. SUDU8529174",
      },
      { key: "truck", label: "TRUCK NO", placeholder: "e.g. RAD910K/RL8083" },
      {
        key: "description",
        label: "DESCRIPTION / SERVICE",
        required: true,
        placeholder: "e.g. PAYMENT ON GIT INSURANCE TO MUA",
      },
      { key: "quantity", label: "QUANTITY", type: "number", placeholder: "1" },
      {
        key: "momoCode",
        label: "MOMO CODE / PAYEE",
        placeholder: "e.g. 004466 MUA INSURANCE RWANDA LTD",
      },
    ],
    tableColumns: [
      { key: "date", label: "DATE" },
      { key: "requisitionNumber", label: "REF NO" },
      { key: "department", label: "DEPARTMENT" },
      { key: "category", label: "CATEGORY" },
      { key: "fileNo", label: "FILE NO" },
      { key: "awb", label: "BL/AWB" },
      { key: "container", label: "CONTAINER NO" },
      { key: "truck", label: "TRUCK NO" },
      { key: "description", label: "DESCRIPTION/SERVICE" },
      { key: "quantity", label: "QTY" },
      { key: "amountUsd", label: "AMOUNT/USD" },
      { key: "amountRwf", label: "AMOUNT/RWF" },
      { key: "momoCode", label: "MOMO CODE" },
    ],
  },

  COSTING: {
    key: "COSTING",
    title: "Costing Sheet",
    driveFileName: "COSTING 2026",
    tabName: "COSTING",
    relationalKeyField: "fileReference",
    fields: [
      {
        key: "customer",
        label: "CUSTOMER",
        required: true,
        placeholder: "e.g. BROWNS PLANTATIONS RWANDA LTD",
      },
      {
        key: "salesContact",
        label: "SALES CONTACT",
        placeholder: "Sales rep name",
      },
      { key: "date", label: "DATE", type: "date", required: true },
      {
        key: "generalService",
        label: "GENERAL SERVICE",
        placeholder: "e.g. EXPORT CLEARANCE & TRANSPORT",
      },
      {
        key: "fileReference",
        label: "FILE REFERENCE",
        required: true,
        placeholder: "e.g. E70010126",
      },
      { key: "blNoRef", label: "BL NO/REF", placeholder: "e.g. 002/2026" },
      {
        key: "containerNos",
        label: "CONTAINER NOs",
        placeholder: "e.g. CSNU7533995",
      },
      {
        key: "costService",
        label: "COST (SERVICE)",
        placeholder: "e.g. Trucking / Customs / Handling",
      },
      {
        key: "supplier",
        label: "SUPPLIER",
        placeholder: "Vendor / Transporter name",
      },
      {
        key: "costVatAmount",
        label: "VAT AMOUNT (ON COST)",
        type: "number",
        placeholder: "0.00",
      },
      {
        key: "invoiceNo",
        label: "INVOICE NO",
        placeholder: "e.g. INV-2026-014",
      },
      {
        key: "profit",
        label: "PROFIT",
        type: "number",
        placeholder: "Net Profit",
      },
    ],
    tableColumns: [
      { key: "customer", label: "CUSTOMER" },
      { key: "salesContact", label: "SALES CONTACT" },
      { key: "date", label: "DATE" },
      { key: "generalService", label: "GENERAL SERVICE" },
      { key: "fileReference", label: "FILE REFERENCE" },
      { key: "blNoRef", label: "BL NO/REF" },
      { key: "containerNos", label: "CONTAINER NOs" },
      { key: "costService", label: "COST(SERVICE)" },
      { key: "supplier", label: "SUPPLIER" },
      { key: "actualCostUsd", label: "ACTUAL COSTS (USD)" },
      { key: "actualCostRwf", label: "ACTUAL COSTS (RWF)" },
      { key: "costVatAmount", label: "VAT AMOUNT" },
      { key: "invoiceNo", label: "INVOICE NO" },
      { key: "refundUsd", label: "REFUND (USD)" },
      { key: "refundRwf", label: "REFUND (RWF)" },
      { key: "incomeUsd", label: "INCOME (USD)" },
      { key: "incomeRwf", label: "INCOME (RWF)" },
      { key: "incomeVatUsd", label: "VAT AMOUNT (USD)" },
      { key: "incomeVatRwf", label: "VAT AMOUNT (RWF)" },
      { key: "profit", label: "PROFIT" },
    ],
  },
};
