/**
 * Display formatting for the ISO timestamps stored as text in the database.
 * Pages render these server-side, so `undefined` resolves to the server's
 * locale; keep the options here so every page shows dates the same way.
 */
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Long date only, e.g. "8 September 2026". Invalid values read "Unknown". */
export function formatDate(value: string): string {
  let date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : dateFormatter.format(date);
}

/** Date and time, e.g. "8 Sep 2026, 12:04 PM". Invalid values read "Unknown". */
export function formatDateTime(value: string): string {
  let date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : dateTimeFormatter.format(date);
}
