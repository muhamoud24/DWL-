export const DEPARTMENTS = ["Sales", "Operations", "Finance", "Clearing"];
export const SIGNING_CATEGORIES = [
  { key: "REQUISITION", label: "Requisition" },
  { key: "COSTING", label: "Costing" },
  { key: "SHIPMENT", label: "Shipment document" },
  { key: "OTHER", label: "Other document" },
];
const SIGNING_DEPARTMENTS = {
  REQUISITION: ["Operations", "Finance"],
  COSTING: ["Operations", "Finance"],
  SHIPMENT: DEPARTMENTS,
  OTHER: DEPARTMENTS,
};
export const REGISTER_CURRENCIES = ["USD", "RWF", "AED", "EUR", "TSH", "QAR"];
export const STANDARD_CURRENCIES = ["USD", "RWF"];
export const REQUISITION_CATEGORIES = [
  "INSURANCE",
  "TRANSPORT",
  "CUSTOMS / BORDER",
  "PORT CHARGES",
  "HANDLING",
  "OFFICE / ADMIN",
  "OTHER",
];

export function getAllowedSigningCategories(currentUser, activeDepartment) {
  if (currentUser?.role === "Admin") return SIGNING_CATEGORIES;
  const department = currentUser?.selectedDepartment || currentUser?.department || activeDepartment;
  return SIGNING_CATEGORIES.filter((category) =>
    SIGNING_DEPARTMENTS[category.key].includes(department),
  );
}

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
  if (isAdminUser(currentUser)) return true;
  if (userDept !== activeDepartment) return false;
  return (DEPARTMENT_CONFIG[activeDepartment]?.editableSheets || []).includes(
    sheetKey,
  );
}

export function canEditCrm(currentUser, activeDepartment) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  return isAdminUser(currentUser) || userDept === activeDepartment;
}

export function canUploadSignedRequisition(currentUser) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  return (
    isAdminUser(currentUser) ||
    userDept === "Operations" ||
    currentUser?.role === "Operations Manager"
  );
}

export function canApproveRequisition(currentUser) {
  const userDept = currentUser?.selectedDepartment || currentUser?.department;
  return isAdminUser(currentUser) || userDept === "Finance";
}

export const DOCUMENTATION_SCOPES = ["Air", "CHB", "IHE", "IHI", "TBL"];

export const REQUIRED_DOCS_BY_SCOPE = {
  AIR: [
    "AWB (Air Waybill)",
    "Commercial Invoice",
    "Packing List",
    "Customs Declaration",
    "Insurance Certificate",
  ],
  CHB: [
    "Bill of Lading (BL)",
    "Commercial Invoice",
    "Packing List",
    "RRA Customs Entry",
    "Tax Clearance / Receipt",
  ],
  IHE: [
    "Export Entry",
    "Commercial Invoice",
    "Packing List",
    "Certificate of Origin",
    "GIT Insurance",
  ],
  IHI: [
    "Bill of Lading (BL)",
    "Commercial Invoice",
    "Packing List",
    "Import Declaration",
    "Delivery Order",
  ],
  TBL: [
    "Road Consignment Note (CMR)",
    "Transit Bond (T1)",
    "Commercial Invoice",
    "Packing List",
    "Border Exit Note",
  ],
  DEFAULT: [
    "Commercial Invoice",
    "Packing List",
    "Transport Document (BL/AWB)",
    "Customs Declaration",
  ],
};

export function getRequiredDocsForScope(scope) {
  const scopes = normalizeDocumentationScopes(scope);
  const scopeKeys = scopes.length ? scopes : ["DEFAULT"];
  return [
    ...new Set(
      scopeKeys.flatMap(
        (key) => REQUIRED_DOCS_BY_SCOPE[key] || REQUIRED_DOCS_BY_SCOPE.DEFAULT,
      ),
    ),
  ];
}

export function normalizeDocumentationScopes(scopes) {
  const values = Array.isArray(scopes)
    ? scopes
    : String(scopes || "").split(/[,;|]/);
  return [...new Set(
    values
      .map((scope) => String(scope || "").trim().toUpperCase())
      .filter(Boolean),
  )];
}

export const CRM_PIPELINE_STAGES = [
  "NEW LEAD",
  "QUALIFIED",
  "QUOTE SENT",
  "NEGOTIATION",
  "WON / ACTIVE",
  "LOST / ON HOLD",
];

export function normalizePipelineStage(stage) {
  const value = (stage || "").trim().toUpperCase();
  if (value === "LEAD") return "NEW LEAD";
  if (["ACTIVE CLIENT", "VIP ACCOUNT"].includes(value)) return "WON / ACTIVE";
  if (value === "ON HOLD") return "LOST / ON HOLD";
  return CRM_PIPELINE_STAGES.includes(value) ? value : "NEW LEAD";
}

export const SHEETS_SCHEMA = {
  FILE_REGISTER: {
    key: "FILE_REGISTER",
    title: "File Register 2026",
    driveFileName: "FILE REGISTER 2026",
    tabName: "REGISTER",
    relationalKeyField: "fileNumber",
    fields: [
      { key: "fileNumber", label: "FILE NUMBER", required: true, placeholder: "e.g. E70010126" },
      { key: "client", label: "CLIENT", required: true, placeholder: "e.g. BROWNS PLANTATIONS RWANDA LTD" },
      { key: "container", label: "CONTAINER", placeholder: "e.g. CSNU7533995" },
      { key: "shippingLine", label: "SHIPPING LINE", placeholder: "e.g. MAERSK / N/A" },
      { key: "ft", label: "FT", type: "select", options: ["20'", "40'", "40'HC", "LCL", "AIR", "N/A"] },
      { key: "bookingAwb", label: "BOOKING/AWB", placeholder: "e.g. 002/2026" },
      { key: "date", label: "DATE", type: "date", required: true },
      { key: "abRef", label: "ABU", placeholder: "e.g. BLACK" },
      { key: "services", label: "SERVICES", type: "select", options: ["EXPORT", "IMPORT", "TRANSIT", "LOCAL"] },
      {
        key: "scope",
        label: "SCOPE OF WORK",
        type: "multi-select",
        options: DOCUMENTATION_SCOPES,
      },
      { key: "borders", label: "BORDERS", placeholder: "e.g. RUSUMO / GATUNA" },
      { key: "pol", label: "POL", placeholder: "e.g. KIBEHO" },
      { key: "pod", label: "POD", placeholder: "e.g. MOMBASA" },
      { key: "clearingAgency", label: "Clearing Agency", placeholder: "e.g. DIAMOND" },
      { key: "grossWeight", label: "GROSS WEIGHT", type: "number", placeholder: "e.g. 26490.0" },
    ],
    tableColumns: [
      { key: "fileNumber", label: "FILE NUMBER" }, { key: "client", label: "CLIENT" },
      { key: "container", label: "CONTAINER" }, { key: "shippingLine", label: "SHIPPING LINE" },
      { key: "ft", label: "FT" }, { key: "bookingAwb", label: "BOOKING/AWB" },
      { key: "date", label: "DATE" }, { key: "abRef", label: "ABU" },
      { key: "services", label: "SERVICES" }, { key: "scope", label: "SCOPE" },
      { key: "borders", label: "BORDERS" }, { key: "pol", label: "POL" },
      { key: "pod", label: "POD" }, { key: "clearingAgency", label: "Clearing Agency" },
      { key: "grossWeight", label: "GROSS WEIGHT" }, { key: "USD", label: "CARGO (USD)" },
      { key: "RWF", label: "CARGO (RWF)" }, { key: "AED", label: "CARGO (AED)" },
      { key: "EUR", label: "CARGO (EUR)" }, { key: "TSH", label: "CARGO (TSH)" },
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
      { key: "requisitionNumber", label: "REF NO / REQUISITION NO", required: true, placeholder: "e.g. DRQ-1005-O-05/26" },
      { key: "department", label: "DEPARTMENT", type: "select", options: ["OPERATIONS", "SALES", "FINANCE", "CLEARING"] },
      { key: "category", label: "CATEGORY", type: "category", required: true, options: REQUISITION_CATEGORIES },
      { key: "fileNo", label: "FILE NO", type: "file-number", required: true, placeholder: "Choose a File No from the Register" },
      { key: "client", label: "CLIENT", type: "readonly" },
      { key: "awb", label: "BL / AWB", autoFromRegister: true, placeholder: "Filled from the File Register" },
      { key: "container", label: "CONTAINER NO", autoFromRegister: true, placeholder: "Filled from the File Register" },
      { key: "truck", label: "TRUCK NO", placeholder: "e.g. RAD910K/RL8083" },
      { key: "description", label: "DESCRIPTION / SERVICE", required: true, placeholder: "e.g. PAYMENT ON GIT INSURANCE TO MUA" },
      { key: "quantity", label: "QUANTITY", type: "number", placeholder: "1" },
      { key: "momoCode", label: "MOMO CODE / PAYEE", placeholder: "e.g. 004466 MUA INSURANCE RWANDA LTD" },
    ],
    tableColumns: [
      { key: "date", label: "DATE" }, { key: "requisitionNumber", label: "REF NO" },
      { key: "department", label: "DEPARTMENT" }, { key: "category", label: "CATEGORY" },
      { key: "fileNo", label: "FILE NO" }, { key: "client", label: "CLIENT" },
      { key: "awb", label: "BL/AWB" },
      { key: "container", label: "CONTAINER NO" }, { key: "truck", label: "TRUCK NO" },
      { key: "description", label: "DESCRIPTION/SERVICE" }, { key: "quantity", label: "QTY" },
      { key: "amountUsd", label: "AMOUNT/USD" }, { key: "amountRwf", label: "AMOUNT/RWF" },
      { key: "momoCode", label: "MOMO CODE" }, { key: "approvalStatus", label: "APPROVAL STATUS" },
      { key: "paymentStatus", label: "PAYMENT STATUS" },
    ],
  },
  COSTING: {
    key: "COSTING",
    title: "Costing Sheet",
    driveFileName: "COSTING 2026",
    tabName: "COSTING",
    relationalKeyField: "fileReference",
    fields: [
      { key: "customer", label: "CUSTOMER", required: true, placeholder: "e.g. BROWNS PLANTATIONS RWANDA LTD" },
      { key: "salesContact", label: "SALES CONTACT", placeholder: "Sales rep name" },
      { key: "date", label: "DATE", type: "date", required: true },
      { key: "generalService", label: "GENERAL SERVICE", placeholder: "e.g. EXPORT CLEARANCE & TRANSPORT" },
      { key: "fileReference", label: "FILE REFERENCE", required: true, placeholder: "e.g. E70010126" },
      { key: "blNoRef", label: "BL NO/REF", placeholder: "e.g. 002/2026" },
      { key: "containerNos", label: "CONTAINER NOs", placeholder: "e.g. CSNU7533995" },
      { key: "costService", label: "COST (SERVICE)", placeholder: "e.g. Trucking / Customs / Handling" },
      { key: "supplier", label: "SUPPLIER", placeholder: "Vendor / Transporter name" },
      { key: "costVatAmount", label: "VAT AMOUNT (ON COST)", type: "number", placeholder: "0.00" },
      { key: "invoiceNo", label: "INVOICE NO", placeholder: "e.g. INV-2026-014" },
      { key: "profit", label: "PROFIT", type: "number", placeholder: "Net Profit" },
    ],
    tableColumns: [
      { key: "customer", label: "CUSTOMER" }, { key: "salesContact", label: "SALES CONTACT" },
      { key: "date", label: "DATE" }, { key: "generalService", label: "GENERAL SERVICE" },
      { key: "fileReference", label: "FILE REFERENCE" }, { key: "blNoRef", label: "BL NO/REF" },
      { key: "containerNos", label: "CONTAINER NOs" }, { key: "costService", label: "COST(SERVICE)" },
      { key: "supplier", label: "SUPPLIER" }, { key: "plannedCostUsd", label: "PLANNED COSTS (USD)" },
      { key: "plannedCostRwf", label: "PLANNED COSTS (RWF)" },
      { key: "actualCostUsd", label: "ACTUAL COSTS (USD)" },
      { key: "actualCostRwf", label: "ACTUAL COSTS (RWF)" }, { key: "costVatAmount", label: "VAT AMOUNT" },
      { key: "invoiceNo", label: "INVOICE NO" }, { key: "refundUsd", label: "REFUND (USD)" },
      { key: "refundRwf", label: "REFUND (RWF)" }, { key: "incomeUsd", label: "INCOME (USD)" },
      { key: "incomeRwf", label: "INCOME (RWF)" }, { key: "incomeVatUsd", label: "VAT AMOUNT (USD)" },
      { key: "incomeVatRwf", label: "VAT AMOUNT (RWF)" }, { key: "profit", label: "PROFIT" },
      { key: "requisitionNumber", label: "REQUISITION REF" }, { key: "costStatus", label: "COST STATUS" },
    ],
  },
};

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
      key: "leadSource",
      label: "LEAD SOURCE",
      type: "select",
      options: [
        "REFERRAL",
        "COLD OUTREACH",
        "WEBSITE / INBOUND",
        "PARTNER AGENT",
        "EXISTING UPSELL",
      ],
    },
    {
      key: "pipelineStage",
      label: "PIPELINE STAGE",
      type: "select",
      options: CRM_PIPELINE_STAGES,
    },
    {
      key: "estimatedValueUsd",
      label: "EST. DEAL VALUE (USD)",
      type: "number",
      placeholder: "0.00",
    },
    { key: "nextFollowUp", label: "NEXT FOLLOW-UP DATE", type: "date" },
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
