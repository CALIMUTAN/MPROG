import React, { useCallback } from "react";
import { View, Text, Image, ScrollView, Pressable, Share, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { Screen, Card, LockerHero, PrimaryButton, EmptyState, LogRow, MenuButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { timeAgo } from "../utils";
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

  const openLog = useCallback(
    (log: LogEntry) => navigation.navigate("HistoryTab", { screen: "LogDetail", params: { log } }),
    [navigation]
  );

  // The PIN is chosen at the kiosk and never reaches the app, so this shares instructions only.
  const shareInstructions = () => {
    Share.share({
      message: "SafeLock pickup: scan your own student ID at the locker, then enter the 4-digit PIN I gave you.",
    });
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
                  <Text style={styles.sub}>
                    Stored {deposit.deposited_at ? timeAgo(new Date(deposit.deposited_at).toISOString()) : "recently"}
                  </Text>
                  <View style={styles.note}>
                    <Ionicons name="lock-closed-outline" size={22} color={colors.muted} />
                    <Text style={styles.noteText}>
                      Your PIN was set at the kiosk and is not shown in the app. Give it to the person collecting your item.
                    </Text>
                  </View>
                  <PrimaryButton title="Share pickup instructions" onPress={shareInstructions} />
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
  note: { flexDirection: "row", alignItems: "flex-start", gap: space.md, marginVertical: space.md },
  noteText: { flex: 1, fontSize: type.body, color: colors.ink, lineHeight: 22 },
  recentHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: space.xl, marginBottom: space.sm },
  link: { color: colors.accent, fontWeight: "700", fontSize: type.body },
});