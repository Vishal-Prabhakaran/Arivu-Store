import React from "react";
import { ConfigProvider, App as AntApp, Spin } from "antd";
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
      <div className="min-h-[100dvh] flex flex-col gap-3 items-center justify-center bg-slate-50 text-emerald-800 font-semibold px-4">
        <Spin size="large" />
        <span>Loading Arivu Store...</span>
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
    <div className="min-h-[100dvh] bg-slate-50 flex flex-col overflow-x-clip">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-3 py-3 sm:px-4 sm:py-6 flex-1 min-w-0">
        {renderScreen()}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#047857",
          colorSuccess: "#16a34a",
          borderRadius: 10,
          controlHeight: 38,
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", "Noto Sans Tamil", Roboto, sans-serif',
        },
        components: {
          Button: {
            fontWeight: 600,
          },
          Card: {
            borderRadiusLG: 14,
          },
          Modal: {
            borderRadiusLG: 16,
          },
        },
      }}
    >
      <AntApp>
        <StoreProvider>
          <MainLayout />
        </StoreProvider>
      </AntApp>
    </ConfigProvider>
  );
}