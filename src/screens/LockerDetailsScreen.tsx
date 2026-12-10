import React from "react";
import { ScrollView, Text, View, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Screen, Card, Row, LockerHero } from "../components/ui";
import { useApp } from "../context/AppContext";
import { timeAgo } from "../utils";
import { colors, space, type } from "../theme";
import type { HomeStackParamList } from "../types";

type Props = NativeStackScreenProps<HomeStackParamList, "LockerDetails">;

const OWNER_STEPS = ["Scan your student ID at the kiosk.", "Create and confirm a 4-digit PIN.", "Place your item and close the door.", "Share the PIN with the recipient."];
const RECIPIENT_STEPS = ["Scan your own student ID.", "Enter the owner's PIN.", "Take the item and close the door."];

const signal = (rssi?: number) => (rssi == null ? "Unknown" : rssi >= -60 ? "Strong" : rssi >= -75 ? "Fair" : "Weak");

export default function LockerDetailsScreen({ route }: Props) {
  const { lockerId } = route.params; // typed: string
  const { view } = useApp();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <LockerHero view={view} />
        <Card style={{ marginTop: space.lg }}>
          <Text style={styles.h}>Status ({lockerId})</Text>
          <Row label="Door" value={view?.door ? (view.door === "OPEN" ? "Open" : "Closed") : "Unknown"} />
          <Row label="Lock" value={view?.locked == null ? "Unknown" : view.locked ? "Locked" : "Unlocked"} />
          <Row label="Wi-Fi signal" value={signal(view?.rssi)} />
          <Row label="Last update" value={view?.updatedAt ? timeAgo(new Date(view.updatedAt).toISOString()) : "Unknown"} />
        </Card>
        <Card style={{ marginTop: space.lg }}>
          <Text style={styles.h}>Depositing an item</Text>
          {OWNER_STEPS.map((t, i) => <Step key={t} n={i + 1} text={t} />)}
        </Card>
        <Card style={{ marginTop: space.lg }}>
          <Text style={styles.h}>Picking up an item</Text>
          {RECIPIENT_STEPS.map((t, i) => <Step key={t} n={i + 1} text={t} />)}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const Step = ({ n, text }: { n: number; text: string }) => (
  <View style={styles.step}>
    <Text style={styles.num}>{n}</Text>
    <Text style={styles.stepText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  scroll: { padding: space.lg, paddingBottom: space.xl * 2 },
  h: { fontSize: type.title, fontWeight: "700", color: colors.ink, marginBottom: space.sm },
  step: { flexDirection: "row", gap: space.md, paddingVertical: 6, alignItems: "flex-start" },
  num: { width: 24, height: 24, borderRadius: 12, textAlign: "center", lineHeight: 24, backgroundColor: colors.busySoft, color: colors.accent, fontWeight: "700", overflow: "hidden" },
  stepText: { flex: 1, fontSize: type.body, color: colors.ink, lineHeight: 22 },
});