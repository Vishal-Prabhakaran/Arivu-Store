import React from "react";
import { useStore } from "../context/StoreContext";
import { formatINR, formatQty } from "../utils/formatters";

const DashboardScreen = () => {
  const { items, invoices, setActiveScreen } = useStore();

  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const lowStockItems = items.filter((item) => item.stock <= item.minStock);

  const itemSalesMap = {};
  invoices.forEach((inv) => {
    inv.items.forEach((line) => {
      itemSalesMap[line.name] = (itemSalesMap[line.name] || 0) + line.lineTotal;
    });
  });

  const topItems = Object.entries(itemSalesMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Store Overview</h2>
          <p className="text-sm text-slate-500">Real-time snapshot of Arivu Store operations</p>
        </div>
        <button
          onClick={() => setActiveScreen("billing")}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm"
        >
          + New Bill (POS)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Sales</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatINR(totalRevenue)}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Bills Generated</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{invoices.length}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Active SKUs</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{items.length}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Low Stock Alerts</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{lowStockItems.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Low Stock Alerts</h3>
          {lowStockItems.length === 0 ? (
            <p className="text-sm text-emerald-700">All items are well stocked.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between items-center text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{item.name}</p>
                    <p className="text-xs text-slate-500">Min: {formatQty(item.minStock, item.unit)}</p>
                  </div>
                  <span className="bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full font-semibold text-xs">
                    {formatQty(item.stock, item.unit)} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Top Selling Items</h3>
          {topItems.length === 0 ? (
            <p className="text-sm text-slate-500">Complete a bill in Billing / POS to see top performers.</p>
          ) : (
            <div className="space-y-3">
              {topItems.map(([name, total], idx) => (
                <div key={name} className="flex justify-between items-center text-sm">
                  <span className="text-slate-700">{idx + 1}. {name}</span>
                  <span className="font-semibold text-emerald-700">{formatINR(total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardScreen;
