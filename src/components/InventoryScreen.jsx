import React, { useState, useMemo } from "react";
import {
  Button,
  Input,
  Select,
  Tag,
  Alert,
  Table,
  Popconfirm,
  Empty,
  App as AntApp,
} from "antd";
import {
  PlusOutlined,
  CheckOutlined,
  EditOutlined,
  DeleteOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/seedData";
import { formatINR, formatQty } from "../utils/formatters";
import VoiceSearchInput from "./VoiceSearchInput";
import { matchesGroceryQuery } from "../utils/grocerySearch";

const emptyForm = {
  name: "",
  category: "Grains & Rice",
  unit: "kg",
  price: "",
  gst: 0,
  stock: "",
  minStock: 10,
  sku: "",
};

const getErrorMessage = (err, fallback) => {
  if (!err) return fallback;
  const parts = [err.message, err.details, err.hint].filter(Boolean);
  return parts.length ? parts.join(" — ") : fallback;
};

const InventoryScreen = () => {
  const { items, addItem, updateItem, deleteItem } = useStore();
  const { message } = AntApp.useApp();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [unitFilter, setUnitFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([
          "All",
          ...CATEGORIES.filter((c) => c !== "All"),
          ...items.map((item) => item.category).filter(Boolean),
        ])
      ),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchesUnit = unitFilter === "all" || item.unit === unitFilter;
      if (!matchesCategory || !matchesUnit) return false;
      return matchesGroceryQuery(item, search);
    });
  }, [items, search, categoryFilter, unitFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(null);

    const price = Number(form.price);
    const stock = Number(form.stock);
    const gst = Number(form.gst);
    const minStock = Number(form.minStock || 5);

    if (!form.name.trim()) {
      setNotice({ type: "error", message: "Item name is required." });
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setNotice({ type: "error", message: "Please enter a valid non-negative price." });
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setNotice({ type: "error", message: "Please enter a valid non-negative stock quantity." });
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      price,
      gst: Number.isNaN(gst) ? 0 : gst,
      stock: Number(stock.toFixed(3)),
      minStock: Number.isNaN(minStock) ? 5 : minStock,
      sku: (form.sku || "").trim() || `SKU-${Math.floor(100 + Math.random() * 900)}`,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateItem({ ...payload, id: editingId });
        setEditingId(null);
        message.success(`Updated "${payload.name}"`);
      } else {
        await addItem(payload);
        message.success(`Added "${payload.name}"`);
      }
      setForm(emptyForm);
      setMobileFormOpen(false);
    } catch (err) {
      setNotice({ type: "error", message: getErrorMessage(err, "Failed to save inventory item.") });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setNotice(null);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      price: item.price,
      gst: item.gst,
      stock: item.stock,
      minStock: item.minStock,
      sku: item.sku || "",
    });
    setEditingId(item.id);
    setMobileFormOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleDelete = async (item) => {
    setNotice(null);
    try {
      setDeletingId(item.id);
      await deleteItem(item.id);
      if (editingId === item.id) {
        setEditingId(null);
        setForm(emptyForm);
        setMobileFormOpen(false);
      }
      message.success(`Deleted "${item.name}"`);
    } catch (err) {
      setNotice({
        type: "error",
        message: getErrorMessage(err, `Failed to delete "${item.name}".`),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const columns = [
    {
      title: "Item",
      dataIndex: "name",
      key: "name",
      render: (text, record) => (
        <div>
          <div className="font-semibold text-slate-800">{text}</div>
          {record.sku && <div className="text-[11px] text-slate-400">{record.sku}</div>}
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
    },
    {
      title: "Unit",
      dataIndex: "unit",
      key: "unit",
      render: (unit) => (
        <Tag color={unit === "kg" ? "gold" : "blue"} className="!m-0">
          {unit}
        </Tag>
      ),
    },
    {
      title: "Rate",
      key: "price",
      render: (_, record) => (
        <span className="font-semibold text-emerald-700">
          {formatINR(record.price)}/{record.unit}
        </span>
      ),
    },
    {
      title: "GST",
      dataIndex: "gst",
      key: "gst",
      render: (gst) => `${gst}%`,
    },
    {
      title: "Stock",
      key: "stock",
      render: (_, record) => {
        const low = record.stock <= record.minStock;
        return (
          <Tag color={low ? "red" : "default"} className="!m-0 font-semibold">
            {formatQty(record.stock, record.unit)}
          </Tag>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      render: (_, record) => (
        <div className="inline-flex items-center gap-1">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            aria-label={`Edit ${record.name}`}
            className="!text-emerald-700"
          />
          <Popconfirm
            title={`Delete "${record.name}"?`}
            okText="Delete"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(record)}
          >
            <Button
              type="text"
              danger
              loading={deletingId === record.id}
              icon={<DeleteOutlined />}
              aria-label={`Delete ${record.name}`}
            />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 !m-0">
            Inventory Management
          </h2>
          <p className="text-xs text-slate-500 !mb-0">{items.length} products in store</p>
        </div>

        <Button
          type="primary"
          icon={mobileFormOpen && !editingId ? <CloseOutlined /> : <PlusOutlined />}
          onClick={() => {
            if (mobileFormOpen && !editingId) {
              setMobileFormOpen(false);
            } else {
              setEditingId(null);
              setForm(emptyForm);
              setMobileFormOpen(true);
            }
          }}
          className="md:!hidden shrink-0"
        >
          {mobileFormOpen && !editingId ? "Close" : "Add Item"}
        </Button>
      </div>

      {notice && (
        <Alert
          type={notice.type}
          showIcon
          closable
          onClose={() => setNotice(null)}
          message={notice.message}
        />
      )}

      {/* Add / Edit Item Form — collapsible on mobile, always shown on md+ */}
      <form
        onSubmit={handleSubmit}
        className={`${
          mobileFormOpen ? "grid" : "hidden"
        } md:grid bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3`}
      >
        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between -mb-1 md:hidden">
          <h3 className="text-sm font-bold text-slate-800 !m-0">
            {editingId ? "Edit Item" : "Add New Item"}
          </h3>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Item Name</label>
          <Input
            placeholder="e.g. Basmati Rice"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Category</label>
          <Select
            className="w-full"
            aria-label="Category"
            value={form.category}
            onChange={(val) => setForm({ ...form, category: val })}
            options={CATEGORIES.filter((c) => c !== "All").map((cat) => ({
              value: cat,
              label: cat,
            }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Unit</label>
            <Select
              className="w-full"
              aria-label="Unit"
              value={form.unit}
              onChange={(val) => setForm({ ...form, unit: val })}
              options={[
                { value: "kg", label: "kg" },
                { value: "pcs", label: "pcs" },
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">GST</label>
            <Select
              className="w-full"
              aria-label="GST"
              value={Number(form.gst)}
              onChange={(val) => setForm({ ...form, gst: val })}
              options={[
                { value: 0, label: "0%" },
                { value: 5, label: "5%" },
                { value: 12, label: "12%" },
                { value: 18, label: "18%" },
              ]}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Rate ({form.unit === "kg" ? "₹ / kg" : "₹ / pc"})
          </label>
          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder={form.unit === "kg" ? "₹ / kg" : "₹ / pc"}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Current Stock ({form.unit})
          </label>
          <Input
            type="number"
            inputMode="decimal"
            step="0.001"
            min="0"
            placeholder={form.unit === "kg" ? "e.g. 25.5" : "e.g. 40"}
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Min Stock Alert
          </label>
          <Input
            type="number"
            inputMode="decimal"
            step="0.001"
            min="0"
            placeholder="Min Alert"
            value={form.minStock}
            onChange={(e) => setForm({ ...form, minStock: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            SKU (Optional)
          </label>
          <Input
            placeholder="Auto-generated if empty"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
          />
        </div>

        <div className="flex items-end gap-2">
          <Button
            type="primary"
            htmlType="submit"
            loading={saving}
            block
            icon={editingId ? <CheckOutlined /> : <PlusOutlined />}
          >
            {editingId ? "Update" : "Add Item"}
          </Button>
          {(editingId || mobileFormOpen) && (
            <Button
              disabled={saving}
              icon={<CloseOutlined />}
              aria-label="Cancel"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setMobileFormOpen(false);
                setNotice(null);
              }}
            />
          )}
        </div>
      </form>

      {/* Search (with voice!) & Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="flex-1">
          <VoiceSearchInput
            value={search}
            onChange={setSearch}
            items={items}
            placeholder="Search or speak (தமிழ் / English)..."
            ariaLabel="Search inventory items"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 min-w-0">
          <Select
            size="large"
            aria-label="Filter by Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-full min-w-0 sm:w-auto sm:min-w-[160px]"
            options={categoryOptions.map((cat) => ({ value: cat, label: cat }))}
          />
          <Select
            size="large"
            aria-label="Filter by Unit"
            value={unitFilter}
            onChange={setUnitFilter}
            className="w-full min-w-0 sm:w-auto sm:min-w-[120px]"
            options={[
              { value: "all", label: "All Units" },
              { value: "kg", label: "kg" },
              { value: "pcs", label: "pcs" },
            ]}
          />
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className="md:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8">
            <Empty description="No matching inventory items" />
          </div>
        ) : (
          filtered.map((item) => {
            const lowStock = item.stock <= item.minStock;
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-slate-900 text-sm leading-snug !m-0">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 !mb-0">
                      {item.category}
                      {item.sku ? ` • ${item.sku}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-emerald-700 whitespace-nowrap">
                    {formatINR(item.price)}/{item.unit}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center flex-wrap gap-1.5 text-xs">
                    <Tag color={item.unit === "kg" ? "gold" : "blue"} className="!m-0">
                      {item.unit}
                    </Tag>
                    <span className="text-slate-500">GST {item.gst}%</span>
                    <Tag color={lowStock ? "red" : "default"} className="!m-0 font-semibold">
                      Stock: {formatQty(item.stock, item.unit)}
                    </Tag>
                  </div>

                  <div className="inline-flex items-center gap-1 shrink-0">
                    <Button
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="!text-emerald-700"
                    />
                    <Popconfirm
                      placement="topRight"
                      title={`Delete "${item.name}"?`}
                      okText="Delete"
                      cancelText="Cancel"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(item)}
                    >
                      <Button
                        size="small"
                        danger
                        loading={deletingId === item.id}
                        icon={<DeleteOutlined />}
                        aria-label={`Delete ${item.name}`}
                      />
                    </Popconfirm>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Ant Design Table View */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 12, hideOnSinglePage: true }}
          size="middle"
        />
      </div>
    </div>
  );
};

export default InventoryScreen;
