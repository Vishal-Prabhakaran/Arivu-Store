import React, { useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatINR } from "../utils/formatters";
import InvoiceModal from "./InvoiceModal";

const InvoicesHistoryScreen = () => {
  const { invoices, refreshStoreData } = useStore();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    return (
      (inv.id || "").toLowerCase().includes(q) ||
      (inv.customerName || "").toLowerCase().includes(q)
    );
  });

  const handleRefresh = async () => {
    if (!refreshStoreData) return;
    setErrorMsg("");
    try {
      setRefreshing(true);
      await refreshStoreData();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to refresh invoices.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Invoice History</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search Invoice ID or Customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 border bg-white rounded-lg text-sm w-64"
          />
          {refreshStoreData && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-100 rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between bg-red-50 text-red-800 border border-red-200 p-3 rounded-xl text-sm"
        >
          <span>Error: {errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg("")}
            className="text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b">
            <tr>
              <th className="px-4 py-3">Invoice ID</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-slate-400">
                  No invoices found.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.dbId || inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-emerald-700">{inv.id}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(inv.date).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">{inv.customerName}</td>
                  <td className="px-4 py-3">{inv.paymentMode}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatINR(inv.grandTotal)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(inv)}
                      className="text-emerald-700 font-medium hover:underline"
                    >
                      View / Reprint
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && <InvoiceModal invoice={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default InvoicesHistoryScreen;