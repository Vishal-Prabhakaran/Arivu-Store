import React from "react";
import { Button, Empty } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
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
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 !m-0">Reports Maintenance</h2>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleExportSales}
            size="middle"
          >
            Sales CSV
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExportInventory}
            size="middle"
          >
            Stock CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <h3 className="font-semibold text-slate-800 mb-3 text-base">Payment Mode Breakdown</h3>
          <div className="space-y-1 text-sm">
            {["Cash", "UPI", "Card"].map((mode) => (
              <div
                key={mode}
                className="flex justify-between items-center py-2.5 border-b border-slate-100 last:border-0"
              >
                <span className="text-slate-700">{mode}</span>
                <span className="font-bold text-emerald-700 whitespace-nowrap">
                  {formatINR(paymentTotals[mode] || 0)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <h3 className="font-semibold text-slate-800 mb-3 text-base">Category Sales</h3>
          {Object.keys(categoryTotals).length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No sales data yet" />
          ) : (
            <div className="space-y-1 text-sm">
              {Object.entries(categoryTotals).map(([cat, amt]) => (
                <div
                  key={cat}
                  className="flex justify-between items-center gap-2 py-2.5 border-b border-slate-100 last:border-0"
                >
                  <span className="text-slate-700 truncate min-w-0">{cat}</span>
                  <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
                    {formatINR(amt)}
                  </span>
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
