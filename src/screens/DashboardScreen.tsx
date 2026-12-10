import React, { useCallback, useState } from "react";
import { View, Text, Image, ScrollView, Pressable, Share, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { Screen, Card, LockerHero, PrimaryButton, EmptyState, LogRow, MenuButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { colors, space, type } from "../theme";
import type { HomeStackParamList, LogEntry, TabParamList } from "../types";

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, "Dashboard">,
  BottomTabScreenProps<TabParamList>
>;

export default function DashboardScreen({ navigation }: Props) {
  const { view, deposit, history, displayName, studentId } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 700;
  const [showPin, setShowPin] = useState(false);

  const openLog = useCallback(
    (log: LogEntry) => navigation.navigate("HistoryTab", { screen: "LogDetail", params: { log } }),
    [navigation]
  );

  const sharePin = () => {
    if (!deposit) return;
    Share.share({ message: `SafeLock pickup PIN: ${deposit.pin}. Scan your student ID at the locker, then enter this PIN.` });
  };

  return (
    <Screen edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <MenuButton />
          <Image source={require("../../assets/icon.png")} style={styles.logo} />
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>{displayName ? `Hi, ${displayName}` : "SafeLock"}</Text>
            <Text style={styles.sub}>Student ID ending {studentId?.slice(-4)}</Text>
          </View>
        </View>

        <View style={[styles.cols, wide && styles.colsWide]}>
          <View style={wide && styles.col}>
            <LockerHero view={view} onPress={() => navigation.navigate("LockerDetails", { lockerId: "locker-1" })} />
          </View>

          <View style={wide && styles.col}>
            <Card>
              <Text style={styles.cardTitle}>My deposit</Text>
              {deposit ? (
                <>
                  <Text style={styles.sub}>Stored {deposit.created_at}</Text>
                  <View style={styles.pinRow}>
                    <Text style={styles.pin}>{showPin ? deposit.pin : "••••"}</Text>
                    <Pressable onPress={() => setShowPin((v) => !v)} hitSlop={12} accessibilityLabel={showPin ? "Hide PIN" : "Show PIN"}>
                      <Ionicons name={showPin ? "eye-off-outline" : "eye-outline"} size={24} color={colors.muted} />
                    </Pressable>
                  </View>
                  <PrimaryButton title="Share PIN with recipient" onPress={sharePin} />
                </>
              ) : (
                <EmptyState icon="cube-outline" title="Nothing stored" body="Scan your ID at the kiosk to deposit an item." />
              )}
            </Card>
          </View>
        </View>

        <View style={styles.recentHead}>
          <Text style={styles.cardTitle}>Recent activity</Text>
          <Pressable onPress={() => navigation.navigate("HistoryTab")} hitSlop={10}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>
        {history.slice(0, 3).map((h) => (
          <LogRow key={h.id} item={h} onOpen={openLog} />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.lg, paddingBottom: space.xl * 2 },
  header: { flexDirection: "row", alignItems: "center", gap: space.md, marginBottom: space.lg },
  logo: { width: 44, height: 44, borderRadius: 11 },
  hello: { fontSize: type.h2, fontWeight: "800", color: colors.ink },
  sub: { fontSize: type.small, color: colors.muted },
  cols: { gap: space.lg },
  colsWide: { flexDirection: "row", alignItems: "stretch" },
  col: { flex: 1 },
  cardTitle: { fontSize: type.title, fontWeight: "700", color: colors.ink, marginBottom: space.xs },
  pinRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: space.md },
  pin: { fontSize: 36, fontWeight: "800", letterSpacing: 8, color: colors.ink },
  recentHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: space.xl, marginBottom: space.sm },
  link: { color: colors.accent, fontWeight: "700", fontSize: type.body },
});