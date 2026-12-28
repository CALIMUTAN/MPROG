import type { LogEntry } from "./types";

export function prettyDate(day: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  const d = new Date(day + "T00:00:00");
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// ---------------------------------------------------------------------------
// Locker log times
// The firmware writes two time fields per log entry:
//   ts        Firebase server time in ms (preferred, no timezone ambiguity)
//   timestamp the kiosk's local "YYYY-MM-DD HH:MM:SS" string (UTC+8), or raw millis() if NTP wasn't ready
// ---------------------------------------------------------------------------

const KIOSK_OFFSET_MS = 8 * 3600_000; // the kiosk clock is UTC+8 (Philippines)

/** Milliseconds since epoch for a log entry, or 0 if unknown. Prefers server time `ts`. */
export function logTime(l: LogEntry): number {
  if (typeof l.ts === "number" && l.ts > 0) return l.ts;
  const t = l.timestamp;
  if (!t || /^\d+$/.test(t)) return 0; // missing, or the firmware's millis() fallback
  const ms = Date.parse(t.replace(" ", "T") + "+08:00");
  return Number.isNaN(ms) ? 0 : ms;
}

/** "YYYY-MM-DD" in kiosk time (UTC+8). Only meaningful when logTime(l) > 0. */
export const logDayKey = (l: LogEntry): string =>
  new Date(logTime(l) + KIOSK_OFFSET_MS).toISOString().slice(0, 10);

/** "HH:MM" in kiosk time, or "" when the time is unknown. */
export const logClock = (l: LogEntry): string => {
  const ms = logTime(l);
  return ms ? new Date(ms + KIOSK_OFFSET_MS).toISOString().slice(11, 16) : "";
};