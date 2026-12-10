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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [studentId, setStudentId] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState<LockerView | null>(null);
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const [history, setHistory] = useState<LogEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const prevState = useRef<LockerState | null>(null);
  const notifsLoaded = useRef(false);

  const notify = useCallback((kind: Kind, title: string, body: string) => {
    const id = `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    setNotifications((list) => [{ id, kind, title, body, at: new Date().toISOString(), read: false }, ...list].slice(0, 100));
  }, []);

  useEffect(() => {
    AsyncStorage.multiGet([NOTIF_KEY, NAME_KEY])
      .then((pairs) => {
        const n = pairs[0]?.[1];
        const name = pairs[1]?.[1];
        if (n) setNotifications(JSON.parse(n) as AppNotification[]);
        if (name) setDisplayName(name);
      })
      .catch(() => {})
      .finally(() => { notifsLoaded.current = true; });
  }, []);
  useEffect(() => {
    if (notifsLoaded.current) AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(notifications)).catch(() => {});
  }, [notifications]);

  useEffect(() => {
    let off = () => {};
    svc.signIn()
      .then(() => { off = svc.watchStudentId(setStudentId); })
      .catch((e: unknown) => { setError(errorMessage(e)); setStudentId(null); });
    return () => off();
  }, []);

  useEffect(() => {
    if (!studentId) return;
    const offLocker = svc.watchLocker((v) => {
      setView(v);
      const prev = prevState.current;
      prevState.current = v.state;
      if (prev && prev !== "OFFLINE" && v.state === "OFFLINE") notify("system", "Locker offline", "The locker stopped reporting. Check its Wi-Fi or power.");
      if (prev === "OFFLINE" && v.state !== "OFFLINE") notify("system", "Locker back online", "The locker is reporting again.");
    });
    const offDeposit = svc.watchDeposit(studentId, ({ deposit: dep, event }) => {
      setDeposit(dep);
      if (event === "DEPOSIT_CONFIRMED") notify("deposit", "Deposit confirmed", "Your item is locked in. Share your PIN with the recipient.");
      if (event === "ITEM_RETRIEVED") notify("pickup", "Item picked up", "Your item was retrieved and the locker is free.");
    });
    const offHistory = svc.watchHistory(studentId, setHistory);
    return () => { offLocker(); offDeposit(); offHistory(); };
  }, [studentId, notify]);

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