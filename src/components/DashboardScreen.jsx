import React from "react";
import { Button, Tag, Empty } from "antd";
import { PlusOutlined } from "@ant-design/icons";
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
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 !m-0">Store Overview</h2>
          <p className="text-xs sm:text-sm text-slate-500 !mb-0">
            Real-time snapshot of Arivu Store operations
          </p>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => setActiveScreen("billing")}
          className="w-full sm:w-auto"
        >
          New Bill (POS)
        </Button>
      </div>

      {/* 2x2 grid on mobile so all KPIs fit cleanly above the fold */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase !m-0">
            Total Sales
          </p>
          <p className="text-base sm:text-2xl font-bold text-emerald-700 mt-1 !mb-0 truncate">
            {formatINR(totalRevenue)}
          </p>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase !m-0">
            Bills Generated
          </p>
          <p className="text-lg sm:text-2xl font-bold text-slate-800 mt-1 !mb-0">
            {invoices.length}
          </p>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase !m-0">
            Active SKUs
          </p>
          <p className="text-lg sm:text-2xl font-bold text-slate-800 mt-1 !mb-0">
            {items.length}
          </p>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase !m-0">
            Low Stock
          </p>
          <p className="text-lg sm:text-2xl font-bold text-red-600 mt-1 !mb-0">
            {lowStockItems.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm min-w-0">
          <h3 className="font-semibold text-slate-800 mb-3 text-base">Low Stock Alerts</h3>
          {lowStockItems.length === 0 ? (
            <p className="text-sm text-emerald-700 !mb-0">All items are well stocked.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex justify-between items-center gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate !m-0">{item.name}</p>
                    <p className="text-xs text-slate-500 !mb-0">
                      Min: {formatQty(item.minStock, item.unit)}
                    </p>
                  </div>
                  <Tag color="red" className="!m-0 shrink-0 font-semibold">
                    {formatQty(item.stock, item.unit)} left
                  </Tag>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm min-w-0">
          <h3 className="font-semibold text-slate-800 mb-3 text-base">Top Selling Items</h3>
          {topItems.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Complete a bill in Billing / POS to see top performers."
            />
          ) : (
            <div className="space-y-3">
              {topItems.map(([name, total], idx) => (
                <div key={name} className="flex justify-between items-center gap-2 text-sm">
                  <span className="text-slate-700 truncate min-w-0">
                    {idx + 1}. {name}
                  </span>
                  <span className="font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                    {formatINR(total)}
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

export default DashboardScreen;
