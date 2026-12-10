import React, { useCallback, useLayoutEffect } from "react";
import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { Screen, EmptyState, Card } from "../components/ui";
import { useApp } from "../context/AppContext";
import { KIND_META, colors, space, type } from "../theme";
import { timeAgo } from "../utils";
import type { IconName, Kind, TabParamList } from "../types";

type Props = BottomTabScreenProps<TabParamList, "AlertsTab">;

const ICONS: Record<Kind, IconName> = {
  deposit: "download-outline",
  pickup: "checkmark-done-outline",
  alert: "warning-outline",
  system: "wifi-outline",
};

export default function NotificationsScreen({ navigation }: Props) {
  const { notifications, markAllRead, clearNotifications } = useApp();

  // Mark everything read when you leave, so the badge stays visible while you arrive.
  useFocusEffect(useCallback(() => () => markAllRead(), [markAllRead]));

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        notifications.length ? (
          <Pressable onPress={clearNotifications} hitSlop={10} style={{ marginRight: space.lg }}>
            <Text style={styles.clear}>Clear</Text>
          </Pressable>
        ) : null,
    });
  }, [navigation, notifications.length, clearNotifications]);

  return (
    <Screen>
      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="notifications-outline" title="You're all caught up" body="Deposits, pickups and locker status changes show up here." />}
        renderItem={({ item }) => {
          const k = KIND_META[item.kind];
          return (
            <Card style={styles.item}>
              <View style={[styles.icon, { backgroundColor: k.soft }]}>
                <Ionicons name={ICONS[item.kind]} size={18} color={k.fg} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, !item.read && styles.unread]}>{item.title}</Text>
                  {!item.read && <View style={styles.dot} />}
                </View>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.time}>{timeAgo(item.at)}</Text>
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.sm, flexGrow: 1 },
  clear: { color: colors.accent, fontWeight: "700", fontSize: type.body },
  item: { flexDirection: "row", gap: space.md, padding: space.md },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  title: { fontSize: type.body, color: colors.ink, fontWeight: "600" },
  unread: { fontWeight: "800" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  body: { fontSize: type.body, color: colors.muted, marginTop: 2, lineHeight: 21 },
  time: { fontSize: type.small, color: colors.muted, marginTop: space.xs },
});