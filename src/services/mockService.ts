import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Deposit, DepositEvent, LockerView, LogEntry, Unsubscribe } from "../types";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (daysAgo: number, h: number, m: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(h)}:${pad(m)}:00`;
};

const V = (state: LockerView["state"], title: string, door: LockerView["door"], locked: boolean | null): LockerView => ({
  state, title, door, locked, rssi: -58,
});

type Step = { view: LockerView; deposit: Deposit | null };
const DEP: Deposit = { pin: "4821", created_at: stamp(0, 9, 14) };
const STEPS: Step[] = [
  { view: V("AVAILABLE", "Locker ready", "CLOSED", true), deposit: null },
  { view: V("BUSY", "Someone is using the locker", "OPEN", false), deposit: null },
  { view: V("IN_USE", "Locker in use", "CLOSED", true), deposit: DEP },
  { view: V("BUSY", "Someone is using the locker", "OPEN", false), deposit: DEP },
  { view: V("AVAILABLE", "Locker ready", "CLOSED", true), deposit: null },
  { view: V("OFFLINE", "Locker offline", null, null), deposit: null },
];

let step = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const subs = new Set<(s: Step) => void>();

function sub(fn: (s: Step) => void): Unsubscribe {
  subs.add(fn);
  fn(STEPS[step]);
  if (!timer) {
    timer = setInterval(() => {
      step = (step + 1) % STEPS.length;
      subs.forEach((f) => f(STEPS[step]));
    }, 7000);
  }
  return () => {
    subs.delete(fn);
    if (!subs.size && timer) { clearInterval(timer); timer = null; }
  };
}

export const watchLocker = (cb: (v: LockerView) => void): Unsubscribe =>
  sub((s) => cb({ ...s.view, updatedAt: Date.now() }));

export function watchDeposit(_id: string, cb: (r: { deposit: Deposit | null; event: DepositEvent }) => void): Unsubscribe {
  let prev: Deposit | null | undefined;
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

// [event, daysAgo, hour, minute, details], newest first
const H: [string, number, number, number, string][] = [
  ["DEPOSIT_COMPLETED", 0, 9, 14, "Door closed; locker locked and PIN saved"],
  ["OWNER_ID_VALIDATED", 0, 9, 11, "Owner access granted; solenoid unlocked"],
  ["RETRIEVAL_COMPLETED", 1, 16, 40, "Door closed; locker locked and transaction completed"],
  ["PIN_ACCEPTED", 1, 16, 38, "Correct PIN; solenoid unlocked"],
  ["PIN_REJECTED", 1, 16, 37, "Incorrect PIN attempt 1"],
  ["RECIPIENT_ID_SCANNED", 1, 16, 36, "Recipient ID validated; awaiting PIN"],
  ["DEPOSIT_COMPLETED", 1, 8, 5, "Door closed; locker locked and PIN saved"],
  ["FLOW_CANCELLED", 3, 13, 22, "PIN entry timed out."],
  ["OWNER_ID_VALIDATED", 3, 13, 20, "Owner access granted; solenoid unlocked"],
  ["RETRIEVAL_COMPLETED", 5, 11, 2, "Door closed; locker locked and transaction completed"],
  ["DEPOSIT_COMPLETED", 5, 7, 55, "Door closed; locker locked and PIN saved"],
];
const HISTORY: LogEntry[] = H.map(([event, d, h, m, details], i) => ({
  id: `m${i}`, event, details, timestamp: stamp(d, h, m), student_id: "2024300680",
}));

export async function signIn(): Promise<string> { return "mock-uid"; }

const idListeners = new Set<(id: string | null) => void>();
export function watchStudentId(cb: (id: string | null) => void): Unsubscribe {
  idListeners.add(cb);
  AsyncStorage.getItem("mock.studentId").then((v) => cb(v || null)).catch(() => cb(null));
  return () => { idListeners.delete(cb); };
}
export async function linkStudentId(id: string): Promise<void> {
  await sleep(400);
  await AsyncStorage.setItem("mock.studentId", id);
  idListeners.forEach((f) => f(id));
}
export const watchHistory = (_id: string, cb: (rows: LogEntry[]) => void): Unsubscribe => { cb(HISTORY); return () => {}; };
export async function fetchHistory(_id?: string): Promise<LogEntry[]> { await sleep(900); return HISTORY; }