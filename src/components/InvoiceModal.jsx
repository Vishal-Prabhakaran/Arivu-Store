import React, { useState, useRef, useMemo } from "react";
import { Modal, Button, Input, Alert, Tooltip } from "antd";
import {
  PrinterOutlined,
  DownloadOutlined,
  WhatsAppOutlined,
  ShareAltOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { supabase } from "../lib/supabaseClient";
import { formatINR } from "../utils/formatters";

const STORE_NAME = "ARIVU STORE";
const STORE_PHONE = "+919360545234";
const WHATSAPP_FUNCTION_NAME = "send-whatsapp-invoice";

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read generated PDF."));
    reader.readAsDataURL(blob);
  });

const normalizePhoneForWhatsApp = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const formatReceiptDate = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return "-";
  const day = d.getDate();
  const month = d.toLocaleString("en-IN", { month: "short" });
  const year = d.getFullYear();
  const time = d
    .toLocaleString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toUpperCase();
  return `${day} ${month} ${year} - ${time}`;
};

const formatReceiptQty = (qty) => {
  const num = Number(qty || 0);
  if (Number.isNaN(num)) return "0";
  return String(Number(num.toFixed(3)));
};

const sanitizeFileName = (name) =>
  String(name || "Arivu-Bill")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const InvoiceModal = ({ invoice, onClose }) => {
  const receiptRef = useRef(null);
  const initialPhone =
    invoice?.customerPhone && invoice.customerPhone !== "-" ? invoice.customerPhone : "";
  const [whatsappPhone, setWhatsappPhone] = useState(initialPhone);
  const [status, setStatus] = useState(null); // { type: "success" | "info" | "warning" | "error", text, chatUrl? }
  const [busyAction, setBusyAction] = useState(""); // "" | "pdf" | "whatsapp" | "share"

  const lineItems = useMemo(
    () => (Array.isArray(invoice?.items) ? invoice.items : []),
    [invoice]
  );

  if (!invoice) return null;

  const formattedDate = formatReceiptDate(invoice.date);
  const itemCount = lineItems.length;
  const totalUnits = Number(
    lineItems.reduce((sum, item) => sum + Number(item.qty || 0), 0).toFixed(3)
  );
  const grandTotal = Number(invoice.grandTotal || 0);
  const subtotal = Number(invoice.subtotal || 0);
  const totalGst = Number(invoice.totalGst || 0);
  const discountAmount = Number(invoice.discountAmount || 0);
  const paymentMode = invoice.paymentMode || "Cash";
  const rawCashReceived = Number(invoice.cashReceived ?? invoice.cash_received ?? 0);
  const cashReceivedDisplay =
    paymentMode === "Cash" ? (rawCashReceived > 0 ? rawCashReceived : grandTotal) : 0;
  const changeDisplay =
    paymentMode === "Cash"
      ? Math.max(0, Number(invoice.change ?? invoice.change_due ?? cashReceivedDisplay - grandTotal))
      : 0;
  const showCustomerMeta =
    (invoice.customerName && invoice.customerName !== "Walk-in Customer") ||
    (invoice.customerPhone && invoice.customerPhone !== "-");

  const fileName = `${sanitizeFileName(invoice.id || "Arivu-Bill")}.pdf`;

  const generateReceiptPdfBlob = async () => {
    const node = receiptRef.current;
    if (!node) throw new Error("Receipt preview not ready.");

    const captureScale = node.scrollHeight > 1800 ? 2 : 2.5;
    const canvas = await html2canvas(node, {
      scale: captureScale,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: node.scrollWidth,
      height: node.scrollHeight,
      windowWidth: node.scrollWidth,
    });

    const imgData = canvas.toDataURL("image/png", 1.0);
    // Thermal receipt width: 80mm, dynamic height matching exact content aspect ratio
    const pdfWidthMm = 80;
    const pdfHeightMm = Math.max(100, (canvas.height * pdfWidthMm) / canvas.width);

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [pdfWidthMm, pdfHeightMm],
      compress: true,
    });

    doc.addImage(imgData, "PNG", 0, 0, pdfWidthMm, pdfHeightMm, undefined, "FAST");
    const blob = doc.output("blob");
    return { doc, blob };
  };

  const handleDownloadPdf = async () => {
    setBusyAction("pdf");
    setStatus(null);
    try {
      const { doc } = await generateReceiptPdfBlob();
      doc.save(fileName);
      setStatus({ type: "success", text: `Downloaded ${fileName}` });
    } catch (err) {
      setStatus({ type: "error", text: err?.message || "Failed to generate PDF." });
    } finally {
      setBusyAction("");
    }
  };

  const handleShareNativeFile = async () => {
    setBusyAction("share");
    setStatus(null);
    try {
      const { blob } = await generateReceiptPdfBlob();
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: fileName,
          files: [file],
        });
        setStatus({ type: "success", text: `Shared ${fileName} successfully.` });
      } else {
        setStatus({
          type: "info",
          text: "Direct file sharing is not supported on this browser. Use PDF Download.",
        });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setStatus({ type: "error", text: err?.message || "Could not share PDF file." });
      }
    } finally {
      setBusyAction("");
    }
  };

  const handleSendWhatsApp = async () => {
    setBusyAction("whatsapp");
    setStatus(null);

    try {
      const phone = normalizePhoneForWhatsApp(whatsappPhone);
      const { doc, blob } = await generateReceiptPdfBlob();

      // 1. Primary path: send the ACTUAL PDF document directly to the customer's WhatsApp number
      // via Supabase Edge Function ("send-whatsapp-invoice" using Meta WhatsApp Business Cloud API).
      if (phone) {
        const pdfBase64 = await blobToBase64(blob);
        const { data, error } = await supabase.functions.invoke(WHATSAPP_FUNCTION_NAME, {
          body: {
            to: phone,
            filename: fileName,
            pdfBase64,
            caption: `${STORE_NAME} - ${invoice.id || ""}`.trim(),
          },
        });

        if (!error && data?.ok) {
          setStatus({
            type: "success",
            text: `Invoice PDF (${fileName}) sent directly to WhatsApp +${phone}.`,
          });
          return;
        }

        // Parse JSON body from Supabase Edge Function non-2xx response if present
        let fnPayload = data;
        if (error?.context && typeof error.context.json === "function") {
          try {
            fnPayload = await error.context.json();
          } catch {
            // ignore non-JSON error bodies
          }
        }

        const errText = fnPayload?.error || error?.message || "";
        const isNotConfigured =
          fnPayload?.code === "MISSING_SECRETS" ||
          error?.context?.status === 404 ||
          error?.context?.status === 503 ||
          /not found|404|failed to send a request|functionsfetcherror|edge function/i.test(
            errText
          );

        if (!isNotConfigured && errText) {
          setStatus({
            type: "error",
            text: `Could not send PDF via WhatsApp API: ${errText}`,
          });
          return;
        }
      }

      // 2. If native OS PDF file-sharing is available (Android/iOS), share ONLY the actual PDF file (no text-only message).
      const file = new File([blob], fileName, { type: "application/pdf" });
      const canShareFile =
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] });

      if (canShareFile) {
        await navigator.share({
          title: fileName,
          files: [file],
        });
        setStatus({
          type: "success",
          text: `Shared ${fileName} as PDF. Choose WhatsApp to send the file.`,
        });
        return;
      }

      // 3. Desktop browser without WhatsApp Cloud API backend configured:
      // DO NOT send a text-only wa.me message! Save the PDF and let the user attach it directly.
      doc.save(fileName);
      const chatUrl = phone ? `https://wa.me/${phone}` : "https://web.whatsapp.com/";
      setStatus({
        type: "warning",
        text: phone
          ? `PDF downloaded (${fileName}). Browsers cannot attach a local PDF directly to a wa.me link — no text message was sent. Deploy the included "send-whatsapp-invoice" Supabase Edge Function for automatic 1-click PDF delivery, or open the chat below and attach ${fileName}.`
          : `PDF downloaded (${fileName}). Enter the customer's WhatsApp number above, or attach the downloaded PDF in WhatsApp.`,
        chatUrl,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setStatus({ type: "error", text: err?.message || "Could not send invoice PDF." });
      }
    } finally {
      setBusyAction("");
    }
  };

  // Pure inline hex styling inside #printable-invoice so html2canvas renders Tamil + ₹ with ZERO oklch errors
  const fontFamily =
    'system-ui, -apple-system, "Segoe UI", "Noto Sans Tamil", "Latha", Roboto, Arial, sans-serif';

  return (
    <Modal
      open={Boolean(invoice)}
      onCancel={onClose}
      footer={null}
      centered
      width={440}
      destroyOnHidden
      styles={{
        body: { padding: 0, maxHeight: "88dvh", display: "flex", flexDirection: "column" },
        container: { padding: 0, borderRadius: 16, overflow: "hidden" },
      }}
      className="print:shadow-none"
    >
      {/* Scrollable Receipt Preview matching reference thermal PDF layout */}
      <div
        style={{
          overflowY: "auto",
          flex: 1,
          backgroundColor: "#f1f5f9",
          padding: "12px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          id="printable-invoice"
          ref={receiptRef}
          style={{
            width: "100%",
            maxWidth: "340px",
            backgroundColor: "#ffffff",
            color: "#1f2937",
            fontFamily,
            padding: "20px 14px 24px",
            boxSizing: "border-box",
            boxShadow: "0 1px 4px rgba(15, 23, 42, 0.08)",
            borderRadius: "4px",
          }}
        >
          {/* Store Header */}
          <div style={{ textAlign: "center", paddingBottom: "10px" }}>
            <div
              style={{
                fontSize: "23px",
                fontWeight: 800,
                letterSpacing: "0.02em",
                color: "#2b2b2b",
                lineHeight: 1.15,
              }}
            >
              {STORE_NAME}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#4b5563",
                marginTop: "3px",
                letterSpacing: "0.02em",
              }}
            >
              {STORE_PHONE}
            </div>
          </div>

          <div
            style={{
              height: "1px",
              backgroundColor: "#e5e7eb",
              marginBottom: "16px",
            }}
          />

          {/* Receipt Number & Date */}
          <div style={{ textAlign: "center", marginBottom: "12px" }}>
            <div style={{ fontSize: "11.5px", color: "#374151", lineHeight: 1.5 }}>
              Receipt# {invoice.id || "-"}
            </div>
            <div style={{ fontSize: "11px", color: "#4b5563", lineHeight: 1.5 }}>
              Date : {formattedDate}
            </div>
            {showCustomerMeta && (
              <div style={{ fontSize: "10.5px", color: "#6b7280", marginTop: "3px" }}>
                {invoice.customerName && invoice.customerName !== "Walk-in Customer"
                  ? invoice.customerName
                  : ""}
                {invoice.customerName &&
                invoice.customerName !== "Walk-in Customer" &&
                invoice.customerPhone &&
                invoice.customerPhone !== "-"
                  ? " • "
                  : ""}
                {invoice.customerPhone && invoice.customerPhone !== "-"
                  ? invoice.customerPhone
                  : ""}
              </div>
            )}
          </div>

          {/* Summary Bar Table: P Mode | I# | U# | Amount */}
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginBottom: "12px",
              fontSize: "11px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f3f4f6", color: "#1f2937" }}>
                <th
                  style={{
                    textAlign: "left",
                    padding: "6px 6px",
                    fontWeight: 700,
                    fontSize: "11px",
                  }}
                >
                  P Mode
                </th>
                <th
                  style={{
                    textAlign: "center",
                    padding: "6px 4px",
                    fontWeight: 700,
                    fontSize: "11px",
                  }}
                >
                  I#
                </th>
                <th
                  style={{
                    textAlign: "center",
                    padding: "6px 4px",
                    fontWeight: 700,
                    fontSize: "11px",
                  }}
                >
                  U#
                </th>
                <th
                  style={{
                    textAlign: "right",
                    padding: "6px 6px",
                    fontWeight: 700,
                    fontSize: "11px",
                  }}
                >
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #eceff1" }}>
                <td style={{ padding: "8px 6px", color: "#374151" }}>{paymentMode}</td>
                <td style={{ padding: "8px 4px", textAlign: "center", color: "#374151" }}>
                  {itemCount}
                </td>
                <td style={{ padding: "8px 4px", textAlign: "center", color: "#374151" }}>
                  {totalUnits}
                </td>
                <td
                  style={{
                    padding: "8px 6px",
                    textAlign: "right",
                    fontWeight: 700,
                    color: "#111827",
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatINR(grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Items Table: Name | Price | Qty | Total */}
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "11px",
              tableLayout: "fixed",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f3f4f6", color: "#1f2937" }}>
                <th
                  style={{
                    width: "36%",
                    textAlign: "left",
                    padding: "6px 6px",
                    fontWeight: 700,
                  }}
                >
                  Name
                </th>
                <th
                  style={{
                    width: "24%",
                    textAlign: "right",
                    padding: "6px 4px",
                    fontWeight: 700,
                  }}
                >
                  Price
                </th>
                <th
                  style={{
                    width: "16%",
                    textAlign: "center",
                    padding: "6px 4px",
                    fontWeight: 700,
                  }}
                >
                  Qty
                </th>
                <th
                  style={{
                    width: "24%",
                    textAlign: "right",
                    padding: "6px 6px",
                    fontWeight: 700,
                  }}
                >
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {lineItems.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    style={{
                      textAlign: "center",
                      padding: "16px 6px",
                      color: "#9ca3af",
                    }}
                  >
                    No line items recorded.
                  </td>
                </tr>
              ) : (
                lineItems.map((item, idx) => (
                  <tr
                    key={`${item.id ?? "line"}-${item.name}-${idx}`}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      verticalAlign: "top",
                    }}
                  >
                    <td
                      style={{
                        padding: "7px 4px 7px 6px",
                        color: "#374151",
                        lineHeight: 1.35,
                        wordBreak: "break-word",
                      }}
                    >
                      <div>{item.name}</div>
                      {Number(item.gst) > 0 && (
                        <div style={{ fontSize: "9.5px", color: "#9ca3af", marginTop: "1px" }}>
                          GST {item.gst}%
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "7px 4px",
                        textAlign: "right",
                        color: "#374151",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatINR(item.price)}
                    </td>
                    <td
                      style={{
                        padding: "7px 4px",
                        textAlign: "center",
                        color: "#374151",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatReceiptQty(item.qty)}
                    </td>
                    <td
                      style={{
                        padding: "7px 6px 7px 4px",
                        textAlign: "right",
                        color: "#111827",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Totals Section */}
          <div
            style={{
              borderTop: "1.5px solid #1f2937",
              marginTop: "6px",
              paddingTop: "10px",
              fontSize: "11.5px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "3px 6px",
                color: "#4b5563",
              }}
            >
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>

            {totalGst > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "3px 6px",
                  color: "#4b5563",
                }}
              >
                <span>GST</span>
                <span>{formatINR(totalGst)}</span>
              </div>
            )}

            {discountAmount > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "3px 6px",
                  color: "#047857",
                }}
              >
                <span>Discount</span>
                <span>-{formatINR(discountAmount)}</span>
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "5px 6px 8px",
                fontWeight: 700,
                fontSize: "12.5px",
                color: "#111827",
              }}
            >
              <span>Grand Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>

            {paymentMode === "Cash" && (
              <div
                style={{
                  borderTop: "1px solid #e5e7eb",
                  paddingTop: "7px",
                  fontSize: "11px",
                  color: "#374151",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "18px",
                    padding: "2px 6px",
                  }}
                >
                  <span style={{ color: "#4b5563" }}>Cash Received</span>
                  <span style={{ minWidth: "74px", textAlign: "right" }}>
                    {formatINR(cashReceivedDisplay)}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "18px",
                    padding: "2px 6px",
                  }}
                >
                  <span style={{ color: "#4b5563" }}>Change Amount</span>
                  <span style={{ minWidth: "74px", textAlign: "right" }}>
                    {formatINR(changeDisplay)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Receipt Footer */}
          <div style={{ textAlign: "center", marginTop: "22px" }}>
            <div style={{ fontSize: "11px", color: "#4b5563" }}>Thank You! Visit again!</div>
            <div
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "#9ca3af",
                marginTop: "6px",
              }}
            >
              {STORE_NAME}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar (hidden when printing) */}
      <div className="bg-white border-t border-slate-200 px-3 sm:px-3.5 py-3 space-y-2.5 print:hidden">
        {status && (
          <Alert
            type={status.type}
            showIcon
            closable
            onClose={() => setStatus(null)}
            message={
              <div className="text-xs space-y-2 break-words">
                <div>{status.text}</div>
                {status.chatUrl && (
                  <Button
                    size="small"
                    type="primary"
                    block
                    icon={<WhatsAppOutlined />}
                    style={{ backgroundColor: "#16A34A", borderColor: "#16A34A" }}
                    onClick={() => window.open(status.chatUrl, "_blank", "noopener,noreferrer")}
                  >
                    Open WhatsApp Chat to Attach PDF
                  </Button>
                )}
              </div>
            }
          />
        )}

        {/* Direct Customer WhatsApp Phone Input */}
        <Input
          prefix={<PhoneOutlined className="text-slate-400" />}
          placeholder="Customer WhatsApp number (e.g. 9876543210)"
          value={whatsappPhone}
          onChange={(e) => setWhatsappPhone(e.target.value)}
          inputMode="tel"
          allowClear
          size="large"
        />

        {/* Responsive Action Buttons: stacked neatly on mobile, single row on desktop */}
        <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-2">
          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-1.5">
            <Tooltip title="Download receipt PDF">
              <Button
                icon={<DownloadOutlined />}
                loading={busyAction === "pdf"}
                disabled={Boolean(busyAction)}
                onClick={handleDownloadPdf}
                size="middle"
                className="w-full sm:w-auto"
              >
                PDF
              </Button>
            </Tooltip>

            <Tooltip title="Print receipt">
              <Button
                icon={<PrinterOutlined />}
                onClick={() => window.print()}
                disabled={Boolean(busyAction)}
                size="middle"
                className="w-full sm:w-auto"
              >
                Print
              </Button>
            </Tooltip>

            {typeof navigator !== "undefined" && navigator.canShare ? (
              <Tooltip title="Attach PDF via mobile share sheet">
                <Button
                  icon={<ShareAltOutlined />}
                  loading={busyAction === "share"}
                  disabled={Boolean(busyAction)}
                  onClick={handleShareNativeFile}
                  size="middle"
                  className="w-full sm:w-auto"
                >
                  Share
                </Button>
              </Tooltip>
            ) : (
              <Button onClick={onClose} size="middle" className="w-full sm:w-auto">
                Close
              </Button>
            )}
          </div>

          <Button
            type="primary"
            icon={<WhatsAppOutlined />}
            loading={busyAction === "whatsapp"}
            disabled={Boolean(busyAction)}
            onClick={handleSendWhatsApp}
            size="large"
            block
            className="sm:!w-auto"
            style={{ backgroundColor: "#16A34A", borderColor: "#16A34A" }}
          >
            WhatsApp PDF
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default InvoiceModal;
