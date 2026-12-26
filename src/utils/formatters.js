export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatQty = (qty, unit) => {
  if (unit === "kg") {
    if (qty < 1) return `${Math.round(qty * 1000)}g`;
    return `${Number(qty.toFixed(3))} kg`;
  }
  return `${Math.round(qty)} pcs`;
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
