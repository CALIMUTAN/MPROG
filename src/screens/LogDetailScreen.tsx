import React from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Screen, Card, Row } from "../components/ui";
import { EVENT_META, KIND_META, colors, space, type } from "../theme";
import { prettyDate, logTime, logDayKey, logClock } from "../utils";
import type { HistoryStackParamList, IconName } from "../types";

type Props = NativeStackScreenProps<HistoryStackParamList, "LogDetail">;

export default function LogDetailScreen({ route }: Props) {
  const { log } = route.params; // typed: LogEntry
  const meta = EVENT_META[log.event] ?? { label: log.event, kind: "system" as const, icon: "ellipse-outline" as IconName };
  const k = KIND_META[meta.kind];
  const when = logTime(log) > 0 ? `${prettyDate(logDayKey(log))}, ${logClock(log)}` : "Unknown";
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: k.soft }]}>
            <Ionicons name={meta.icon} size={28} color={k.fg} />
          </View>
          <Text style={styles.title}>{meta.label}</Text>
        </View>
        <Card>
          <Row label="Time" value={when} />
          <Row label="Details" value={log.details ?? "None"} />
          <Row label="Event code" value={log.event} />
          <Row label="Student ID" value={log.student_id ?? "Unknown"} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: space.md, marginVertical: space.xl },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  title: { fontSize: type.h2, fontWeight: "800", color: colors.ink, textAlign: "center" },
});