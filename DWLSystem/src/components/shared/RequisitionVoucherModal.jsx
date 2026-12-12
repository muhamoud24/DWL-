// src/components/shared/RequisitionVoucherModal.jsx
import { useRef } from "react";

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

function RequisitionVoucherModal({ requisition, currentUser, onClose }) {
  const printAreaRef = useRef(null);

  if (!requisition) return null;

  const isRwf = Boolean(requisition.amountRwf && parseFloat(requisition.amountRwf) > 0);
  const currency = isRwf ? "RWF" : "USD";
  const currencyName = isRwf ? "RWANDAN FRANCS" : "US DOLLARS";
  const totalAmount = parseFloat(isRwf ? requisition.amountRwf : requisition.amountUsd) || 0;
  const qty = parseFloat(requisition.quantity) || 1;
  const unitPrice = qty > 0 ? totalAmount / qty : totalAmount;
  const amountInWords = `${numberToWords(totalAmount)} ${currencyName}`;
  const requesterName = (requisition.requestedBy || currentUser?.name || "OPERATIONS ASSISTANT").toUpperCase();

  function handleDownloadPdf() {
    const content = printAreaRef.current.innerHTML;
    const printWindow = window.open("", "_blank", "width=950,height=800");
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${requisition.requisitionNumber || "Requisition_Voucher"} - DIAMOND Worldwide Logistics</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #000;
              margin: 0;
              padding: 10px;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #000; padding: 6px 8px; font-size: 11px; vertical-align: top; }
          </style>
        </head>
        <body>${content}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.72)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "8px",
          maxWidth: "860px",
          width: "100%",
          maxHeight: "92vh",
          overflowY: "auto",
          padding: "20px",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
            paddingBottom: "12px",
            borderBottom: "1px solid #cbd5e1",
          }}
        >
          <div>
            <strong style={{ color: "#0f172a", fontSize: "1rem" }}>
              Requisition Voucher — {requisition.requisitionNumber}
            </strong>
            <div style={{ fontSize: "0.8rem", color: "#475569" }}>
              Download as PDF or print for physical signatures, then upload the signed copy back to the register.
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={handleDownloadPdf}
              style={{
                background: "#0f4c6c",
                color: "#fff",
                border: "none",
                padding: "9px 16px",
                borderRadius: "6px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Download PDF / Print Form
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "#e2e8f0",
                color: "#0f172a",
                border: "none",
                padding: "9px 14px",
                borderRadius: "6px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>

        <div ref={printAreaRef} style={{ background: "#fff", color: "#000", padding: "8px" }}>
          <div style={{ textAlign: "center", marginBottom: "8px" }}>
            <div style={{ fontSize: "28px", fontWeight: 900, letterSpacing: "1px", color: "#156082", lineHeight: 1 }}>
              DIAM<span style={{ color: "#e11d48" }}>O</span>ND
            </div>
            <div style={{ fontSize: "9px", letterSpacing: "3px", color: "#e11d48", fontWeight: 700, marginTop: "2px" }}>
              W o r l d w i d e &nbsp;&nbsp; L o g i s t i c s
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "4px" }}>
            <div style={{ border: "1.5px solid #000", padding: "3px 10px", fontSize: "11px", fontWeight: 700 }}>
              REF NO: {requisition.requisitionNumber}
            </div>
          </div>

          <div
            style={{
              borderTop: "2px solid #000",
              borderBottom: "2px solid #000",
              textAlign: "center",
              fontWeight: 800,
              fontSize: "13px",
              padding: "4px 0",
              marginBottom: "10px",
            }}
          >
            {(requisition.department || "OPERATIONS").toUpperCase()} REQUISITION FORM
          </div>

          <div style={{ fontSize: "11px", fontWeight: 700, lineHeight: 1.8, marginBottom: "10px" }}>
            <div>DATE: {formatDateDDMMYYYY(requisition.date)}</div>
            <div>DEPARTMENT: {(requisition.department || "OPERATIONS").toUpperCase()}</div>
            <div>FILE NO: {(requisition.fileNo || "").toUpperCase()}</div>
            <div>BL/AWB: {(requisition.awb || "N/A").toUpperCase()}</div>
            <div>CONTAINER NO: {(requisition.container || "N/A").toUpperCase()}</div>
            <div>TRUCK NO: {(requisition.truck || "N/A").toUpperCase()}</div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
            <thead>
              <tr>
                <th style={{ border: "1.5px solid #000", padding: "5px", textAlign: "left" }}>CATEGORY</th>
                <th style={{ border: "1.5px solid #000", padding: "5px", textAlign: "left" }}>DESCRIPTION/SERVICE</th>
                <th style={{ border: "1.5px solid #000", padding: "5px", textAlign: "center" }}>QUANTITY</th>
                <th style={{ border: "1.5px solid #000", padding: "5px", textAlign: "right" }}>UNIT PRICE/{currency}</th>
                <th style={{ border: "1.5px solid #000", padding: "5px", textAlign: "right" }}>AMOUNT/{currency}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #000", padding: "6px", fontWeight: 700 }}>
                  {(requisition.category || "").toUpperCase()}
                </td>
                <td style={{ border: "1px solid #000", padding: "6px" }}>
                  {(requisition.description || "").toUpperCase()}
                </td>
                <td style={{ border: "1px solid #000", padding: "6px", textAlign: "center" }}>{qty}</td>
                <td style={{ border: "1px solid #000", padding: "6px", textAlign: "right" }}>
                  {unitPrice.toLocaleString()}
                </td>
                <td style={{ border: "1px solid #000", padding: "6px", textAlign: "right", fontWeight: 700 }}>
                  {totalAmount.toLocaleString()}
                </td>
              </tr>
              {[1, 2, 3].map((blank) => (
                <tr key={blank}>
                  <td style={{ border: "1px solid #000", height: "20px" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #000" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #000" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #000" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #000" }}>&nbsp;</td>
                </tr>
              ))}
              <tr>
                <td colSpan={4} style={{ border: "1px solid #000", padding: "5px 8px", textAlign: "right", fontWeight: 800 }}>
                  TOTAL
                </td>
                <td style={{ border: "1.5px solid #000", padding: "5px 8px", textAlign: "right", fontWeight: 800 }}>
                  {totalAmount.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "6px", fontWeight: 800 }}>AMOUNT IN WORDS</td>
                <td colSpan={4} style={{ border: "1px solid #000", padding: "6px", fontWeight: 700 }}>
                  {amountInWords}
                </td>
              </tr>
            </tbody>
          </table>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px", marginTop: "-1px" }}>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #000", width: "25%", fontWeight: 800, padding: "4px 6px" }}>REQUESTED BY:</td>
                <td style={{ border: "1px solid #000", width: "25%", fontWeight: 800, padding: "4px 6px" }}>APPROVED BY:</td>
                <td style={{ border: "1px solid #000", width: "25%", fontWeight: 800, padding: "4px 6px" }}>VERIFIED BY:</td>
                <td style={{ border: "1px solid #000", width: "25%", fontWeight: 800, padding: "4px 6px" }}>AUTHORISED BY:</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>{requesterName}</td>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>KANIMBA JANVIER</td>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>MUKAMURARA SPECIOSE</td>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>MUGANWA DOROTHY NTEGE</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>OPERATIONS ASSISTANT</td>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>HEAD OF DEPARTMENT</td>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>ACCOUNTANT</td>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>MANAGING DIRECTOR</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", height: "42px" }}>&nbsp;</td>
                <td style={{ border: "1px solid #000", height: "42px" }}>&nbsp;</td>
                <td style={{ border: "1px solid #000", height: "42px" }}>&nbsp;</td>
                <td style={{ border: "1px solid #000", height: "42px" }}>&nbsp;</td>
              </tr>
            </tbody>
          </table>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px", marginTop: "10px" }}>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #000", width: "50%", fontWeight: 800, padding: "4px 6px" }}>DISBURSED BY:</td>
                <td style={{ border: "1px solid #000", width: "50%", fontWeight: 800, padding: "4px 6px" }}>RECEIVED BY:</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>MUKAMURARA SPECIOSE</td>
                <td style={{ border: "1px solid #000", padding: "4px 6px" }}>&nbsp;</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>ACCOUNTANT</td>
                <td style={{ border: "1px solid #000", padding: "3px 6px" }}>&nbsp;</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", height: "28px" }}>&nbsp;</td>
                <td style={{ border: "1px solid #000", height: "28px" }}>&nbsp;</td>
              </tr>
              <tr>
                <td style={{ border: "1px solid #000", padding: "4px 6px" }}>&nbsp;</td>
                <td style={{ border: "1px solid #000", padding: "4px 6px", fontWeight: 700 }}>
                  MOMO CODE: {(requisition.momoCode || "N/A").toUpperCase()}
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ marginTop: "12px", width: "52%" }}>
            <div style={{ textAlign: "right", fontSize: "10px", fontWeight: 800, paddingRight: "28px", marginBottom: "2px" }}>
              PAYMENT DATE
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px", fontWeight: 700 }}>
              <tbody>
                {["BY CASH", "BY MOMO", "BY BANK", "BY CHEQUE"].map((mode, i) => (
                  <tr key={mode}>
                    <td style={{ border: "none", padding: "3px 6px", width: "34%" }}>
                      {i === 0 ? "PAYMENT MODE:" : ""}
                    </td>
                    <td style={{ border: "none", padding: "3px 6px", width: "26%" }}>{mode}</td>
                    <td style={{ border: "1px solid #000", width: "40%", height: "20px" }}>&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RequisitionVoucherModal;