import React from "react";
import { View, Text, Pressable, TextInput, StyleSheet, Platform, type StyleProp, type ViewStyle, type TextInputProps } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space, type, shadow, STATE_META, EVENT_META, KIND_META } from "../theme";
import { logClock } from "../utils";
import type { IconName, LockerView, LogEntry } from "../types";

export function Screen({ children, edges = ["left", "right"] }: { children: React.ReactNode; edges?: Edge[] }) {
  return (
    <SafeAreaView edges={edges} style={s.screen}>
      <View style={s.content}>{children}</View>
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && s.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function PrimaryButton({ title, onPress, disabled, variant = "solid" }: {
  title: string; onPress: () => void; disabled?: boolean; variant?: "solid" | "ghost";
}) {
  const ghost = variant === "ghost";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, ghost && s.btnGhost, disabled && s.btnDisabled, pressed && s.pressed]}
    >
      <Text style={[s.btnText, ghost && { color: colors.accent }]}>{title}</Text>
    </Pressable>
  );
}

export function FormField({ label, error, ...inputProps }: { label: string; error?: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#8A97A5" style={[s.input, !!error && s.inputError]} {...inputProps} />
      {!!error && <Text style={s.errorText}>{error}</Text>}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}>
      <Text style={[s.chipText, active && { color: "#fff" }]}>{label}</Text>
    </Pressable>
  );
}

export function EmptyState({ icon = "file-tray-outline", title, body }: { icon?: IconName; title: string; body?: string }) {
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={34} color={colors.muted} />
      <Text style={s.emptyTitle}>{title}</Text>
      {!!body && <Text style={s.emptyBody}>{body}</Text>}
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}

// MODULE 9: opens the drawer from any nested screen (the action bubbles up to the Drawer).
export function MenuButton({ inset }: { inset?: boolean }) {
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      hitSlop={12}
      accessibilityLabel="Open menu"
      style={inset && { marginLeft: space.lg }}
    >
      <Ionicons name="menu" size={26} color={colors.ink} />
    </Pressable>
  );
}

export function DoorGlyph({ open, dim }: { open: boolean; dim?: boolean }) {
  return (
    <View style={[s.doorFrame, open && s.doorFrameOpen, dim && { opacity: 0.45 }]}>
      <View style={[s.doorLeaf, { width: open ? "38%" : "100%" }]}>
        <View style={s.doorKnob} />
      </View>
    </View>
  );
}

export function LockerHero({ view, onPress }: { view: LockerView | null; onPress?: () => void }) {
  const v: LockerView = view ?? { state: "UNKNOWN", title: "Connecting…", door: null, locked: null };
  const meta = STATE_META[v.state];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.hero, { backgroundColor: meta.fg }, pressed && s.pressed]}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <Text style={s.heroTitle}>{v.title}</Text>
        <Text style={s.heroHint}>{meta.hint}</Text>
        {!!v.door && (
          <View style={s.heroPills}>
            <Text style={s.pill}>{v.door === "OPEN" ? "Door open" : "Door closed"}</Text>
            <Text style={s.pill}>{v.locked ? "Locked" : "Unlocked"}</Text>
          </View>
        )}
      </View>
      <DoorGlyph open={v.door === "OPEN"} dim={!v.door} />
    </Pressable>
  );
}

// MODULE 8: React.memo row; the parent passes a stable onOpen (useCallback).
export const LogRow = React.memo(function LogRow({ item, onOpen }: { item: LogEntry; onOpen: (log: LogEntry) => void }) {
  const meta = EVENT_META[item.event] ?? { label: item.event, kind: "system" as const, icon: "ellipse-outline" as IconName };
  const k = KIND_META[meta.kind];
  return (
    <Pressable onPress={() => onOpen(item)} style={({ pressed }) => [s.logRow, pressed && s.pressed]}>
      <View style={[s.logIcon, { backgroundColor: k.soft }]}>
        <Ionicons name={meta.icon} size={18} color={k.fg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.logTitle}>{meta.label}</Text>
        {!!item.details && <Text style={s.logSub} numberOfLines={1}>{item.details}</Text>}
      </View>
      {/* Prefers the server `ts`, falls back to the kiosk string (UTC+8); empty when the time is unknown. */}
      <Text style={s.logTime}>{logClock(item)}</Text>
    </Pressable>
  );
});

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" },
  pressed: { opacity: 0.85 },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: space.lg, ...shadow },
  btn: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.accent },
  btnDisabled: { opacity: 0.45 },
  btnText: { color: "#fff", fontSize: type.body, fontWeight: "700" },
  label: { fontSize: type.small, fontWeight: "600", color: colors.muted, marginBottom: space.xs },
  input: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10,
    paddingHorizontal: space.md, paddingVertical: Platform.OS === "ios" ? 14 : 10, fontSize: type.title, color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: type.small, marginTop: space.xs },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: type.small, fontWeight: "600", color: colors.ink },
  empty: { alignItems: "center", padding: space.xl, gap: space.sm },
  emptyTitle: { fontSize: type.title, fontWeight: "700", color: colors.ink, textAlign: "center" },
  emptyBody: { fontSize: type.body, color: colors.muted, textAlign: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowLabel: { color: colors.muted, fontSize: type.body },
  rowValue: { color: colors.ink, fontSize: type.body, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  hero: { borderRadius: 24, padding: space.xl, flexDirection: "row", alignItems: "center", ...shadow },
  heroTitle: { color: "#fff", fontSize: type.h2, fontWeight: "800" },
  heroHint: { color: "rgba(255,255,255,0.88)", fontSize: type.body, marginTop: space.xs, lineHeight: 21 },
  heroPills: { flexDirection: "row", gap: space.sm, marginTop: space.md },
  pill: { color: "#fff", fontSize: type.small, fontWeight: "600", backgroundColor: "rgba(255,255,255,0.22)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  doorFrame: { width: 64, height: 88, borderWidth: 3, borderColor: "#fff", borderRadius: 6, flexDirection: "row", backgroundColor: "rgba(255,255,255,0.12)" },
  doorFrameOpen: { backgroundColor: "rgba(0,0,0,0.35)" },
  doorLeaf: { height: "100%", backgroundColor: "rgba(255,255,255,0.92)", justifyContent: "center", alignItems: "flex-end", paddingRight: 6 },
  doorKnob: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.ink },
  logRow: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface, borderRadius: 12, padding: space.md, marginBottom: space.sm, ...shadow },
  logIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  logTitle: { fontSize: type.body, fontWeight: "600", color: colors.ink },
  logSub: { fontSize: type.small, color: colors.muted, marginTop: 2 },
  logTime: { fontSize: type.small, color: colors.muted },
});