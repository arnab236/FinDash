export const fmt = (v, digits = 2) =>
  v === null || v === undefined || Number.isNaN(v)
    ? "—"
    : Number(v).toLocaleString(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });

export const pct = (v, digits = 2) =>
  v === null || v === undefined || Number.isNaN(v) ? "—" : `${(v * 100).toFixed(digits)}%`;

// Series colours reused across charts.
export const COLORS = ["#4f9cf9", "#2ecc8f", "#f5b14c", "#f0616d", "#b07cf0", "#5fd0d8"];
