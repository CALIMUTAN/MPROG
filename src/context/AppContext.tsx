import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import svc from "../services";
import { errorMessage } from "../utils";
import type { AppNotification, Deposit, Kind, LockerState, LockerView, LogEntry } from "../types";

type AppValue = {
  studentId: string | null | undefined; // undefined = loading, null = not linked yet
  view: LockerView | null;
  deposit: Deposit | null;
  history: LogEntry[];
  refreshing: boolean;
  refreshHistory: () => Promise<void>;
  notifications: AppNotification[];
  unreadCount: number;
  markAllRead: () => void;
  clearNotifications: () => void;
  displayName: string;
  saveDisplayName: (name: string) => void;
  linkStudentId: (id: string) => Promise<void>;
  error: string | null;
};

const Ctx = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
}

const NOTIF_KEY = "safelock.notifications";
const NAME_KEY = "safelock.displayName";
const CURSOR_KEY = "safelock.logCursor"; // newest history entry already turned into a notification

// History entries (written by the ESP32 into the OWNER's history) that deserve a notification.
// Driving notifications from history means events that happened while the app was closed
// still show up the next time it opens.
const LOG_NOTIFS: Record<string, { kind: Kind; title: string; body: string }> = {
  DEPOSIT_COMPLETED: { kind: "deposit", title: "Deposit confirmed", body: "Your item is locked in. Share your PIN with the recipient." },
  ITEM_RETRIEVED: { kind: "pickup", title: "Item picked up", body: "Your item was retrieved and the locker is free." },
  PIN_REJECTED: { kind: "system", title: "Wrong PIN attempt", body: "A wrong PIN was entered for your item." },
};

// `ts` (server time) comes from the firmware patch; add `ts?: number` to LogEntry in types.ts.
type LogWithExtras = LogEntry & { ts?: number; details?: string };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [studentId, setStudentId] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState<LockerView | null>(null);
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const [history, setHistory] = useState<LogEntry[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const prevState = useRef<LockerState | null>(null);
  const notifsLoaded = useRef(false);
  const logCursor = useRef<string | null>(null); // null = never set on this install

  const notify = useCallback((kind: Kind, title: string, body: string, atMs?: number) => {
    const id = `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    const at = new Date(atMs && atMs > 0 ? atMs : Date.now()).toISOString();
    setNotifications((list) => [{ id, kind, title, body, at, read: false }, ...list].slice(0, 100));
  }, []);

  // Load saved notifications, display name and the notification cursor.
  useEffect(() => {
    AsyncStorage.multiGet([NOTIF_KEY, NAME_KEY, CURSOR_KEY])
      .then((pairs) => {
        const n = pairs[0]?.[1];
        const name = pairs[1]?.[1];
        const cursor = pairs[2]?.[1];
        if (n) setNotifications(JSON.parse(n) as AppNotification[]);
        if (name) setDisplayName(name);
        if (cursor != null) logCursor.current = cursor;
      })
      .catch(() => {})
      .finally(() => {
        notifsLoaded.current = true;
        setStorageReady(true);
      });
  }, []);
  useEffect(() => {
    if (notifsLoaded.current) AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(notifications)).catch(() => {});
  }, [notifications]);

  // Sign in, then watch which student this device is linked to.
  // FIX: `cancelled` stops a listener from being created (and leaking) if we unmount mid sign-in.
  useEffect(() => {
    let cancelled = false;
    let off = () => {};
    svc.signIn()
      .then(() => {
        if (!cancelled) off = svc.watchStudentId(setStudentId);
      })
      .catch((e: unknown) => {
        setError(errorMessage(e));
        setStudentId(null);
      });
    return () => {
      cancelled = true;
      off();
    };
  }, []);

  useEffect(() => {
    // FIX: clear stale data when the student is unlinked, so nothing from the old link lingers.
    if (!studentId) {
      setView(null);
      setDeposit(null);
      setHistory([]);
      setHistoryLoaded(false);
      prevState.current = null;
      return;
    }

    const offLocker = svc.watchLocker((v) => {
      setView(v);
      const prev = prevState.current;
      prevState.current = v.state;
      // Ignore UNKNOWN -> OFFLINE: UNKNOWN is the state before the first snapshot arrives.
      if (prev && prev !== "OFFLINE" && prev !== "UNKNOWN" && v.state === "OFFLINE") {
        notify("system", "Locker offline", "The locker stopped reporting. Check its Wi-Fi or power.");
      }
      if (prev === "OFFLINE" && v.state !== "OFFLINE") notify("system", "Locker back online", "The locker is reporting again.");
    });

    // Deposit state only. Notifications now come from history (below) so they are not duplicated.
    const offDeposit = svc.watchDeposit(studentId, ({ deposit: dep }) => setDeposit(dep));

    const offHistory = svc.watchHistory(studentId, (rows) => {
      setHistory(rows);
      setHistoryLoaded(true);
    });

    return () => {
      offLocker();
      offDeposit();
      offHistory();
    };
  }, [studentId, notify]);

  // NEW: turn unseen history entries into notifications (works for events missed while the app was closed).
  useEffect(() => {
    if (!storageReady || !studentId || !historyLoaded) return;

    // Firebase push IDs sort chronologically, so the largest id is the newest entry.
    const maxId = history.reduce((m, l) => (l.id > m ? l.id : m), "");
    const cursor = logCursor.current;

    // First run on this install: treat existing history as already seen (no notification flood).
    if (cursor === null) {
      logCursor.current = maxId;
      AsyncStorage.setItem(CURSOR_KEY, maxId).catch(() => {});
      return;
    }

    const fresh = (history as LogWithExtras[])
      .filter((l) => l.id > cursor && LOG_NOTIFS[l.event])
      .reverse(); // history is newest-first; notify oldest-first so the newest ends on top
    for (const l of fresh) {
      const n = LOG_NOTIFS[l.event];
      notify(n.kind, n.title, n.body, l.ts);
    }

    if (maxId > cursor) {
      logCursor.current = maxId;
      AsyncStorage.setItem(CURSOR_KEY, maxId).catch(() => {});
    }
  }, [history, historyLoaded, studentId, storageReady, notify]);

  const refreshHistory = useCallback(async () => {
    if (!studentId) return;
    setRefreshing(true);
    try { setHistory(await svc.fetchHistory(studentId)); } catch (e: unknown) { setError(errorMessage(e)); } finally { setRefreshing(false); }
  }, [studentId]);

  const linkStudentId = useCallback((id: string) => svc.linkStudentId(id), []);
  const markAllRead = useCallback(
    () => setNotifications((l) => (l.some((n) => !n.read) ? l.map((n) => ({ ...n, read: true })) : l)),
    []
  );
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const saveDisplayName = useCallback((name: string) => {
    setDisplayName(name);
    AsyncStorage.setItem(NAME_KEY, name).catch(() => {});
  }, []);
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const value = useMemo<AppValue>(
    () => ({ studentId, view, deposit, history, refreshing, refreshHistory, notifications, unreadCount, markAllRead, clearNotifications, displayName, saveDisplayName, linkStudentId, error }),
    [studentId, view, deposit, history, refreshing, refreshHistory, notifications, unreadCount, markAllRead, clearNotifications, displayName, saveDisplayName, linkStudentId, error]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}