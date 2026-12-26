import React from "react";
import { StoreProvider, useStore } from "./context/StoreContext";
import LoginScreen from "./components/LoginScreen";
import Navbar from "./components/Navbar";
import DashboardScreen from "./components/DashboardScreen";
import InventoryScreen from "./components/InventoryScreen";
import BillingScreen from "./components/BillingScreen";
import InvoicesHistoryScreen from "./components/InvoicesHistoryScreen";
import ReportsScreen from "./components/ReportsScreen";

const MainLayout = () => {
  const { user, authLoading, activeScreen } = useStore();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-emerald-800 font-semibold">
        Loading Arivu Store...
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  const renderScreen = () => {
    switch (activeScreen) {
      case "billing":
        return <BillingScreen />;
      case "inventory":
        return <InventoryScreen />;
      case "invoices":
        return <InvoicesHistoryScreen />;
      case "reports":
        return <ReportsScreen />;
      case "dashboard":
      default:
        return <DashboardScreen />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        {renderScreen()}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MainLayout />
    </StoreProvider>
  );
}