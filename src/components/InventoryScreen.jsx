import React, { useState } from "react";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/seedData";
import { formatINR, formatQty } from "../utils/formatters";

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

const IconPlus = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" />
  </svg>
);

const IconCheck = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

const IconEdit = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
  </svg>
);

const IconTrash = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
      clipRule="evenodd"
    />
  </svg>
);

const IconClose = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
      clipRule="evenodd"
    />
  </svg>
);

const IconSpinner = () => (
  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);

const InventoryScreen = () => {
  const { items, addItem, updateItem, deleteItem } = useStore();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [unitFilter, setUnitFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  const categoryOptions = Array.from(
    new Set([
      "All",
      ...CATEGORIES.filter((c) => c !== "All"),
      ...items.map((item) => item.category).filter(Boolean),
    ])
  );

  const filtered = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.sku || "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesUnit = unitFilter === "all" || item.unit === unitFilter;
    return matchesSearch && matchesCategory && matchesUnit;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(null);

    const price = Number(form.price);
    const stock = Number(form.stock);
    const gst = Number(form.gst);
    const minStock = Number(form.minStock || 5);

    if (!form.name.trim()) {
      showNotice("error", "Item name is required.");
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      showNotice("error", "Please enter a valid non-negative price.");
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      showNotice("error", "Please enter a valid non-negative stock quantity.");
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      price,
      gst: Number.isNaN(gst) ? 0 : gst,
      stock,
      minStock: Number.isNaN(minStock) ? 5 : minStock,
      sku: (form.sku || "").trim() || `SKU-${Math.floor(100 + Math.random() * 900)}`,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateItem({ ...payload, id: editingId });
        setEditingId(null);
        showNotice("success", `Updated "${payload.name}" in inventory.`);
      } else {
        await addItem(payload);
        showNotice("success", `Added "${payload.name}" to inventory.`);
      }
      setForm(emptyForm);
    } catch (err) {
      showNotice("error", getErrorMessage(err, "Failed to save inventory item."));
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
  };

  const handleDelete = async (item) => {
    setNotice(null);
    try {
      setDeletingId(item.id);
      await deleteItem(item.id);
      if (editingId === item.id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      showNotice("success", `Deleted "${item.name}".`);
    } catch (err) {
      showNotice("error", getErrorMessage(err, `Failed to delete "${item.name}".`));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">Inventory Management</h2>

      {notice && (
        <div
          role="alert"
          className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-sm ${
            notice.type === "error"
              ? "bg-red-50 text-red-800 border-red-200"
              : "bg-emerald-50 text-emerald-800 border-emerald-200"
          }`}
        >
          <div>
            <span className="font-semibold">
              {notice.type === "error" ? "Error: " : "Success: "}
            </span>
            {notice.message}
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            title="Dismiss"
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <IconClose />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <input
          type="text"
          placeholder="Basmati Rice"
          title="Item Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
          required
        />
        <select
          title="Category"
          aria-label="Category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          {CATEGORIES.filter((c) => c !== "All").map((cat) => (
            <option key={cat}>{cat}</option>
          ))}
        </select>
        <select
          title="Unit"
          aria-label="Unit"
          value={form.unit}
          onChange={(e) => setForm({ ...form, unit: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="kg">kg</option>
          <option value="pcs">pcs</option>
        </select>
        <input
          type="number"
          step="0.01"
          placeholder={form.unit === "kg" ? "₹ / kg" : "₹ / pc"}
          title="Price"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
          required
        />
        <input
          type="number"
          step="0.01"
          placeholder="Stock"
          title="Current Stock"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
          required
        />
        <input
          type="number"
          placeholder="Min Alert"
          title="Minimum Stock Alert"
          value={form.minStock}
          onChange={(e) => setForm({ ...form, minStock: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
        />
        <select
          title="GST"
          aria-label="GST"
          value={form.gst}
          onChange={(e) => setForm({ ...form, gst: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value={0}>0%</option>
          <option value={5}>5%</option>
          <option value={12}>12%</option>
          <option value={18}>18%</option>
        </select>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            title={editingId ? "Update" : "Add"}
            aria-label={editingId ? "Update item" : "Add item"}
            className="flex-1 flex items-center justify-center bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white rounded-lg py-2"
          >
            {saving ? <IconSpinner /> : editingId ? <IconCheck /> : <IconPlus />}
          </button>
          {editingId && (
            <button
              type="button"
              disabled={saving}
              title="Cancel"
              aria-label="Cancel editing"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setNotice(null);
              }}
              className="px-3 flex items-center justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg"
            >
              <IconClose />
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="Search / SKU..."
          title="Search item name or SKU"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[220px] px-3 py-2 border bg-white rounded-lg text-sm"
        />
        <select
          title="Filter by Category"
          aria-label="Filter by Category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 border bg-white rounded-lg text-sm"
        >
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          title="Filter by Unit"
          aria-label="Filter by Unit"
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="px-3 py-2 border bg-white rounded-lg text-sm"
        >
          <option value="all">All</option>
          <option value="kg">kg</option>
          <option value="pcs">pcs</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Rate</th>
              <th className="px-4 py-3">GST</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{item.name}</td>
                <td className="px-4 py-3 text-slate-600">{item.category}</td>
                <td className="px-4 py-3">
                  <span
                    title={item.unit === "kg" ? "Weight (kg)" : "Pieces (pcs)"}
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.unit === "kg"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {item.unit}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium">
                  {formatINR(item.price)}/{item.unit}
                </td>
                <td className="px-4 py-3">{item.gst}%</td>
                <td className="px-4 py-3">
                  <span
                    title={`Min: ${formatQty(item.minStock, item.unit)}`}
                    className={
                      item.stock <= item.minStock ? "text-red-600 font-bold" : "text-slate-700"
                    }
                  >
                    {formatQty(item.stock, item.unit)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      title="Edit"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                    >
                      <IconEdit />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      title="Delete"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === item.id ? <IconSpinner /> : <IconTrash />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InventoryScreen;