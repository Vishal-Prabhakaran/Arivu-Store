import React, { useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatINR, formatQty } from "../utils/formatters";

const normalizePhoneForWhatsApp = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const buildBillPdf = (invoice) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const lineItems = Array.isArray(invoice.items) ? invoice.items : [];
  const dateLabel = new Date(invoice.date || Date.now()).toLocaleString("en-IN");

  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, 595, 88, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("ARIVU STORE", 40, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  // doc.text("Departmental Store • Madurai, TN • GSTIN: 33AABCA1234Z1Z5", 40, 58);
  doc.text(`Invoice: ${invoice.id || "-"}   |   Date: ${dateLabel}`, 40, 74);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(`Customer: ${invoice.customerName || "Walk-in Customer"}`, 40, 114);
  doc.text(`Phone: ${invoice.customerPhone || "-"}`, 40, 130);
  doc.text(`Cashier: ${invoice.cashier || "Staff"}`, 360, 114);
  doc.text(`Payment: ${invoice.paymentMode || "Cash"}`, 360, 130);

  autoTable(doc, {
    startY: 150,
    head: [["Item", "Qty", "Rate", "GST", "Amount"]],
    body: lineItems.map((item) => [
      item.name,
      formatQty(item.qty, item.unit),
      Number(item.price || 0).toFixed(2),
      `${item.gst ?? 0}%`,
      Number(item.lineTotal || 0).toFixed(2),
    ]),
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [4, 120, 87] },
  });

  const y = (doc.lastAutoTable?.finalY || 220) + 24;
  doc.setFontSize(10);
  doc.text(`Subtotal: Rs. ${Number(invoice.subtotal || 0).toFixed(2)}`, 360, y);
  doc.text(`GST: Rs. ${Number(invoice.totalGst || 0).toFixed(2)}`, 360, y + 16);
  doc.text(`Discount: -Rs. ${Number(invoice.discountAmount || 0).toFixed(2)}`, 360, y + 32);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Grand Total: Rs. ${Number(invoice.grandTotal || 0).toFixed(2)}`, 360, y + 56);

  return doc;
};

const InvoiceModal = ({ invoice, onClose }) => {
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!invoice) return null;

  const lineItems = Array.isArray(invoice.items) ? invoice.items : [];
  const parsedDate = invoice.date ? new Date(invoice.date) : new Date();
  const formattedDate = Number.isNaN(parsedDate.getTime())
    ? "-"
    : parsedDate.toLocaleString("en-IN");

  const fileName = `${invoice.id || "Arivu-Bill"}.pdf`;

  const handleDownloadPdf = () => {
    const doc = buildBillPdf(invoice);
    doc.save(fileName);
    setStatusMsg(`Downloaded ${fileName}`);
  };

  const handleSendWhatsAppPdf = async () => {
    setBusy(true);
    setStatusMsg("");
    try {
      const doc = buildBillPdf(invoice);
      const blob = doc.output("blob");
      const file = new File([blob], fileName, { type: "application/pdf" });

      const summary = [
        `*ARIVU STORE — Tax Invoice*`,
        `Invoice: *${invoice.id || "-"}*`,
        `Date: ${formattedDate}`,
        `Customer: ${invoice.customerName || "Walk-in Customer"}`,
        `Items: ${lineItems.length}`,
        `Grand Total: *${formatINR(invoice.grandTotal)}* (${invoice.paymentMode || "Cash"})`,
        `Thank you for shopping with us!`,
      ].join("\n");

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Arivu Store Bill ${invoice.id || ""}`,
          text: summary,
          files: [file],
        });
        setStatusMsg("Shared PDF via WhatsApp/share sheet.");
        return;
      }

      // Desktop / browsers without file-share support: download PDF + open WhatsApp chat
      doc.save(fileName);
      const phone = normalizePhoneForWhatsApp(invoice.customerPhone);
      const url = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(summary)}`
        : `https://wa.me/?text=${encodeURIComponent(summary)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      setStatusMsg(`PDF downloaded as ${fileName}. Attach it in the opened WhatsApp chat.`);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setStatusMsg(err?.message || "Could not share PDF to WhatsApp.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Printable Receipt Body */}
        <div className="text-slate-800" id="printable-invoice">
          <div className="bg-gradient-to-r from-emerald-800 to-teal-700 text-white px-6 py-5 flex items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[10px] uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded-full mb-1">
                Tax Invoice
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight">ARIVU STORE</h2>
              <p className="text-xs text-emerald-100">
                {/* Departmental Store • Madurai, TN • GSTIN: 33AABCA1234Z1Z5 */}
              </p>
            </div>
            <div className="text-right text-xs bg-black/15 rounded-xl px-3 py-2">
              <p className="text-emerald-100">Invoice No.</p>
              <p className="font-bold text-sm">{invoice.id || "-"}</p>
            </div>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Billed To</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {invoice.customerName || "Walk-in Customer"}
              </p>
              <p className="text-slate-600">{invoice.customerPhone || "-"}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Meta</p>
              <p className="text-slate-700 mt-0.5">{formattedDate}</p>
              <p className="text-slate-600">
                Cashier: <span className="font-medium">{invoice.cashier || "Staff"}</span>
              </p>
            </div>
          </div>

          <div className="px-6 py-4 max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="text-left pb-2">Item</th>
                  <th className="text-right pb-2">Qty</th>
                  <th className="text-right pb-2">Rate</th>
                  <th className="text-right pb-2">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lineItems.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-4 text-slate-400">
                      No line items recorded.
                    </td>
                  </tr>
                ) : (
                  lineItems.map((item, idx) => (
                    <tr key={`${item.id ?? "line"}-${item.name}-${idx}`}>
                      <td className="py-2 pr-2 font-medium text-slate-800">
                        {item.name}
                        <span className="block text-[10px] text-slate-400">
                          GST {item.gst ?? 0}%
                        </span>
                      </td>
                      <td className="py-2 text-right text-slate-700 whitespace-nowrap">
                        {formatQty(item.qty, item.unit)}
                      </td>
                      <td className="py-2 text-right text-slate-700 whitespace-nowrap">
                        {formatINR(item.price)}
                      </td>
                      <td className="py-2 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 pb-5">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(invoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST</span>
                <span>{formatINR(invoice.totalGst)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatINR(invoice.discountAmount)}</span>
              </div>
              <div className="flex justify-between items-center pt-2 mt-1 border-t border-slate-200">
                <span className="font-bold text-sm text-slate-900">
                  Grand Total ({invoice.paymentMode || "Cash"})
                </span>
                <span className="font-extrabold text-lg text-emerald-800">
                  {formatINR(invoice.grandTotal)}
                </span>
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-400 mt-3">
              Thank you for shopping at Arivu Store!
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="mx-6 mb-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs print:hidden">
            {statusMsg}
          </div>
        )}

        {/* Action Bar: Print Bill + WhatsApp PDF right beside it */}
        <div className="bg-slate-100 border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
            >
              Print Bill
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSendWhatsAppPdf}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white shadow-xs"
            >
              {busy ? "Preparing..." : "WhatsApp PDF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceModal;