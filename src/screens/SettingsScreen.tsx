// MODULE 9 / Activity 3: a drawer screen that counts visits with useFocusEffect.
// Drawer screens stay mounted, so a plain useEffect would only run once.
// useFocusEffect runs every time this screen becomes the focused one.
import React, { useCallback, useState } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Screen, Card, Row, PrimaryButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { USE_MOCK } from "../config";
import { colors, space, type } from "../theme";

export default function SettingsScreen() {
  const { studentId, notifications, clearNotifications } = useApp();
  const [visits, setVisits] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setVisits((n) => n + 1);
    }, [])
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Card>
          <Text style={styles.label}>Times you opened Settings this session</Text>
          <Text style={styles.count}>{visits}</Text>
          <PrimaryButton title="Reset counter" variant="ghost" onPress={() => setVisits(0)} />
        </Card>

        <Card style={{ marginTop: space.lg }}>
          <Row label="Student ID" value={studentId ?? "Not linked"} />
          <Row label="Data source" value={USE_MOCK ? "Demo data" : "Live locker"} />
          <Row label="Saved notifications" value={String(notifications.length)} />
        </Card>

        <Text style={styles.note}>Clearing notifications removes them from this phone only.</Text>
        <PrimaryButton title="Clear all notifications" variant="ghost" onPress={clearNotifications} disabled={notifications.length === 0} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: type.body, color: colors.muted },
  count: { fontSize: 56, fontWeight: "800", color: colors.ink, marginVertical: space.sm },
  note: { fontSize: type.small, color: colors.muted, marginTop: space.xl, marginBottom: space.md },
});