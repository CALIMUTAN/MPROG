import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";
import type { NavigatorScreenParams } from "@react-navigation/native";

export type IconName = ComponentProps<typeof Ionicons>["name"];

// ---------- Data ----------
export type Kind = "deposit" | "pickup" | "alert" | "system";
export type LockerState = "AVAILABLE" | "IN_USE" | "BUSY" | "OFFLINE" | "ERROR" | "UNKNOWN";

export type LockerView = {
  state: LockerState;
  title: string;
  door: "OPEN" | "CLOSED" | null;
  locked: boolean | null;
  rssi?: number;
  updatedAt?: number;
};
export type Deposit = { pin: string; created_at: string };
export type DepositEvent = "DEPOSIT_CONFIRMED" | "ITEM_RETRIEVED" | null;
export type LogEntry = { id: string; event: string; details?: string; timestamp?: string; student_id?: string };
export type AppNotification = { id: string; kind: Kind; title: string; body: string; at: string; read: boolean };
export type Unsubscribe = () => void;

// Both mockService and firebaseService must satisfy this.
export interface LockerService {
  signIn(): Promise<string>;
  watchStudentId(cb: (id: string | null) => void): Unsubscribe;
  linkStudentId(id: string): Promise<void>;
  watchLocker(cb: (v: LockerView) => void): Unsubscribe;
  watchDeposit(studentId: string, cb: (r: { deposit: Deposit | null; event: DepositEvent }) => void): Unsubscribe;
  watchHistory(studentId: string, cb: (rows: LogEntry[]) => void): Unsubscribe;
  fetchHistory(studentId: string): Promise<LogEntry[]>;
}

// ---------- MODULE 9: typed routes ----------
export type HomeStackParamList = {
  Dashboard: undefined;
  LockerDetails: { lockerId: string };
};
export type HistoryStackParamList = {
  History: undefined;
  LogDetail: { log: LogEntry };
};
export type TabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined;
  HistoryTab: NavigatorScreenParams<HistoryStackParamList> | undefined;
  AlertsTab: undefined;
  ProfileTab: undefined;
};
export type DrawerParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Settings: undefined;
};
export type RootStackParamList = {
  LinkStudent: undefined;
  Main: NavigatorScreenParams<DrawerParamList> | undefined;
};