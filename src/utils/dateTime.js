const TZ = "Asia/Kolkata";

// Display: "04 Dec 2026, 10:30 AM" (always IST)
export const formatDateTimeIST = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d)) return "-";
  return d.toLocaleString("en-IN", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// ISO / Date -> value for <input type="datetime-local">
export const toInputDateTime = (value) => {
  const d = value ? new Date(value) : new Date();
  if (isNaN(d)) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// datetime-local value -> ISO string (UTC, timezone-safe for the server)
export const inputToISO = (v) => (v ? new Date(v).toISOString() : null);