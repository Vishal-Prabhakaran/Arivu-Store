import React from "react";
import { useStore } from "../context/StoreContext";
import { exportToCSV, formatINR } from "../utils/formatters";

const ReportsScreen = () => {
  const { invoices, items } = useStore();

  const paymentTotals = invoices.reduce((acc, inv) => {
    acc[inv.paymentMode] = (acc[inv.paymentMode] || 0) + inv.grandTotal;
    return acc;
  }, {});

  const categoryTotals = {};
  invoices.forEach((inv) => {
    inv.items.forEach((line) => {
      categoryTotals[line.category] = (categoryTotals[line.category] || 0) + line.lineTotal;
    });
  });

  const handleExportSales = () => {
    exportToCSV(
      "arivu_sales_report.csv",
      ["Invoice ID", "Date", "Customer", "Payment Mode", "Subtotal", "GST", "Discount", "Grand Total"],
      invoices.map((inv) => [
        inv.id,
        new Date(inv.date).toLocaleString(),
        inv.customerName,
        inv.paymentMode,
        inv.subtotal.toFixed(2),
        inv.totalGst.toFixed(2),
        inv.discountAmount.toFixed(2),
        inv.grandTotal.toFixed(2),
      ])
    );
  };

  const handleExportInventory = () => {
    exportToCSV(
      "arivu_inventory_report.csv",
      ["SKU", "Item Name", "Category", "Unit", "Price", "GST %", "Current Stock", "Min Stock"],
      items.map((i) => [i.sku, i.name, i.category, i.unit, i.price, i.gst, i.stock, i.minStock])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Reports Maintenance</h2>
        <div className="flex gap-2">
          <button
            onClick={handleExportSales}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-lg text-sm font-medium"
          >
            Export Sales CSV
          </button>
          <button
            onClick={handleExportInventory}
            className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-2 rounded-lg text-sm font-medium"
          >
            Export Stock CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Payment Mode Breakdown</h3>
          <div className="space-y-2 text-sm">
            {["Cash", "UPI", "Card"].map((mode) => (
              <div key={mode} className="flex justify-between py-2 border-b last:border-0">
                <span>{mode}</span>
                <span className="font-bold text-emerald-700">
                  {formatINR(paymentTotals[mode] || 0)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Category Sales</h3>
          {Object.keys(categoryTotals).length === 0 ? (
            <p className="text-sm text-slate-400">No sales data yet.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {Object.entries(categoryTotals).map(([cat, amt]) => (
                <div key={cat} className="flex justify-between py-2 border-b last:border-0">
                  <span>{cat}</span>
                  <span className="font-semibold">{formatINR(amt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsScreen;
