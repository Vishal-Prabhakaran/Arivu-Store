import React from "react";
import { useStore } from "../context/StoreContext";

const Navbar = () => {
  const { user, logout, activeScreen, setActiveScreen } = useStore();

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "billing", label: "Billing / POS" },
    { id: "inventory", label: "Inventory" },
    { id: "invoices", label: "Invoices" },
    { id: "reports", label: "Reports" },
  ];

  return (
    <header className="sticky top-0 z-30 bg-emerald-800 text-white shadow-md print:hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
        {/* Top Row on mobile: Brand + Logout */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-white text-emerald-800 font-extrabold rounded-lg px-2.5 py-1 text-base sm:text-lg leading-none shrink-0">
              A
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg leading-tight truncate">Arivu Store</h1>
              <p className="text-emerald-200 text-[11px] sm:text-xs truncate">Madurai • POS &amp; ERP</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 md:hidden shrink-0">
            <button
              onClick={logout}
              className="bg-emerald-900 hover:bg-red-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation: single-line horizontal scroll on mobile */}
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full min-w-0 pb-0.5 md:w-auto md:pb-0">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveScreen(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition ${
                activeScreen === tab.id
                  ? "bg-white text-emerald-900 shadow-sm"
                  : "text-emerald-100 hover:bg-emerald-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Desktop User + Logout */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <div className="text-right text-xs">
            <p className="font-semibold">{user?.username}</p>
            <p className="text-emerald-200">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="bg-emerald-900 hover:bg-red-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
