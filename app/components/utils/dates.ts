// Shared date helpers for the Tasks / Exams / Subjects boards.

// Change this one constant to switch the language of every formatted date.
export const LOCALE = "en";

const DAY_MS = 86_400_000;
const relativeFormat = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

export type DateInput = string | Date | null | undefined;
export type CreatedPreset = "any" | "today" | "week" | "month";

export function parseDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Whole calendar days from today: 0 = today, 1 = tomorrow, -1 = yesterday. */
export function dayDiff(date: Date): number {
  return Math.round(
    (startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / DAY_MS,
  );
}

/** Local "YYYY-MM-DD", the key the date filters are stored and compared as. */
export function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Turns whatever DatePickerField's onChange returns into a local "YYYY-MM-DD".
 * A plain date string is kept as is; anything else (ISO with time or timezone,
 * a formatted date) is parsed and converted to the local day, so it always
 * matches what toDateKey() gives for the row's own date.
 */
export function normalizeDateKey(value: DateInput): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = parseDate(value);
  return date ? toDateKey(date) : "";
}

/** Shared "Created" filter: a specific day wins over the preset. */
export function matchesCreatedFilter(
  value: DateInput,
  preset: CreatedPreset,
  dateKey: string,
): boolean {
  const created = parseDate(value);
  if (dateKey) return !!created && toDateKey(created) === dateKey;
  if (preset === "any") return true;
  if (!created) return false;
  const diff = dayDiff(created); // negative = in the past
  if (preset === "today") return diff === 0;
  if (preset === "week") return diff <= 0 && diff >= -6;
  return diff <= 0 && diff >= -29; // "month"
}

/**
 * Today / Tomorrow / Yesterday, "In 3 days" / "3 days ago" for anything within
 * a week, and a plain date ("Nov 24", or "Nov 24, 2027" in another year) after.
 */
export function formatDate(value: DateInput, withTime = false): string {
  const date = parseDate(value);
  if (!date) return "—";

  const diff = dayDiff(date);
  let label: string;

  if (Math.abs(diff) <= 6) {
    const text = relativeFormat.format(diff, "day");
    label = text.charAt(0).toUpperCase() + text.slice(1);
  } else {
    label = date.toLocaleDateString(LOCALE, {
      month: "short",
      day: "numeric",
      year:
        date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    });
  }

  if (!withTime) return label;
  const time = date.toLocaleTimeString(LOCALE, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${label}, ${time}`;
}

/** Full date for tooltips, e.g. "Tue, Nov 10, 2026, 3:00 PM". */
export function formatFull(value: DateInput, withTime = false): string {
  const date = parseDate(value);
  if (!date) return "";
  return date.toLocaleString(LOCALE, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime && { hour: "numeric", minute: "2-digit" }),
  });
}

export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total}m`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
