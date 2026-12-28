import { Platform } from "react-native";
import type { IconName, Kind, LockerState } from "./types";

export const colors = {
  ink: "#12202F", muted: "#5C6B7A", bg: "#EDF1F4", surface: "#FFFFFF", line: "#D9E0E6", accent: "#2F5BEA",
  ready: "#0E9F83", readySoft: "#DDF4EE",
  inUse: "#A86500", inUseSoft: "#FBEFD2",
  busy: "#2F5BEA", busySoft: "#E1E8FD",
  offline: "#6B7785", offlineSoft: "#E3E7EB",
  danger: "#D6384A", dangerSoft: "#FBE3E6",
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const type = { small: 13, body: 15, title: 17, h2: 22, h1: 30 };

// MODULE 7: iOS shadow vs Android elevation
export const shadow = Platform.select({
  ios: { shadowColor: "#12202F", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 2 },
  default: {},
});

export const STATE_META: Record<LockerState, { fg: string; hint: string }> = {
  AVAILABLE: { fg: colors.ready, hint: "Scan your ID at the kiosk to deposit an item." },
  IN_USE: { fg: colors.inUse, hint: "An item is stored. Open it with a student ID and the owner's PIN." },
  BUSY: { fg: colors.busy, hint: "Someone is at the kiosk right now." },
  OFFLINE: { fg: colors.offline, hint: "No signal from the locker for over 90 seconds." },
  ERROR: { fg: colors.danger, hint: "The kiosk reported a problem. Ask an admin to check it." },
  UNKNOWN: { fg: colors.offline, hint: "Waiting for the locker to report its status." },
};

export const KIND_META: Record<Kind, { fg: string; soft: string }> = {
  deposit: { fg: colors.busy, soft: colors.busySoft },
  pickup: { fg: colors.ready, soft: colors.readySoft },
  alert: { fg: colors.danger, soft: colors.dangerSoft },
  system: { fg: colors.offline, soft: colors.offlineSoft },
};

// Maps the event names your ESP32 writes to /locker_logs/<studentId>.
export const EVENT_META: Record<string, { label: string; kind: Kind; icon: IconName }> = {
  OWNER_ID_VALIDATED: { label: "ID scanned, locker opened", kind: "deposit", icon: "scan-outline" },
  DEPOSIT_COMPLETED: { label: "Deposit completed", kind: "deposit", icon: "download-outline" },
  RECIPIENT_ID_SCANNED: { label: "ID scanned for pickup", kind: "pickup", icon: "scan-outline" },
  PIN_ACCEPTED: { label: "PIN accepted, locker opened", kind: "pickup", icon: "key-outline" },
  PIN_REJECTED: { label: "Wrong PIN attempt", kind: "alert", icon: "warning-outline" },
  RETRIEVAL_COMPLETED: { label: "Pickup completed", kind: "pickup", icon: "checkmark-done-outline" },
  // Written into the OWNER's history when someone else collects the item (firmware patch).
  ITEM_RETRIEVED: { label: "Your item was picked up", kind: "pickup", icon: "checkmark-done-outline" },
  FLOW_CANCELLED: { label: "Operation cancelled", kind: "alert", icon: "close-circle-outline" },
  STUDENT_SAVE_FAILED: { label: "Could not save student record", kind: "alert", icon: "alert-circle-outline" },
  OWNER_SAVE_FAILED: { label: "Could not save deposit", kind: "alert", icon: "alert-circle-outline" },
};