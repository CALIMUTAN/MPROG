import React, { useState } from "react";
import { Text, Image, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { Screen, FormField, PrimaryButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { colors, space, type } from "../theme";
import { errorMessage } from "../utils";

const LINK_TIMEOUT_MS = 15000;

// Realtime Database writes do not fail while the phone is offline: they wait for a connection,
// so without a timeout the button would show "Linking..." forever.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("No connection. Check your internet and try again.")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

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
      // On success nothing else is needed here: the student-ID listener fires and RootNavigator
      // replaces this screen with the main app.
      await withTimeout(linkStudentId(id), LINK_TIMEOUT_MS);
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
        <Text style={styles.body}>
          Scan your student ID at the SafeLock kiosk first. Then enter the same 10-digit number here to see the locker
          status, your deposits and your activity.
        </Text>
        <FormField
          label="Student ID"
          value={id}
          onChangeText={(t) => {
            setId(t.replace(/\D/g, "").slice(0, 10));
            if (submitError) setSubmitError(""); // clear the old error once they edit the number
          }}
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