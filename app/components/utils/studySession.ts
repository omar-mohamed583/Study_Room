import type {
  SessionFilter,
  SessionKind,
  StudySession,
} from "~/types/studySessions";
import { isToday } from "../layout/Main";
import type { LeftToRightListBulletIcon } from "@hugeicons/core-free-icons";

/* -------------------------------------------------------------------------- */
/* Turning Strapi records into validated sessions                             */
/* -------------------------------------------------------------------------- */

// FocusTimer saves focusTimer / shortBreak / longBreak. The spaced and short
// spellings are accepted too, so the page survives a renamed enum value.
const KIND_ALIASES = new Map<string, SessionKind>([
  ["focus", "focusTimer"],
  ["focustimer", "focusTimer"],
  ["shortbreak", "shortBreak"],
  ["longbreak", "longBreak"],
]);

export function normalizeSessionKind(value: unknown): SessionKind | null {
  if (value && typeof value === "object") {
    const session = value as {
      sessionType?: unknown;
    };
    return normalizeSessionKind(session.sessionType);
  }
  if (typeof value !== "string") return null;
  return KIND_ALIASES.get(value?.toLowerCase()?.replace(/[\s_-]+/g, "")) ?? null;
}

/* -------------------------------------------------------------------------- */
/* Statistics and filtering                                                   */
/* -------------------------------------------------------------------------- */

export function computeStats(sessions: readonly StudySession[]) {
  if (!sessions) return;
  let focusSeconds = 0;
  let focusCount = 0;
  let longestFocusSeconds = 0;

  for (const session of sessions) {
    if (normalizeSessionKind(session) !== "focusTimer") continue;
    focusSeconds += Number(session.duration) || 0;
    focusCount += 1;
    longestFocusSeconds = Math.max(
      longestFocusSeconds,
      Number(session.duration) || 0,
    );
  }

  return {
    focusSeconds,
    focusCount,
    averageFocusSeconds: focusCount > 0 ? focusSeconds / focusCount : 0,
    longestFocusSeconds,
  };
}

export function countByFilter(
  sessions: readonly StudySession[],
): Record<SessionFilter, number> {
  const counts: Record<SessionFilter, number> = {
    all: sessions.length,
    focusTimer: 0,
    shortBreak: 0,
    longBreak: 0,
  };
  for (const session of sessions) {
    const kind = normalizeSessionKind(session);

    if (kind) counts[kind] += 1;
  }
  return counts;
}

export function filterSessions(
  sessions: readonly StudySession[],
  filter: SessionFilter,
): readonly StudySession[] {
  return filter === "all"
    ? sessions
    : sessions.filter((session) => normalizeSessionKind(session) === filter);
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * 45 -> "45s", 1500 -> "25m", 5400 -> "1h 30m".
 * With `showSeconds`, durations under an hour keep their seconds (90 -> "1m 30s").
 */
export function formatDuration(
  totalSeconds: number,
  { showSeconds = false }: { showSeconds?: boolean } = {},
): string {
  const total = Math.max(0, Math.round(totalSeconds));
  if (total < 60) return `${total}s`;

  if (showSeconds && total < 3600) {
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
  }

  const roundedMinutes = Math.round(total / 60);
  if (roundedMinutes < 60) return `${roundedMinutes}m`;

  const hours = Math.floor(roundedMinutes / 60);
  const minutes = roundedMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateTimeWithYearFormat = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

export const isYesterday = (value: unknown) => {
  const date = new Date(String(value));
  if (!date.getDate()) return "Invalid Date";

  const yesterday = new Date().getDate() - 1;

  return date.getDate() === yesterday;
};

/** "Oct 14, 10:30 AM", with the year added for dates outside the current year. */
export function formatDateTime(value: number | string | Date): string {
  const date = new Date(value instanceof Date ? value.getTime() : value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  const sameYear = date.getFullYear() === new Date().getFullYear();
  let time = (sameYear ? dateTimeFormat : dateTimeWithYearFormat).format(date);
  const today = isToday(date);
  const yesterday = isYesterday(date);

  if (today) {
    time = "Today, " + time.split(",")[1];
  } else if (yesterday) {
    time = "Yesterday, " + time.split(",")[1];
  }

  return time;
}

/** Just the time when the session ended on the day it started, otherwise date and time. */
export function formatEndTime(
  startValue: number | string | Date,
  endValue: number | string | Date,
): string {
  const start = new Date(startValue instanceof Date ? startValue.getTime() : startValue);
  const end = new Date(endValue instanceof Date ? endValue.getTime() : endValue);
  if (Number.isNaN(end.getTime())) return "—";
  const sameDay = start.toDateString() === end.toDateString();
  return sameDay ? timeFormat.format(end) : formatDateTime(end);
}
