import React, { useEffect, useState } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { Screen, Card, Row, FormField, PrimaryButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { USE_MOCK } from "../config";
import { colors, space, type } from "../theme";

export default function ProfileScreen() {
  const { studentId, displayName, saveDisplayName } = useApp();
  const [name, setName] = useState(displayName);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // The saved name loads asynchronously from storage, so follow it when it arrives.
  useEffect(() => {
    setName(displayName);
  }, [displayName]);

  const save = () => {
    const v = name.trim();
    if (v.length < 2 || v.length > 30) { setSaved(false); setError("Use 2 to 30 characters."); return; }
    setError("");
    saveDisplayName(v);
    setSaved(true);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Card>
          <Row label="Student ID" value={studentId ?? "Not linked"} />
          <Row label="Data source" value={USE_MOCK ? "Demo data" : "Live locker"} />
        </Card>
        <Text style={styles.h}>Display name</Text>
        <FormField
          label="Shown on your dashboard"
          value={name}
          onChangeText={(t) => { setName(t); setSaved(false); }}
          placeholder="e.g. Shadrock"
          autoCapitalize="words"
          error={error}
        />
        <PrimaryButton title={saved ? "Saved" : "Save name"} onPress={save} />
        <Text style={styles.note}>
          Your PIN is set at the locker kiosk and is never shown in this app. Only share it with the person collecting your item.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: type.title, fontWeight: "700", color: colors.ink, marginTop: space.xl, marginBottom: space.md },
  note: { fontSize: type.small, color: colors.muted, marginTop: space.xl, lineHeight: 19 },
});