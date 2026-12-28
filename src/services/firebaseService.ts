import { signInAnonymously } from "firebase/auth";
import { ref, onValue, set, get, query, limitToLast, type DataSnapshot } from "firebase/database";
import { auth, db } from "../firebase";
import type { Deposit, DepositEvent, LockerView, LogEntry, Unsubscribe } from "../types";

const OFFLINE_AFTER_MS = 90000; // firmware heartbeat is 30 s

type RawStatus = {
  door: "OPEN" | "CLOSED";
  lock: "LOCKED" | "UNLOCKED";
  kiosk: "IDLE" | "OWNER_BUSY" | "RECIPIENT_BUSY" | "ERROR";
  occupied?: boolean | null;
  rssi?: number;
  updated_at: number;
} | null;

// ---------------------------------------------------------------------------
// Sign-in
// ---------------------------------------------------------------------------

// Several callers (student-ID watcher, locker watcher, link screen) may ask for the user
// at the same time. Sharing one in-flight sign-in avoids creating several anonymous users.
let signInPromise: Promise<string> | null = null;

export function signIn(): Promise<string> {
  if (auth.currentUser) return Promise.resolve(auth.currentUser.uid);

  if (!signInPromise) {
    signInPromise = (async () => {
      await auth.authStateReady?.();
      if (auth.currentUser) return auth.currentUser.uid;
      return (await signInAnonymously(auth)).user.uid;
    })().catch((e) => {
      signInPromise = null; // allow a retry after a failure
      throw e;
    });
  }
  return signInPromise;
}

// ---------------------------------------------------------------------------
// Student ID link
// ---------------------------------------------------------------------------

// Waits for sign-in instead of giving up, so the listener is always created.
export function watchStudentId(cb: (id: string | null) => void): Unsubscribe {
  let unsub: Unsubscribe = () => {};
  let cancelled = false;

  signIn()
    .then((uid) => {
      if (cancelled) return;
      unsub = onValue(
        ref(db, `users/${uid}/student_id`),
        (s) => cb((s.val() as string | null) ?? null),
        () => cb(null)
      );
    })
    .catch(() => cb(null));

  return () => {
    cancelled = true;
    unsub();
  };
}

// The database rules only accept an ID that has already been scanned at the kiosk
// (it must exist under /students). A rejected write therefore means "not scanned yet".
export async function linkStudentId(id: string): Promise<void> {
  const uid = await signIn();
  try {
    await set(ref(db, `users/${uid}`), { student_id: id });
  } catch (e: any) {
    const text = String(e?.code ?? e?.message ?? "");
    if (text.includes("PERMISSION_DENIED")) {
      throw new Error("Scan your ID at the locker kiosk first, then try again.");
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Locker status
// ---------------------------------------------------------------------------

function deriveView(status: RawStatus, serverNow: number): LockerView {
  if (!status) return { state: "UNKNOWN", title: "Status unavailable", door: null, locked: null };
  if (serverNow - status.updated_at > OFFLINE_AFTER_MS) {
    return { state: "OFFLINE", title: "Locker offline", door: null, locked: null, updatedAt: status.updated_at };
  }
  const base = { door: status.door, locked: status.lock === "LOCKED", rssi: status.rssi, updatedAt: status.updated_at };
  if (status.kiosk === "ERROR") return { ...base, state: "ERROR", title: "Locker needs attention" };
  if (status.kiosk === "OWNER_BUSY" || status.kiosk === "RECIPIENT_BUSY") {
    return { ...base, state: "BUSY", title: "Someone is using the locker" };
  }
  if (status.occupied == null) return { ...base, state: "UNKNOWN", title: "Locker status unavailable" };
  return status.occupied
    ? { ...base, state: "IN_USE", title: "Locker in use" }
    : { ...base, state: "AVAILABLE", title: "Locker ready" };
}

// Waits for sign-in first: the database rules require a signed-in user to read /locker_status.
export function watchLocker(cb: (v: LockerView) => void): Unsubscribe {
  let status: RawStatus = null;
  let offset = 0;
  let cancelled = false;
  let u1: Unsubscribe = () => {};
  let u2: Unsubscribe = () => {};
  const emit = () => cb(deriveView(status, Date.now() + offset));

  signIn()
    .then(() => {
      if (cancelled) return;
      u1 = onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = (s.val() as number) || 0; emit(); });
      u2 = onValue(
        ref(db, "locker_status"),
        (s) => { status = s.val() as RawStatus; emit(); },
        () => { status = null; emit(); }
      );
    })
    .catch(() => { status = null; emit(); });

  const timer = setInterval(emit, 10000); // flips to OFFLINE even if no new data arrives
  return () => { cancelled = true; u1(); u2(); clearInterval(timer); };
}

// ---------------------------------------------------------------------------
// Deposit
// ---------------------------------------------------------------------------

export function watchDeposit(
  studentId: string,
  cb: (r: { deposit: Deposit | null; event: DepositEvent }) => void
): Unsubscribe {
  let prev: Deposit | null | undefined; // undefined until the first snapshot
  return onValue(
    ref(db, `owner_deposits/${studentId}`),
    (snap) => {
      const dep = snap.val() as Deposit | null;
      let event: DepositEvent = null;
      if (prev !== undefined) {
        if (!prev && dep) event = "DEPOSIT_CONFIRMED";
        if (prev && !dep) event = "ITEM_RETRIEVED";
      }
      prev = dep;
      cb({ deposit: dep, event });
    },
    () => cb({ deposit: null, event: null })
  );
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

const historyQuery = (id: string) => query(ref(db, `locker_logs/${id}`), limitToLast(100));

function toRows(snap: DataSnapshot): LogEntry[] {
  const rows: LogEntry[] = [];
  snap.forEach((c) => { rows.push({ id: c.key ?? "", ...(c.val() as Omit<LogEntry, "id">) }); });
  return rows.reverse(); // newest first
}

export const watchHistory = (id: string, cb: (rows: LogEntry[]) => void): Unsubscribe =>
  onValue(historyQuery(id), (s) => cb(toRows(s)), () => cb([]));

export const fetchHistory = async (id: string): Promise<LogEntry[]> => toRows(await get(historyQuery(id)));