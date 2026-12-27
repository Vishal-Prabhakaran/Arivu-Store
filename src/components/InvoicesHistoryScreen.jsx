import React, { useState, useMemo } from "react";
import { Input, Button, Table, Tag, Alert, Empty } from "antd";
import { SearchOutlined, ReloadOutlined, EyeOutlined } from "@ant-design/icons";
import { useStore } from "../context/StoreContext";
import { formatINR } from "../utils/formatters";
import InvoiceModal from "./InvoiceModal";

const InvoicesHistoryScreen = () => {
  const { invoices, refreshStoreData } = useStore();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (inv) =>
        (inv.id || "").toLowerCase().includes(q) ||
        (inv.customerName || "").toLowerCase().includes(q) ||
        (inv.customerPhone || "").toLowerCase().includes(q)
    );
  }, [invoices, search]);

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

  const columns = [
    {
      title: "Invoice ID",
      dataIndex: "id",
      key: "id",
      render: (id) => <span className="font-semibold text-emerald-700">{id}</span>,
    },
    {
      title: "Date & Time",
      dataIndex: "date",
      key: "date",
      render: (date) => (
        <span className="text-slate-600 text-xs">{new Date(date).toLocaleString("en-IN")}</span>
      ),
    },
    {
      title: "Customer",
      dataIndex: "customerName",
      key: "customerName",
    },
    {
      title: "Payment",
      dataIndex: "paymentMode",
      key: "paymentMode",
      render: (mode) => <Tag className="!m-0">{mode}</Tag>,
    },
    {
      title: "Amount",
      dataIndex: "grandTotal",
      key: "grandTotal",
      align: "right",
      render: (val) => <span className="font-bold">{formatINR(val)}</span>,
    },
    {
      title: "Action",
      key: "action",
      align: "right",
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => setSelected(record)}
        >
          View / PDF
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 !m-0">Invoice History</h2>
          <p className="text-xs text-slate-500 !mb-0">{filtered.length} invoices</p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <Input
            size="large"
            allowClear
            prefix={<SearchOutlined className="text-slate-400" />}
            placeholder="Search ID, name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 sm:w-64 min-w-0"
          />
          {refreshStoreData && (
            <Button
              size="large"
              icon={<ReloadOutlined />}
              loading={refreshing}
              onClick={handleRefresh}
              aria-label="Refresh invoices"
              className="shrink-0"
            >
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          )}
        </div>
      </div>

      {errorMsg && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={() => setErrorMsg("")}
          message={errorMsg}
        />
      )}

      {/* Mobile Invoice Cards */}
      <div className="md:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8">
            <Empty description="No invoices found" />
          </div>
        ) : (
          filtered.map((inv) => (
            <div
              key={inv.dbId || inv.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-emerald-700 text-sm !m-0">{inv.id}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 !mb-0">
                    {new Date(inv.date).toLocaleString("en-IN")}
                  </p>
                </div>
                <span className="font-extrabold text-slate-900 text-base whitespace-nowrap">
                  {formatINR(inv.grandTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs text-slate-700 truncate">
                    {inv.customerName || "Walk-in Customer"}
                  </span>
                  <Tag className="!m-0 !text-[10px] shrink-0">{inv.paymentMode}</Tag>
                </div>

                <Button
                  type="primary"
                  ghost
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => setSelected(inv)}
                  className="shrink-0"
                >
                  View / PDF
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Ant Design Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <Table
          rowKey={(record) => record.dbId || record.id}
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 12, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty description="No invoices found" /> }}
          size="middle"
        />
      </div>

      {selected && <InvoiceModal invoice={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default InvoicesHistoryScreen;
