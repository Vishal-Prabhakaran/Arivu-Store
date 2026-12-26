import React, { useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatINR, formatQty } from "../utils/formatters";
import InvoiceModal from "./InvoiceModal";

const KG_PRESETS = [
  { label: "100g", value: 0.1 },
  { label: "250g", value: 0.25 },
  { label: "500g", value: 0.5 },
  { label: "1kg", value: 1 },
  { label: "2kg", value: 2 },
  { label: "5kg", value: 5 },
];

const round2 = (n) => Number(Number(n || 0).toFixed(2));

const normalizeInvoice = (inv) => {
  if (!inv) return null;
  return {
    ...inv,
    id: inv.id || inv.invoice_number,
    date: inv.date || inv.created_at || new Date().toISOString(),
    cashier: inv.cashier || inv.cashier_name || "Staff",
    customerName: inv.customerName ?? inv.customer_name ?? "Walk-in Customer",
    customerPhone: inv.customerPhone ?? inv.customer_phone ?? "-",
    subtotal: Number(inv.subtotal ?? 0),
    totalGst: Number(inv.totalGst ?? inv.total_gst ?? 0),
    discountAmount: Number(inv.discountAmount ?? inv.discount_amount ?? 0),
    grandTotal: Number(inv.grandTotal ?? inv.grand_total ?? 0),
    paymentMode: inv.paymentMode || inv.payment_mode || "Cash",
    change: Number(inv.change ?? inv.change_due ?? 0),
    items: Array.isArray(inv.items) ? inv.items : [],
  };
};

const BillingScreen = () => {
  const { items, createInvoice } = useStore();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountType, setDiscountType] = useState("amount");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [cashReceived, setCashReceived] = useState("");
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.sku && item.sku.toLowerCase().includes(search.toLowerCase()))
  );

  const buildLine = (item, qty) => {
    const lineSubtotal = round2(qty * item.price);
    const lineGst = round2((lineSubtotal * item.gst) / 100);
    return {
      ...item,
      qty,
      lineSubtotal,
      lineGst,
      lineTotal: round2(lineSubtotal + lineGst),
    };
  };

  const addToCart = (item, qtyToAdd) => {
    const qty = Number(qtyToAdd);
    if (qty <= 0) return;
    setErrorMsg("");

    setCart((prev) => {
      const exists = prev.find((c) => c.id === item.id);
      const nextQty = exists ? Number((exists.qty + qty).toFixed(3)) : qty;
      if (nextQty > item.stock) {
        setErrorMsg(
          `Only ${formatQty(item.stock, item.unit)} of ${item.name} available in stock.`
        );
        return prev;
      }
      if (exists) {
        return prev.map((c) => (c.id === item.id ? buildLine(item, nextQty) : c));
      }
      return [...prev, buildLine(item, nextQty)];
    });
  };

  const updateCartQty = (id, newQtyVal) => {
    const qty = Number(newQtyVal);
    setErrorMsg("");
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (qty > c.stock) {
          setErrorMsg(`Max available stock for ${c.name} is ${formatQty(c.stock, c.unit)}.`);
          return c;
        }
        return buildLine(c, Number(qty.toFixed(3)));
      })
    );
  };

  const subtotal = round2(cart.reduce((s, c) => s + c.lineSubtotal, 0));
  const totalGst = round2(cart.reduce((s, c) => s + c.lineGst, 0));
  const grossTotal = round2(subtotal + totalGst);
  const discountAmount =
    discountType === "percent"
      ? round2((grossTotal * Number(discountValue || 0)) / 100)
      : round2(Number(discountValue || 0));
  const grandTotal = Math.max(0, round2(grossTotal - discountAmount));
  const changeDue =
    paymentMode === "Cash" && cashReceived !== ""
      ? Math.max(0, round2(Number(cashReceived) - grandTotal))
      : 0;

  const handleCheckout = async () => {
    if (cart.length === 0 || submitting) return;
    setErrorMsg("");

    try {
      setSubmitting(true);
      const inv = await createInvoice({
        cart,
        customerName,
        customerPhone,
        discountType,
        discountValue,
        paymentMode,
        cashReceived,
      });
      setActiveInvoice(normalizeInvoice(inv));
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscountValue(0);
      setCashReceived("");
    } catch (err) {
      setErrorMsg(err?.message || "Failed to generate invoice.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-4">
        <input
          type="text"
          placeholder="Search products or SKU to bill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm shadow-sm"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
          {filteredItems.map((item) => {
            const outOfStock = Number(item.stock) <= 0;
            return (
              <div
                key={item.id}
                className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-semibold text-slate-800 text-sm">{item.name}</h4>
                    <span className="text-xs font-bold text-emerald-700 whitespace-nowrap">
                      {formatINR(item.price)}/{item.unit}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Stock:{" "}
                    <span className={outOfStock ? "text-red-600 font-semibold" : ""}>
                      {formatQty(item.stock, item.unit)}
                    </span>{" "}
                    • GST {item.gst}%
                  </p>
                </div>

                {item.unit === "kg" ? (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {KG_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={outOfStock || item.stock < preset.value}
                        onClick={() => addToCart(item, preset.value)}
                        className="text-xs px-2 py-1 bg-amber-50 hover:bg-amber-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 text-amber-900 rounded font-medium border border-amber-200"
                      >
                        +{preset.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-2 pt-1">
                    {[1, 2, 5].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        disabled={outOfStock || item.stock < cnt}
                        onClick={() => addToCart(item, cnt)}
                        className="text-xs px-3 py-1 bg-blue-50 hover:bg-blue-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 text-blue-900 rounded font-medium border border-blue-200"
                      >
                        +{cnt} pc{cnt > 1 ? "s" : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col gap-4">
        <h3 className="font-bold text-lg text-slate-800 border-b pb-2">
          Current Bill ({cart.length} items)
        </h3>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 text-xs p-2.5 rounded-lg border border-red-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="px-3 py-1.5 border rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Phone (Optional)"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="px-3 py-1.5 border rounded-lg text-sm"
          />
        </div>

        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
          {cart.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">
              Add kg or loose items from the left panel
            </p>
          ) : (
            cart.map((c) => (
              <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 truncate">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatINR(c.price)}/{c.unit} • GST {c.gst}%
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step={c.unit === "kg" ? "0.05" : "1"}
                    min="0"
                    value={c.qty}
                    onChange={(e) => updateCartQty(c.id, e.target.value)}
                    className="w-16 px-1.5 py-1 border rounded text-xs text-center"
                  />
                  <span className="text-xs text-slate-500">{c.unit}</span>
                </div>
                <p className="font-semibold text-slate-800 w-20 text-right">
                  {formatINR(c.lineTotal)}
                </p>
                <button
                  type="button"
                  onClick={() => updateCartQty(c.id, 0)}
                  className="text-red-500 text-xs font-bold px-1"
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t pt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">GST</span>
            <span>{formatINR(totalGst)}</span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-600">Discount</span>
            <div className="flex gap-1">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="border rounded px-1.5 py-0.5 text-xs"
              >
                <option value="amount">₹</option>
                <option value="percent">%</option>
              </select>
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-20 border rounded px-2 py-0.5 text-xs text-right"
              />
            </div>
          </div>

          <div className="flex justify-between text-lg font-bold text-emerald-800 pt-2 border-t">
            <span>Grand Total</span>
            <span>{formatINR(grandTotal)}</span>
          </div>

          <div className="grid grid-cols-3 gap-1 pt-2">
            {["Cash", "UPI", "Card"].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPaymentMode(mode)}
                className={`py-1.5 rounded-lg text-xs font-semibold border ${
                  paymentMode === mode
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {paymentMode === "Cash" && (
            <div className="flex justify-between items-center pt-1">
              <input
                type="number"
                placeholder="Cash Received (₹)"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="w-40 border rounded-lg px-2.5 py-1.5 text-xs"
              />
              <span className="text-xs font-semibold text-slate-700">
                Change: {formatINR(changeDue)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={cart.length === 0 || submitting}
            className="w-full mt-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold py-2.5 rounded-xl transition"
          >
            {submitting ? "Saving Invoice..." : "Generate Invoice & Print"}
          </button>
        </div>
      </div>

      {activeInvoice && (
        <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
      )}
    </div>
  );
};

export default BillingScreen;