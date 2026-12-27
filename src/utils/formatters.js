export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatQty = (qty, unit) => {
  if (unit === "kg") {
    const safeQty = Number(qty || 0);
    if (safeQty < 1) return `${Math.round(safeQty * 1000)}g`;
    return `${Number(safeQty.toFixed(3))} kg`;
  }
  return `${Math.round(Number(qty || 0))} pcs`;
};

export const splitKgAndGrams = (qtyKg) => {
  const totalGrams = Math.max(0, Math.round(Number(qtyKg || 0) * 1000));
  const kg = Math.floor(totalGrams / 1000);
  const g = totalGrams % 1000;
  return {
    kg: kg > 0 ? String(kg) : "",
    g: g > 0 ? String(g) : "",
  };
};

export const combineKgAndGrams = (kgVal, gVal) => {
  const kg = Math.max(0, parseFloat(kgVal) || 0);
  const g = Math.max(0, parseFloat(gVal) || 0);
  return Number((kg + g / 1000).toFixed(3));
};

export const formatWeightBreakdown = (qtyKg) => {
  const totalGrams = Math.max(0, Math.round(Number(qtyKg || 0) * 1000));
  if (totalGrams === 0) return "0 g";
  const kg = Math.floor(totalGrams / 1000);
  const g = totalGrams % 1000;
  if (kg > 0 && g > 0) return `${kg} kg ${g} g`;
  if (kg > 0) return `${kg} kg`;
  return `${g} g`;
};

export const generateInvoiceId = (count) => {
  const num = String(count + 1).padStart(4, "0");
  return `ARV-2026-${num}`;
};

export const exportToCSV = (filename, headers, rows) => {
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
