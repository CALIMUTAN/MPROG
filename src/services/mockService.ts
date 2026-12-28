import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Deposit, DepositEvent, LockerView, LogEntry, Unsubscribe } from "../types";

// Fake data that behaves like the real ESP32 + Firebase setup:
//  - the locker cycles through states every 7 s (ready -> busy -> in use -> busy -> ready -> offline)
//  - the deposit has NO pin (like /owner_deposits) and carries a deposited_at time in ms
//  - history entries carry both the kiosk-style local string and a server-style `ts`
//  - history ids increase over time, and new entries are written when a deposit / pickup happens,
//    so the history-driven notifications in AppContext also work in mock mode

const MOCK_STUDENT = "2024300680";
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const pad = (n: number) => String(n).padStart(2, "0");

// The firmware writes the kiosk's local time (UTC+8) as "YYYY-MM-DD HH:MM:SS".
const kioskStamp = (ms: number): string => {
  const d = new Date(ms + 8 * 3600_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};

const at = (daysAgo: number, h: number, m: number): number => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

// ---------------------------------------------------------------------------
// Live locker + deposit simulation
// ---------------------------------------------------------------------------

const V = (state: LockerView["state"], title: string, door: LockerView["door"], locked: boolean | null): LockerView => ({
  state, title, door, locked, rssi: -58,
});

type Step = { view: LockerView; hasDeposit: boolean };
const STEPS: Step[] = [
  { view: V("AVAILABLE", "Locker ready", "CLOSED", true), hasDeposit: false },
  { view: V("BUSY", "Someone is using the locker", "OPEN", false), hasDeposit: false },
  { view: V("IN_USE", "Locker in use", "CLOSED", true), hasDeposit: true },
  { view: V("BUSY", "Someone is using the locker", "OPEN", false), hasDeposit: true },
  { view: V("AVAILABLE", "Locker ready", "CLOSED", true), hasDeposit: false },
  { view: V("OFFLINE", "Locker offline", null, null), hasDeposit: false },
];

type Snapshot = { view: LockerView; deposit: Deposit | null };

let step = 0;
let depositedAt = Date.now();
let timer: ReturnType<typeof setInterval> | null = null;
const subs = new Set<(s: Snapshot) => void>();

const snapshot = (): Snapshot => {
  const cur = STEPS[step];
  return {
    view: { ...cur.view, updatedAt: cur.view.state === "OFFLINE" ? Date.now() - 120_000 : Date.now() },
    deposit: cur.hasDeposit ? { status: "STORED", deposited_at: depositedAt } : null,
  };
};

function advance() {
  const prev = STEPS[step];
  step = (step + 1) % STEPS.length;
  const cur = STEPS[step];
  if (!prev.hasDeposit && cur.hasDeposit) {
    depositedAt = Date.now();
    addLog("DEPOSIT_COMPLETED", "Door closed; locker locked and PIN saved");
  }
  if (prev.hasDeposit && !cur.hasDeposit) {
    addLog("ITEM_RETRIEVED", "Your item was retrieved and the locker was locked again");
  }
  subs.forEach((f) => f(snapshot()));
}

function sub(fn: (s: Snapshot) => void): Unsubscribe {
  subs.add(fn);
  fn(snapshot());
  if (!timer) timer = setInterval(advance, 7000);
  return () => {
    subs.delete(fn);
    if (!subs.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export const watchLocker = (cb: (v: LockerView) => void): Unsubscribe => sub((s) => cb(s.view));

export function watchDeposit(
  _id: string,
  cb: (r: { deposit: Deposit | null; event: DepositEvent }) => void
): Unsubscribe {
  let prev: Deposit | null | undefined; // undefined until the first snapshot
  return sub((s) => {
    let event: DepositEvent = null;
    if (prev !== undefined) {
      if (!prev && s.deposit) event = "DEPOSIT_CONFIRMED";
      if (prev && !s.deposit) event = "ITEM_RETRIEVED";
    }
    prev = s.deposit;
    cb({ deposit: s.deposit, event });
  });
}

// ---------------------------------------------------------------------------
// History (newest first, ids increase over time like Firebase push ids)
// ---------------------------------------------------------------------------

let seq = 0;
const makeLog = (event: string, details: string, whenMs: number): LogEntry => ({
  id: `m${String(++seq).padStart(6, "0")}`,
  event,
  details,
  timestamp: kioskStamp(whenMs),
  ts: whenMs,
  student_id: MOCK_STUDENT,
});

// [event, daysAgo, hour, minute, details] listed newest first
const SEED: [string, number, number, number, string][] = [
  ["DEPOSIT_COMPLETED", 0, 9, 14, "Door closed; locker locked and PIN saved"],
  ["OWNER_ID_VALIDATED", 0, 9, 11, "Owner access granted; solenoid unlocked"],
  ["ITEM_RETRIEVED", 1, 16, 40, "Your item was retrieved and the locker was locked again"],
  ["PIN_REJECTED", 1, 16, 37, "A wrong PIN was entered for your item (attempt 1)"],
  ["DEPOSIT_COMPLETED", 1, 8, 5, "Door closed; locker locked and PIN saved"],
  ["FLOW_CANCELLED", 3, 13, 22, "PIN entry timed out."],
  ["OWNER_ID_VALIDATED", 3, 13, 20, "Owner access granted; solenoid unlocked"],
  ["ITEM_RETRIEVED", 5, 11, 2, "Your item was retrieved and the locker was locked again"],
  ["DEPOSIT_COMPLETED", 5, 7, 55, "Door closed; locker locked and PIN saved"],
];

// Create oldest-first so ids ascend with time, then store newest-first.
let history: LogEntry[] = [...SEED]
  .reverse()
  .map(([event, d, h, m, details]) => makeLog(event, details, at(d, h, m)))
  .reverse();

const histSubs = new Set<(rows: LogEntry[]) => void>();

function addLog(event: string, details: string) {
  history = [makeLog(event, details, Date.now()), ...history];
  histSubs.forEach((f) => f(history));
}

export const watchHistory = (_id: string, cb: (rows: LogEntry[]) => void): Unsubscribe => {
  histSubs.add(cb);
  cb(history);
  return () => {
    histSubs.delete(cb);
  };
};

export async function fetchHistory(_id?: string): Promise<LogEntry[]> {
  await sleep(900);
  return history;
}

// ---------------------------------------------------------------------------
// Sign-in and student link
// ---------------------------------------------------------------------------

export async function signIn(): Promise<string> {
  return "mock-uid";
}

const idListeners = new Set<(id: string | null) => void>();

export function watchStudentId(cb: (id: string | null) => void): Unsubscribe {
  idListeners.add(cb);
  AsyncStorage.getItem("mock.studentId")
    .then((v) => cb(v || null))
    .catch(() => cb(null));
  return () => {
    idListeners.delete(cb);
  };
}

export async function linkStudentId(id: string): Promise<void> {
  await sleep(400);
  await AsyncStorage.setItem("mock.studentId", id);
  idListeners.forEach((f) => f(id));
}