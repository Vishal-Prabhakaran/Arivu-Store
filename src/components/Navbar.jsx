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
    <header className="bg-emerald-800 text-white shadow-md print:hidden">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-white text-emerald-800 font-extrabold rounded-lg px-2.5 py-1 text-lg">
            A
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Arivu Store</h1>
            <p className="text-emerald-200 text-xs">Madurai • POS &amp; ERP</p>
          </div>
        </div>

        <nav className="flex flex-wrap gap-1">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveScreen(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${activeScreen === tab.id
                  ? "bg-white text-emerald-900 shadow-sm"
                  : "text-emerald-100 hover:bg-emerald-700"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs hidden sm:block">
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
