import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";

const StoreContext = createContext();

const mapDbItem = (row) => ({
  id: row.id,
  sku: row.sku,
  name: row.name,
  category: row.category,
  unit: row.unit,
  price: Number(row.price),
  gst: Number(row.gst),
  stock: Number(row.stock),
  minStock: Number(row.min_stock),
});

export const StoreProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [activeScreen, setActiveScreen] = useState("dashboard");

  const loadProfile = useCallback(async (sessionUser) => {
    if (!sessionUser) {
      setUser(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("display_name, role")
      .eq("id", sessionUser.id)
      .single();

    setUser({
      id: sessionUser.id,
      email: sessionUser.email,
      username: data?.display_name || sessionUser.email,
      role: data?.role || "Cashier",
    });
  }, []);

  const refreshStoreData = useCallback(async () => {
    const [{ data: itemRows, error: itemErr }, { data: invRows, error: invErr }] =
      await Promise.all([
        supabase.from("items").select("*").order("id", { ascending: false }),
        supabase
          .from("invoices")
          .select("*, invoice_items(*)")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);

    if (!itemErr && itemRows) {
      setItems(itemRows.map(mapDbItem));
    }
    if (!invErr && invRows) {
      setInvoices(
        invRows.map((inv) => ({
          id: inv.invoice_number,
          dbId: inv.id,
          date: inv.created_at,
          cashier: inv.cashier_name,
          customerName: inv.customer_name,
          customerPhone: inv.customer_phone,
          subtotal: Number(inv.subtotal),
          totalGst: Number(inv.total_gst),
          discountType: inv.discount_type,
          discountValue: Number(inv.discount_value),
          discountAmount: Number(inv.discount_amount),
          grandTotal: Number(inv.grand_total),
          paymentMode: inv.payment_mode,
          cashReceived: Number(inv.cash_received),
          change: Number(inv.change_due),
          items: (inv.invoice_items || []).map((line) => ({
            id: line.item_id ?? line.id,
            name: line.name,
            category: line.category,
            unit: line.unit,
            qty: Number(line.qty),
            price: Number(line.price),
            gst: Number(line.gst),
            lineSubtotal: Number(line.line_subtotal),
            lineGst: Number(line.line_gst),
            lineTotal: Number(line.line_total),
          })),
        }))
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      await loadProfile(session?.user ?? null);
      if (session?.user) await refreshStoreData();
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      await loadProfile(session?.user ?? null);
      if (session?.user) {
        await refreshStoreData();
      } else {
        setItems([]);
        setInvoices([]);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile, refreshStoreData]);

  const loginWithEmail = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setActiveScreen("dashboard");
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setActiveScreen("dashboard");
  };

  const addItem = async (item) => {
    const { data, error } = await supabase
      .from("items")
      .insert({
        sku: item.sku,
        name: item.name,
        category: item.category,
        unit: item.unit,
        price: item.price,
        gst: item.gst,
        stock: item.stock,
        min_stock: item.minStock,
      })
      .select()
      .single();

    if (error) throw error;
    setItems((prev) => [mapDbItem(data), ...prev]);
  };

  const updateItem = async (updatedItem) => {
    const { data, error } = await supabase
      .from("items")
      .update({
        sku: updatedItem.sku,
        name: updatedItem.name,
        category: updatedItem.category,
        unit: updatedItem.unit,
        price: updatedItem.price,
        gst: updatedItem.gst,
        stock: updatedItem.stock,
        min_stock: updatedItem.minStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", updatedItem.id)
      .select()
      .single();

    if (error) throw error;
    setItems((prev) => prev.map((i) => (i.id === updatedItem.id ? mapDbItem(data) : i)));
  };

  const deleteItem = async (id) => {
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) throw error;
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const createInvoice = async ({
    cart,
    customerName,
    customerPhone,
    discountType,
    discountValue,
    paymentMode,
    cashReceived,
  }) => {
    const linesPayload = cart.map((c) => ({ id: c.id, qty: c.qty }));
    const { data, error } = await supabase.rpc("create_arivu_invoice", {
      p_customer_name: customerName || "Walk-in Customer",
      p_customer_phone: customerPhone || "-",
      p_discount_type: discountType,
      p_discount_value: Number(discountValue || 0),
      p_payment_mode: paymentMode,
      p_cash_received: cashReceived === "" ? null : Number(cashReceived),
      p_lines: linesPayload,
    });

    if (error) throw error;
    await refreshStoreData();
    return data;
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        loginWithEmail,
        logout,
        items,
        refreshStoreData,
        addItem,
        updateItem,
        deleteItem,
        invoices,
        createInvoice,
        activeScreen,
        setActiveScreen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);