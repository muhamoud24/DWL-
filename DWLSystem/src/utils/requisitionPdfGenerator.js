// src/utils/requisitionPdfGenerator.js
import { jsPDF } from "jspdf";

function numberToWords(num) {
  const n = Math.floor(Number(num) || 0);
  if (n === 0) return "ZERO";

  const ones = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
  const teens = ["TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const tens = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];

  function convertChunk(val) {
    let str = "";
    if (val >= 100) {
      str += ones[Math.floor(val / 100)] + " HUNDRED ";
      val %= 100;
    }
    if (val >= 10 && val <= 19) {
      str += teens[val - 10] + " ";
    } else if (val >= 20) {
      str += tens[Math.floor(val / 10)] + (val % 10 ? "-" + ones[val % 10] : "") + " ";
    } else if (val > 0) {
      str += ones[val] + " ";
    }
    return str.trim();
  }

  let result = "";
  const millions = Math.floor(n / 1000000);
  const thousands = Math.floor((n % 1000000) / 1000);
  const remainder = n % 1000;

  if (millions) result += convertChunk(millions) + " MILLION, ";
  if (thousands) result += convertChunk(thousands) + " THOUSAND, ";
  if (remainder) result += (thousands || millions ? "AND " : "") + convertChunk(remainder);

  return result.replace(/,\s*$/, "").trim();
}

function formatDateDDMMYYYY(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateStr;
}

export function downloadRequisitionFormPdf(req, currentUser) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const left = 12;
  const right = 198;
  const width = right - left;

  const isRwf = Boolean(req.amountRwf && parseFloat(req.amountRwf) > 0);
  const currency = isRwf ? "RWF" : "USD";
  const currencyWords = isRwf ? "RWANDAN FRANCS" : "US DOLLARS";
  const totalAmount = parseFloat(isRwf ? req.amountRwf : req.amountUsd) || 0;
  const qty = parseFloat(req.quantity) || 1;
  const unitPrice = qty > 0 ? totalAmount / qty : totalAmount;
  const amountInWords = `${numberToWords(totalAmount)} ${currencyWords}`;
  const requesterName = (req.requestedBy || currentUser?.name || "OPERATIONS ASSISTANT").toUpperCase();
  const deptName = (req.department || "OPERATIONS").toUpperCase();

  // 1. DIAMOND Worldwide Logistics Header Branding
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(21, 96, 130); // Teal-Blue DIAMOND
  doc.text("DIAM", 84, 20);
  doc.setTextColor(225, 29, 72); // Red O
  doc.text("O", 104.2, 20);
  doc.setTextColor(21, 96, 130);
  doc.text("ND", 110.5, 20);

  doc.setFontSize(7.5);
  doc.setTextColor(225, 29, 72);
  doc.text("W o r l d w i d e    L o g i s t i c s", 84, 24.5);

  // 2. REF NO Box (Top Right)
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.4);
  doc.rect(142, 29, 56, 6.5);
  doc.setFontSize(8.5);
  doc.text(`REF NO: ${(req.requisitionNumber || "").toUpperCase()}`, 144, 33.5);

  // 3. Title Banner
  doc.setLineWidth(0.6);
  doc.line(left, 37, right, 37);
  doc.setFontSize(10.5);
  doc.text(`${deptName} REQUISITION FORM`, 105, 42, { align: "center" });
  doc.line(left, 44, right, 44);

  // 4. Shipment Metadata Lines
  doc.setFontSize(8.5);
  let y = 51;
  const metaLines = [
    `DATE: ${formatDateDDMMYYYY(req.date)}`,
    `DEPARTMENT: ${deptName}`,
    `FILE NO: ${(req.fileNo || "").toUpperCase()}`,
    `BL/AWB: ${(req.awb || "N/A").toUpperCase()}`,
    `CONTAINER NO: ${(req.container || "N/A").toUpperCase()}`,
    `TRUCK NO: ${(req.truck || "N/A").toUpperCase()}`,
  ];
  metaLines.forEach((line) => {
    doc.text(line, left, y);
    y += 6.2;
  });

  // 5. Line Items Table
  const tableTop = y + 2;
  const colWidths = [32, 66, 24, 32, 32]; // Total = 186mm
  const headers = [
    "CATEGORY",
    "DESCRIPTION/SERVICE",
    "QUANTITY",
    `UNIT PRICE/${currency}`,
    `AMOUNT/${currency}`,
  ];

  doc.setLineWidth(0.35);
  let x = left;
  headers.forEach((h, i) => {
    doc.rect(x, tableTop, colWidths[i], 7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(h, x + 2, tableTop + 4.8);
    x += colWidths[i];
  });

  // Filled Row 1
  const row1Y = tableTop + 7;
  const row1Height = 11;
  x = left;
  colWidths.forEach((w) => {
    doc.rect(x, row1Y, w, row1Height);
    x += w;
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text((req.category || "").toUpperCase(), left + 2, row1Y + 6.5);
  const descLines = doc.splitTextToSize((req.description || "").toUpperCase(), colWidths[1] - 4);
  doc.text(descLines, left + colWidths[0] + 2, row1Y + 4.5);
  doc.text(String(qty), left + colWidths[0] + colWidths[1] + colWidths[2] / 2, row1Y + 6.5, { align: "center" });
  doc.text(
    unitPrice.toLocaleString(),
    left + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] - 2,
    row1Y + 6.5,
    { align: "right" }
  );
  doc.setFont("helvetica", "bold");
  doc.text(totalAmount.toLocaleString(), right - 2, row1Y + 6.5, { align: "right" });

  // 3 Blank Paper Rows
  let currY = row1Y + row1Height;
  for (let r = 0; r < 3; r++) {
    x = left;
    colWidths.forEach((w) => {
      doc.rect(x, currY, w, 5.5);
      x += w;
    });
    currY += 5.5;
  }

  // TOTAL Row
  doc.setFont("helvetica", "bold");
  doc.rect(left, currY, width - colWidths[4], 6.5);
  doc.text("TOTAL", right - colWidths[4] - 3, currY + 4.5, { align: "right" });
  doc.rect(right - colWidths[4], currY, colWidths[4], 6.5);
  doc.text(totalAmount.toLocaleString(), right - 2, currY + 4.5, { align: "right" });
  currY += 6.5;

  // AMOUNT IN WORDS Row
  doc.rect(left, currY, 40, 8);
  doc.text("AMOUNT IN WORDS", left + 2, currY + 5.2);
  doc.rect(left + 40, currY, width - 40, 8);
  const wordLines = doc.splitTextToSize(amountInWords, width - 44);
  doc.text(wordLines, left + 42, currY + 5.2);
  currY += 8;

  // 6. 4-Column Approval & Signature Block
  const sigCols = [46.5, 46.5, 46.5, 46.5];
  const sigTitles = ["REQUESTED BY:", "APPROVED BY:", "VERIFIED BY:", "AUTHORISED BY:"];
  const sigNames = [requesterName, "KANIMBA JANVIER", "MUKAMURARA SPECIOSE", "MUGANWA DOROTHY NTEGE"];
  const sigRoles = ["OPERATIONS ASSISTANT", "HEAD OF DEPARTMENT", "ACCOUNTANT", "MANAGING DIRECTOR"];

  // Row A: Headers
  x = left;
  sigTitles.forEach((t, i) => {
    doc.rect(x, currY, sigCols[i], 5.5);
    doc.text(t, x + 1.5, currY + 4);
    x += sigCols[i];
  });
  currY += 5.5;

  // Row B: Names
  x = left;
  sigNames.forEach((n, i) => {
    doc.rect(x, currY, sigCols[i], 5.5);
    doc.setFontSize(7.3);
    doc.text(n, x + 1.5, currY + 4);
    x += sigCols[i];
  });
  currY += 5.5;

  // Row C: Roles
  doc.setFont("helvetica", "normal");
  x = left;
  sigRoles.forEach((role, i) => {
    doc.rect(x, currY, sigCols[i], 5.5);
    doc.setFontSize(7.2);
    doc.text(role, x + 1.5, currY + 4);
    x += sigCols[i];
  });
  currY += 5.5;

  // Row D: Physical Signature Boxes
  x = left;
  sigCols.forEach((w) => {
    doc.rect(x, currY, w, 14);
    x += w;
  });
  currY += 18;

  // 7. Disbursed By / Received By / MOMO Code Block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const halfW = width / 2;

  doc.rect(left, currY, halfW, 5.5);
  doc.text("DISBURSED BY:", left + 2, currY + 4);
  doc.rect(left + halfW, currY, halfW, 5.5);
  doc.text("RECEIVED BY:", left + halfW + 2, currY + 4);
  currY += 5.5;

  doc.rect(left, currY, halfW, 5.5);
  doc.text("MUKAMURARA SPECIOSE", left + 2, currY + 4);
  doc.rect(left + halfW, currY, halfW, 5.5);
  currY += 5.5;

  doc.setFont("helvetica", "normal");
  doc.rect(left, currY, halfW, 5.5);
  doc.text("ACCOUNTANT", left + 2, currY + 4);
  doc.rect(left + halfW, currY, halfW, 5.5);
  currY += 5.5;

  // Signature blank box
  doc.rect(left, currY, halfW, 10);
  doc.rect(left + halfW, currY, halfW, 10);
  currY += 10;

  // MOMO CODE Row
  doc.setFont("helvetica", "bold");
  doc.rect(left, currY, halfW, 6);
  doc.rect(left + halfW, currY, halfW, 6);
  doc.text(`MOMO CODE: ${(req.momoCode || "N/A").toUpperCase()}`, left + halfW + 2, currY + 4.2);
  currY += 11;

  // 8. Payment Mode & Payment Date Table
  doc.setFontSize(7.8);
  doc.text("PAYMENT DATE", 76, currY);
  currY += 2;

  const modes = ["BY CASH", "BY MOMO", "BY BANK", "BY CHEQUE"];
  modes.forEach((mode, i) => {
    if (i === 0) doc.text("PAYMENT MODE:", left, currY + 4);
    doc.text(mode, left + 30, currY + 4);
    doc.rect(left + 50, currY, 48, 5.5);
    currY += 5.5;
  });

  const safeFileName = (req.requisitionNumber || "Requisition_Voucher").replace(/[^a-zA-Z0-9-_]/g, "_");
  doc.save(`${safeFileName}.pdf`);
}