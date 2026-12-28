import React, { useCallback, useMemo, useState } from "react";
import { View, Text, TextInput, FlatList, SectionList, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Screen, Chip, LogRow, EmptyState } from "../components/ui";
import { useApp } from "../context/AppContext";
import { EVENT_META, colors, space, type } from "../theme";
import { prettyDate, logTime, logDayKey } from "../utils";
import type { HistoryStackParamList, Kind, LogEntry } from "../types";

type Props = NativeStackScreenProps<HistoryStackParamList, "History">;
type Filter = "all" | Kind;
type Section = { title: string; data: LogEntry[] };

const UNKNOWN_DAY = "Unknown date";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "deposit", label: "Deposits" },
  { key: "pickup", label: "Pickups" },
  { key: "alert", label: "Alerts" },
];

export default function HistoryScreen({ navigation }: Props) {
  const { history, refreshing, refreshHistory } = useApp();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const openLog = useCallback((log: LogEntry) => navigation.navigate("LogDetail", { log }), [navigation]);

  const sections = useMemo<Section[]>(() => {
    const term = q.trim().toLowerCase();
    const byDay: Record<string, LogEntry[]> = {};
    history.forEach((r) => {
      const meta = EVENT_META[r.event];
      const text = `${meta?.label ?? r.event} ${r.details ?? ""}`.toLowerCase();
      if (filter !== "all" && meta?.kind !== filter) return;
      if (term && !text.includes(term)) return;
      // Prefers the server `ts`, falls back to the kiosk string (UTC+8).
      const day = logTime(r) > 0 ? logDayKey(r) : UNKNOWN_DAY;
      (byDay[day] = byDay[day] ?? []).push(r);
    });

    // Newest day first; entries with no usable time go last (not first, as a plain reverse sort would do).
    const days = Object.keys(byDay).filter((d) => d !== UNKNOWN_DAY).sort().reverse();
    if (byDay[UNKNOWN_DAY]) days.push(UNKNOWN_DAY);
    return days.map((day) => ({ title: day, data: byDay[day] }));
  }, [history, q, filter]);

  return (
    <Screen>
      <View style={styles.top}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search activity"
          placeholderTextColor="#8A97A5"
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.search}
        />
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(f) => f.key}
          extraData={filter}
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: space.sm }}
          renderItem={({ item }) => <Chip label={item.label} active={filter === item.key} onPress={() => setFilter(item.key)} />}
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <LogRow item={item} onOpen={openLog} />}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title === UNKNOWN_DAY ? UNKNOWN_DAY : prettyDate(section.title)}</Text>
        )}
        stickySectionHeadersEnabled
        refreshing={refreshing}
        onRefresh={refreshHistory}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="time-outline" title="No activity found" body={q || filter !== "all" ? "Try a different search or filter." : "Your deposits and pickups will appear here."} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { padding: space.lg, paddingBottom: space.sm, gap: space.md },
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: space.md, paddingVertical: 10, fontSize: type.body, color: colors.ink },
  list: { paddingHorizontal: space.lg, paddingBottom: space.xl * 2 },
  sectionHeader: { fontSize: type.small, fontWeight: "700", color: colors.muted, backgroundColor: colors.bg, paddingVertical: space.sm },
});