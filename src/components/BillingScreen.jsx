import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Button,
  Input,
  Select,
  Tag,
  Badge,
  Segmented,
  Drawer,
  Alert,
  Empty,
  Popconfirm,
  App as AntApp,
} from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  ShoppingCartOutlined,
  AppstoreOutlined,
  ArrowRightOutlined,
  ClearOutlined,
  PrinterOutlined,
  UserOutlined,
  PhoneOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/seedData";
import {
  formatINR,
  formatQty,
  splitKgAndGrams,
  combineKgAndGrams,
  formatWeightBreakdown,
} from "../utils/formatters";
import InvoiceModal from "./InvoiceModal";
import VoiceSearchInput from "./VoiceSearchInput";
import { matchesGroceryQuery } from "../utils/grocerySearch";

const round2 = (n) => Number(Number(n || 0).toFixed(2));

const normalizeInvoice = (inv) => {
  if (!inv) return null;
  return {
    ...inv,
    id: inv.id || inv.invoice_number,
    date: inv.date || inv.created_at || new Date().toISOString(),
    cashier: inv.cashier || inv.cashier_name || "Staff",
    customerName: inv.customerName ?? inv.customer_name ?? "Walk-in Customer",
    customerPhone: inv.customerPhone ?? inv.customer_phone ?? "-",
    subtotal: Number(inv.subtotal ?? 0),
    totalGst: Number(inv.totalGst ?? inv.total_gst ?? 0),
    discountAmount: Number(inv.discountAmount ?? inv.discount_amount ?? 0),
    grandTotal: Number(inv.grandTotal ?? inv.grand_total ?? 0),
    paymentMode: inv.paymentMode || inv.payment_mode || "Cash",
    cashReceived: Number(inv.cashReceived ?? inv.cash_received ?? 0),
    change: Number(inv.change ?? inv.change_due ?? 0),
    items: Array.isArray(inv.items) ? inv.items : [],
  };
};

const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return isDesktop;
};

const sanitizeDecimalInput = (val) => {
  if (val === "") return "";
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) return "";
  return val;
};

const sanitizeIntInput = (val) => {
  if (val === "") return "";
  return val.replace(/[^0-9]/g, "");
};

const ItemQtyCalculator = ({ item, existingQty, onAdd, onReplace, onClose, isSheet = false }) => {
  const [kgInput, setKgInput] = useState("");
  const [gInput, setGInput] = useState("");
  const [pcsInput, setPcsInput] = useState("");
  const firstInputRef = useRef(null);

  useEffect(() => {
    setKgInput("");
    setGInput("");
    setPcsInput("");
    if (isSheet) return undefined;
    const timer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, [item.id, isSheet]);

  const isKg = item.unit === "kg";
  const computedQty = isKg
    ? combineKgAndGrams(kgInput, gInput)
    : Math.max(0, Math.floor(Number(pcsInput || 0)));

  const lineSubtotal = round2(computedQty * item.price);
  const lineGst = round2((lineSubtotal * item.gst) / 100);
  const lineTotal = round2(lineSubtotal + lineGst);

  const nextTotalIfAdded = Number((existingQty + computedQty).toFixed(3));
  const exceedsAddStock = nextTotalIfAdded > item.stock;
  const exceedsReplaceStock = computedQty > item.stock;
  const remainingAfterAdd = Math.max(0, Number((item.stock - nextTotalIfAdded).toFixed(3)));
  const isValidQty = computedQty > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidQty || exceedsAddStock) return;
    onAdd(item, computedQty);
  };

  const handleReplaceClick = () => {
    if (!isValidQty || exceedsReplaceStock) return;
    onReplace(item, computedQty);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        isSheet
          ? "space-y-3 pb-safe"
          : "bg-white rounded-2xl border-2 border-emerald-600/30 shadow-md p-4 space-y-3"
      }
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Tag color={isKg ? "gold" : "blue"} className="!m-0 !text-[10px] !font-semibold">
              {isKg ? "Weight (kg / g)" : "Piece (pcs)"}
            </Tag>
            {existingQty > 0 && (
              <Tag color="green" className="!m-0 !text-[10px] !font-semibold">
                In bill: {isKg ? formatWeightBreakdown(existingQty) : `${existingQty} pcs`}
              </Tag>
            )}
          </div>
          <h4 className="font-bold text-slate-900 text-base mt-1 leading-snug">{item.name}</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Rate:{" "}
            <span className="font-semibold text-emerald-700">
              {formatINR(item.price)}/{item.unit}
            </span>
            {" • "}Stock:{" "}
            <span className="font-medium text-slate-700">{formatQty(item.stock, item.unit)}</span>
            {" • "}GST {item.gst}%
          </p>
        </div>

        {!isSheet && (
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined />}
            onClick={onClose}
            aria-label="Close item calculator"
          />
        )}
      </div>

      {/* Manual Inputs */}
      {isKg ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="manual-kg-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Kilograms (kg)
            </label>
            <Input
              ref={firstInputRef}
              id="manual-kg-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              size="large"
              placeholder="0"
              suffix={<span className="text-xs font-bold text-slate-400">kg</span>}
              value={kgInput}
              onChange={(e) => setKgInput(sanitizeDecimalInput(e.target.value))}
              className="!text-lg !font-bold"
            />
          </div>

          <div>
            <label
              htmlFor="manual-gram-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Grams (g)
            </label>
            <Input
              id="manual-gram-input"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              size="large"
              placeholder="0"
              suffix={<span className="text-xs font-bold text-slate-400">g</span>}
              value={gInput}
              onChange={(e) => setGInput(sanitizeIntInput(e.target.value))}
              className="!text-lg !font-bold"
            />
          </div>
        </div>
      ) : (
        <div>
          <label
            htmlFor="manual-pcs-input"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Quantity (pcs)
          </label>
          <Input
            ref={firstInputRef}
            id="manual-pcs-input"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            size="large"
            placeholder="Enter pieces"
            suffix={<span className="text-xs font-bold text-slate-400">pcs</span>}
            value={pcsInput}
            onChange={(e) => setPcsInput(sanitizeIntInput(e.target.value))}
            className="!text-lg !font-bold"
          />
        </div>
      )}

      {/* Live Price Calculation Box */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1.5">
        <div className="flex justify-between items-center text-xs text-slate-600">
          <span>Entered Quantity</span>
          <span className="font-semibold text-slate-800">
            {isKg
              ? computedQty > 0
                ? `${formatWeightBreakdown(computedQty)} (${computedQty.toFixed(3)} kg)`
                : "0 g"
              : `${computedQty} pcs`}
          </span>
        </div>

        <div className="flex justify-between items-center text-xs text-slate-600">
          <span>
            Price ({formatINR(item.price)}/{item.unit})
          </span>
          <span className="font-medium text-slate-800">{formatINR(lineSubtotal)}</span>
        </div>

        {Number(item.gst) > 0 && (
          <div className="flex justify-between items-center text-xs text-slate-600">
            <span>GST ({item.gst}%)</span>
            <span className="font-medium text-slate-800">{formatINR(lineGst)}</span>
          </div>
        )}

        <div className="flex justify-between items-center pt-1.5 border-t border-emerald-200/80">
          <span className="text-sm font-bold text-emerald-950">Calculated Price</span>
          <span className="text-xl font-extrabold text-emerald-700">{formatINR(lineTotal)}</span>
        </div>

        {isValidQty && !exceedsAddStock && (
          <p className="text-[11px] text-emerald-700 !m-0">
            Remaining stock after adding:{" "}
            <span className="font-semibold">
              {isKg ? formatWeightBreakdown(remainingAfterAdd) : `${remainingAfterAdd} pcs`}
            </span>
          </p>
        )}
      </div>

      {/* Stock Warning */}
      {isValidQty && exceedsAddStock && (
        <Alert
          type="error"
          showIcon
          message={
            <span className="text-xs">
              {existingQty > 0 && !exceedsReplaceStock
                ? `Adding exceeds stock (${formatQty(item.stock, item.unit)}). Use "Set Exact" to replace the current bill quantity.`
                : `Only ${formatQty(item.stock, item.unit)} available in stock.`}
            </span>
          }
        />
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          block
          disabled={!isValidQty || exceedsAddStock}
          icon={<PlusOutlined />}
        >
          {isValidQty ? `Add to Bill • ${formatINR(lineTotal)}` : "Enter Quantity to Add"}
        </Button>

        {existingQty > 0 && (
          <Button
            size="large"
            disabled={!isValidQty || exceedsReplaceStock}
            onClick={handleReplaceClick}
            className="shrink-0"
          >
            Set Exact
          </Button>
        )}
      </div>
    </form>
  );
};

const CartItemRow = ({ item, onUpdateQty, onRemove }) => {
  const isKg = item.unit === "kg";
  const [kgDraft, setKgDraft] = useState(() => (isKg ? splitKgAndGrams(item.qty).kg : ""));
  const [gDraft, setGDraft] = useState(() => (isKg ? splitKgAndGrams(item.qty).g : ""));
  const [pcsDraft, setPcsDraft] = useState(() => (!isKg ? String(Math.round(item.qty)) : ""));
  const isEditingRef = useRef(false);

  useEffect(() => {
    if (isEditingRef.current) return;
    if (isKg) {
      const split = splitKgAndGrams(item.qty);
      setKgDraft(split.kg);
      setGDraft(split.g);
    } else {
      setPcsDraft(String(Math.round(item.qty)));
    }
  }, [item.qty, isKg]);

  const handleKgChange = (val) => {
    const clean = sanitizeDecimalInput(val);
    setKgDraft(clean);
    const nextQty = combineKgAndGrams(clean, gDraft);
    if (nextQty > 0) {
      onUpdateQty(item.id, nextQty);
    }
  };

  const handleGChange = (val) => {
    const clean = sanitizeIntInput(val);
    setGDraft(clean);
    const nextQty = combineKgAndGrams(kgDraft, clean);
    if (nextQty > 0) {
      onUpdateQty(item.id, nextQty);
    }
  };

  const handlePcsChange = (val) => {
    const clean = sanitizeIntInput(val);
    setPcsDraft(clean);
    const nextQty = Math.floor(Number(clean || 0));
    if (nextQty > 0) {
      onUpdateQty(item.id, nextQty);
    }
  };

  const syncFromItem = () => {
    isEditingRef.current = false;
    if (isKg) {
      const split = splitKgAndGrams(item.qty);
      setKgDraft(split.kg);
      setGDraft(split.g);
    } else {
      setPcsDraft(String(Math.round(item.qty)));
    }
  };

  return (
    <div className="py-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800 text-sm leading-snug truncate !m-0">
            {item.name}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 !mb-0">
            {formatINR(item.price)}/{item.unit} • GST {item.gst}% •{" "}
            <span className="font-medium text-slate-700">
              {isKg ? formatWeightBreakdown(item.qty) : `${item.qty} pcs`}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-bold text-slate-900 text-sm">{formatINR(item.lineTotal)}</span>
          <Button
            type="text"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.name}`}
          />
        </div>
      </div>

      {/* Inline manual quantity editors */}
      {isKg ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <Input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              size="middle"
              placeholder="0"
              aria-label={`${item.name} kilograms`}
              suffix={<span className="text-[11px] font-bold text-slate-400">kg</span>}
              value={kgDraft}
              onFocus={() => {
                isEditingRef.current = true;
              }}
              onBlur={syncFromItem}
              onChange={(e) => handleKgChange(e.target.value)}
              className="flex-1 min-w-[82px]"
            />
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              size="middle"
              placeholder="0"
              aria-label={`${item.name} grams`}
              suffix={<span className="text-[11px] font-bold text-slate-400">g</span>}
              value={gDraft}
              onFocus={() => {
                isEditingRef.current = true;
              }}
              onBlur={syncFromItem}
              onChange={(e) => handleGChange(e.target.value)}
              className="flex-1 min-w-[82px]"
            />
          </div>
          <span className="text-[11px] text-slate-400 ml-auto whitespace-nowrap">
            Max: {formatQty(item.stock, item.unit)}
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            size="middle"
            placeholder="1"
            aria-label={`${item.name} pieces`}
            suffix={<span className="text-[11px] font-bold text-slate-400">pcs</span>}
            value={pcsDraft}
            onFocus={() => {
              isEditingRef.current = true;
            }}
            onBlur={syncFromItem}
            onChange={(e) => handlePcsChange(e.target.value)}
            className="w-32"
          />
          <span className="text-[11px] text-slate-400 ml-auto whitespace-nowrap">
            Max: {formatQty(item.stock, item.unit)}
          </span>
        </div>
      )}
    </div>
  );
};

const BillingScreen = () => {
  const { items, createInvoice } = useStore();
  const { message } = AntApp.useApp();
  const isDesktop = useIsDesktop();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [mobileTab, setMobileTab] = useState("items"); // "items" | "bill"
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountType, setDiscountType] = useState("amount");
  const [discountValue, setDiscountValue] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [cashReceived, setCashReceived] = useState("");
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      if (!matchesCategory) return false;
      return matchesGroceryQuery(item, search);
    });
  }, [items, search, categoryFilter]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  const cartById = useMemo(() => {
    const map = {};
    cart.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [cart]);

  const buildLine = (item, qty) => {
    const lineSubtotal = round2(qty * item.price);
    const lineGst = round2((lineSubtotal * item.gst) / 100);
    return {
      ...item,
      qty,
      lineSubtotal,
      lineGst,
      lineTotal: round2(lineSubtotal + lineGst),
    };
  };

  const addToCart = (item, qtyToAdd) => {
    const qty = Number(qtyToAdd);
    if (qty <= 0) return;
    setErrorMsg("");

    const existing = cartById[item.id];
    const nextQty = existing ? Number((existing.qty + qty).toFixed(3)) : Number(qty.toFixed(3));
    if (nextQty > item.stock) {
      setErrorMsg(
        `Only ${formatQty(item.stock, item.unit)} of ${item.name} available in stock.`
      );
      return;
    }

    setCart((prev) => {
      const exists = prev.find((c) => c.id === item.id);
      if (exists) {
        return prev.map((c) => (c.id === item.id ? buildLine(item, nextQty) : c));
      }
      return [...prev, buildLine(item, nextQty)];
    });

    const qtyLabel = item.unit === "kg" ? formatWeightBreakdown(qty) : `${qty} pcs`;
    message.success(`Added ${item.name} (${qtyLabel})`);
    setSelectedItemId(null);
  };

  const replaceCartItemQty = (item, exactQty) => {
    const qty = Number(Number(exactQty).toFixed(3));
    if (qty <= 0) return;
    setErrorMsg("");

    if (qty > item.stock) {
      setErrorMsg(
        `Only ${formatQty(item.stock, item.unit)} of ${item.name} available in stock.`
      );
      return;
    }

    setCart((prev) => {
      const exists = prev.find((c) => c.id === item.id);
      if (exists) {
        return prev.map((c) => (c.id === item.id ? buildLine(item, qty) : c));
      }
      return [...prev, buildLine(item, qty)];
    });

    const qtyLabel = item.unit === "kg" ? formatWeightBreakdown(qty) : `${qty} pcs`;
    message.success(`Updated ${item.name} to ${qtyLabel}`);
    setSelectedItemId(null);
  };

  const updateCartQty = (id, newQtyVal) => {
    const qty = Number(newQtyVal);
    setErrorMsg("");
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (qty > c.stock) {
          setErrorMsg(`Max available stock for ${c.name} is ${formatQty(c.stock, c.unit)}.`);
          return c;
        }
        return buildLine(c, Number(qty.toFixed(3)));
      })
    );
  };

  const subtotal = round2(cart.reduce((s, c) => s + c.lineSubtotal, 0));
  const totalGst = round2(cart.reduce((s, c) => s + c.lineGst, 0));
  const grossTotal = round2(subtotal + totalGst);
  const discountAmount =
    discountType === "percent"
      ? round2((grossTotal * Number(discountValue || 0)) / 100)
      : round2(Number(discountValue || 0));
  const grandTotal = Math.max(0, round2(grossTotal - discountAmount));
  const changeDue =
    paymentMode === "Cash" && cashReceived !== ""
      ? Math.max(0, round2(Number(cashReceived) - grandTotal))
      : 0;

  const switchMobileTab = (tab) => {
    setMobileTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || submitting) return;
    setErrorMsg("");

    try {
      setSubmitting(true);
      const inv = await createInvoice({
        cart,
        customerName,
        customerPhone,
        discountType,
        discountValue: Number(discountValue || 0),
        paymentMode,
        cashReceived,
      });
      setActiveInvoice(normalizeInvoice(inv));
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscountValue("");
      setCashReceived("");
      setSelectedItemId(null);
      setMobileTab("items");
      message.success("Invoice generated!");
    } catch (err) {
      setErrorMsg(err?.message || "Failed to generate invoice.");
    } finally {
      setSubmitting(false);
    }
  };

  const showItemsSection = isDesktop || mobileTab === "items";
  const showBillSection = isDesktop || mobileTab === "bill";

  return (
    <div className={cart.length > 0 && mobileTab === "items" ? "pb-24 lg:pb-0" : "pb-4 lg:pb-0"}>
      {/* Mobile View Switcher using Ant Design Segmented — Current Bill is right at the top! */}
      {!isDesktop && (
        <div className="mb-3 mobile-bill-segmented">
          <Segmented
            block
            size="large"
            value={mobileTab}
            onChange={switchMobileTab}
            options={[
              {
                value: "items",
                label: (
                  <span className="inline-flex items-center justify-center gap-1.5 font-semibold">
                    <AppstoreOutlined />
                    <span>Items ({filteredItems.length})</span>
                  </span>
                ),
              },
              {
                value: "bill",
                label: (
                  <span className="inline-flex items-center justify-center gap-1.5 font-semibold">
                    <ShoppingCartOutlined />
                    <span>Bill</span>
                    <Badge
                      count={cart.length}
                      showZero
                      color={cart.length > 0 ? "#047857" : "#94a3b8"}
                      size="small"
                    />
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        {/* LEFT PANEL: Voice Search + Category Chips + Manual Qty Calculator + Products */}
        {showItemsSection && (
          <div className="lg:col-span-7 space-y-3">
            <VoiceSearchInput
              value={search}
              onChange={setSearch}
              items={items}
              placeholder="Search or speak (தமிழ் / English)..."
              ariaLabel="Search products to bill"
            />

            {/* Category filter chips */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {categoryOptions.map((cat) => (
                <Button
                  key={cat}
                  size="small"
                  shape="round"
                  type={categoryFilter === cat ? "primary" : "default"}
                  onClick={() => setCategoryFilter(cat)}
                  className="shrink-0"
                >
                  {cat}
                </Button>
              ))}
            </div>

            {/* Desktop Inline Manual Calculator when an item is selected */}
            {isDesktop && selectedItem && (
              <ItemQtyCalculator
                item={selectedItem}
                existingQty={cartById[selectedItem.id]?.qty || 0}
                onAdd={addToCart}
                onReplace={replaceCartItemQty}
                onClose={() => setSelectedItemId(null)}
              />
            )}

            {/* Helper hint when no item selected */}
            {!selectedItem && filteredItems.length > 0 && (
              <p className="text-xs text-slate-500 px-0.5 !mb-0">
                Tap any item to enter{" "}
                <span className="font-semibold text-slate-700">kg / grams</span> or pieces manually
                and see the calculated price.
              </p>
            )}

            {/* Product Grid */}
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8">
                <Empty description="No items match your search">
                  {(search || categoryFilter !== "All") && (
                    <Button
                      size="small"
                      onClick={() => {
                        setSearch("");
                        setCategoryFilter("All");
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </Empty>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:max-h-[68vh] lg:overflow-y-auto lg:pr-1">
                {filteredItems.map((item) => {
                  const outOfStock = Number(item.stock) <= 0;
                  const lowStock = !outOfStock && Number(item.stock) <= Number(item.minStock || 0);
                  const inCart = cartById[item.id];
                  const isSelected = selectedItemId === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => {
                        setErrorMsg("");
                        setSelectedItemId(item.id);
                      }}
                      className={`text-left w-full p-3.5 rounded-2xl border transition flex flex-col justify-between gap-2 ${
                        outOfStock
                          ? "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed"
                          : isSelected
                          ? "bg-emerald-50/70 border-emerald-600 ring-2 ring-emerald-200 shadow-sm"
                          : inCart
                          ? "bg-white border-emerald-300 shadow-sm hover:border-emerald-500 active:scale-[0.99]"
                          : "bg-white border-slate-200 shadow-sm hover:border-emerald-400 active:scale-[0.99]"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2 w-full">
                        <div className="min-w-0">
                          <h4 className="font-semibold text-slate-900 text-sm leading-snug !m-0">
                            {item.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate !mb-0">
                            {item.category}
                            {item.sku ? ` • ${item.sku}` : ""}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg whitespace-nowrap shrink-0">
                          {formatINR(item.price)}/{item.unit}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 w-full pt-1.5 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Tag
                            color={item.unit === "kg" ? "gold" : "blue"}
                            className="!m-0 !px-1.5 !py-0 !text-[10px] !leading-4"
                          >
                            {item.unit}
                          </Tag>
                          <span
                            className={
                              outOfStock
                                ? "text-red-600 font-semibold"
                                : lowStock
                                ? "text-amber-700 font-semibold"
                                : ""
                            }
                          >
                            {outOfStock
                              ? "Out of stock"
                              : `${formatQty(item.stock, item.unit)} left`}
                          </span>
                          {Number(item.gst) > 0 && <span>• GST {item.gst}%</span>}
                        </div>

                        {inCart ? (
                          <Tag
                            color="green"
                            className="!m-0 !rounded-full !text-[10px] !font-bold whitespace-nowrap"
                          >
                            {item.unit === "kg"
                              ? formatWeightBreakdown(inCart.qty)
                              : `${inCart.qty} pcs`}{" "}
                            • {formatINR(inCart.lineTotal)}
                          </Tag>
                        ) : !outOfStock ? (
                          <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                            Tap to add →
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* RIGHT PANEL (Desktop) / TOP TAB (Mobile): CURRENT BILL */}
        {showBillSection && (
          <div className="lg:col-span-5 lg:sticky lg:top-20 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="font-bold text-lg text-slate-900 leading-tight !m-0">
                  Current Bill{" "}
                  <span className="text-sm font-semibold text-slate-500">
                    ({cart.length} {cart.length === 1 ? "item" : "items"})
                  </span>
                </h3>
                {cart.length > 0 && (
                  <p className="text-xs text-emerald-700 font-semibold !mb-0">
                    Total: {formatINR(grandTotal)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {cart.length > 0 && (
                  <Popconfirm
                    placement="bottomRight"
                    title="Clear current bill?"
                    description="All added items will be removed."
                    okText="Clear"
                    cancelText="Cancel"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => {
                      setCart([]);
                      setErrorMsg("");
                    }}
                  >
                    <Button danger type="text" size="small" icon={<ClearOutlined />}>
                      Clear
                    </Button>
                  </Popconfirm>
                )}
                {!isDesktop && (
                  <Button
                    type="primary"
                    ghost
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => switchMobileTab("items")}
                  >
                    Add Items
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
                message={<span className="text-xs">{errorMsg}</span>}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                prefix={<UserOutlined className="text-slate-400" />}
                placeholder="Customer Name (Optional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                allowClear
              />
              <Input
                prefix={<PhoneOutlined className="text-slate-400" />}
                type="tel"
                inputMode="tel"
                placeholder="WhatsApp Phone (Optional)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                allowClear
              />
            </div>

            {/* Cart Items List */}
            <div className="max-h-[42vh] lg:max-h-72 overflow-y-auto divide-y divide-slate-100 -mx-1 px-1">
              {cart.length === 0 ? (
                <div className="py-4">
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Your bill is empty. Select an item and enter kg/grams or pieces."
                  >
                    {!isDesktop && (
                      <Button type="primary" onClick={() => switchMobileTab("items")}>
                        Browse Items
                      </Button>
                    )}
                  </Empty>
                </div>
              ) : (
                cart.map((c) => (
                  <CartItemRow
                    key={c.id}
                    item={c}
                    onUpdateQty={updateCartQty}
                    onRemove={(id) => updateCartQty(id, 0)}
                  />
                ))
              )}
            </div>

            {/* Totals & Payment */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium text-slate-800">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST</span>
                <span className="font-medium text-slate-800">{formatINR(totalGst)}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-600">Discount</span>
                <div className="flex gap-1.5">
                  <Select
                    aria-label="Discount type"
                    size="small"
                    value={discountType}
                    onChange={setDiscountType}
                    style={{ width: 62 }}
                    options={[
                      { value: "amount", label: "₹" },
                      { value: "percent", label: "%" },
                    ]}
                  />
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    size="small"
                    placeholder="0"
                    aria-label="Discount value"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(sanitizeDecimalInput(e.target.value))}
                    className="!w-24 text-right"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center text-lg font-extrabold text-emerald-800 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span>{formatINR(grandTotal)}</span>
              </div>

              <Segmented
                block
                value={paymentMode}
                onChange={setPaymentMode}
                options={["Cash", "UPI", "Card"]}
              />

              {paymentMode === "Cash" && (
                <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                  <Input
                    type="number"
                    inputMode="decimal"
                    placeholder="Cash Received (₹)"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(sanitizeDecimalInput(e.target.value))}
                    className="flex-1 min-w-[140px]"
                  />
                  <Tag color="default" className="!m-0 !py-1.5 !px-3 !text-xs !font-bold">
                    Change: {formatINR(changeDue)}
                  </Tag>
                </div>
              )}

              <Button
                type="primary"
                size="large"
                block
                icon={<PrinterOutlined />}
                loading={submitting}
                disabled={cart.length === 0 || submitting}
                onClick={handleCheckout}
                className="mt-1"
              >
                {submitting
                  ? "Saving Invoice..."
                  : cart.length > 0
                  ? `Generate Invoice • ${formatINR(grandTotal)}`
                  : "Generate Invoice & Print"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Ant Design Bottom Drawer for Manual Weight / Qty & Price Calculator */}
      {!isDesktop && (
        <Drawer
          open={Boolean(selectedItem)}
          onClose={() => setSelectedItemId(null)}
          placement="bottom"
          height="auto"
          title="Enter Quantity & Calculate Price"
          destroyOnHidden
          styles={{
            body: { padding: "12px 16px 20px", overflowY: "auto" },
            header: { padding: "12px 16px" },
            wrapper: {
              maxHeight: "90dvh",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              overflow: "hidden",
            },
          }}
        >
          {selectedItem && (
            <ItemQtyCalculator
              item={selectedItem}
              existingQty={cartById[selectedItem.id]?.qty || 0}
              onAdd={addToCart}
              onReplace={replaceCartItemQty}
              onClose={() => setSelectedItemId(null)}
              isSheet
            />
          )}
        </Drawer>
      )}

      {/* Mobile Sticky Bottom Bar showing live Current Bill summary */}
      {!isDesktop && mobileTab === "items" && cart.length > 0 && !selectedItem && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] px-3 pt-2.5 pb-safe">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide !m-0">
                Current Bill • {cart.length} {cart.length === 1 ? "item" : "items"}
              </p>
              <p className="text-lg font-extrabold text-emerald-800 leading-tight !m-0">
                {formatINR(grandTotal)}
              </p>
            </div>
            <Button
              type="primary"
              size="large"
              onClick={() => switchMobileTab("bill")}
              className="shrink-0"
            >
              View Bill <ArrowRightOutlined />
            </Button>
          </div>
        </div>
      )}

      {activeInvoice && (
        <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
      )}
    </div>
  );
};

export default BillingScreen;
