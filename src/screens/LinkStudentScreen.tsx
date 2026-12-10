import React, { useState } from "react";
import { Text, Image, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { Screen, FormField, PrimaryButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { colors, space, type } from "../theme";
import { errorMessage } from "../utils";

export default function LinkStudentScreen() {
  const { linkStudentId, error: authError } = useApp();
  const [id, setId] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const valid = /^\d{10}$/.test(id);
  const fieldError = touched && !valid ? "Enter the 10-digit number printed on your student ID." : submitError;

  const submit = async () => {
    setTouched(true);
    if (!valid) return;
    setBusy(true);
    setSubmitError("");
    try {
      await linkStudentId(id);
    } catch (e: unknown) {
      setSubmitError(`Could not link this ID: ${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom", "left", "right"]}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Image source={require("../../assets/icon.png")} style={styles.logo} />
        <Text style={styles.title}>Link your student ID</Text>
        <Text style={styles.body}>SafeLock uses it to show your deposits, your PIN and your activity.</Text>
        <FormField
          label="Student ID"
          value={id}
          onChangeText={(t) => setId(t.replace(/\D/g, "").slice(0, 10))}
          onBlur={() => setTouched(true)}
          keyboardType="number-pad"
          placeholder="10 digits"
          maxLength={10}
          error={fieldError || (authError ? `Sign-in problem: ${authError}` : "")}
        />
        <PrimaryButton title={busy ? "Linking…" : "Link ID"} onPress={submit} disabled={busy} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", padding: space.xl },
  logo: { width: 72, height: 72, borderRadius: 18, marginBottom: space.lg },
  title: { fontSize: type.h1, fontWeight: "800", color: colors.ink },
  body: { fontSize: type.body, color: colors.muted, marginTop: space.sm, marginBottom: space.xl, lineHeight: 21 },
});