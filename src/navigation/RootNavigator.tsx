// MODULE 9: Root Stack (gate) > Drawer > Bottom Tabs > nested Stacks, all with typed param lists.
import React from "react";
import { ActivityIndicator, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { Ionicons } from "@expo/vector-icons";

import DashboardScreen from "../screens/DashboardScreen";
import LockerDetailsScreen from "../screens/LockerDetailsScreen";
import HistoryScreen from "../screens/HistoryScreen";
import LogDetailScreen from "../screens/LogDetailScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import ProfileScreen from "../screens/ProfileScreen";
import SettingsScreen from "../screens/SettingsScreen";
import LinkStudentScreen from "../screens/LinkStudentScreen";
import { MenuButton } from "../components/ui";
import { useApp } from "../context/AppContext";
import { colors } from "../theme";
import type { DrawerParamList, HistoryStackParamList, HomeStackParamList, IconName, RootStackParamList, TabParamList } from "../types";

const baseHeader = {
  headerStyle: { backgroundColor: colors.bg },
  headerShadowVisible: false,
  headerTintColor: colors.ink,
  headerTitleStyle: { fontWeight: "700" as const },
};

// ---- Stack inside the Home tab ----
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={baseHeader}>
      <HomeStack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <HomeStack.Screen
        name="LockerDetails"
        component={LockerDetailsScreen}
        options={({ route }) => ({ title: `Locker ${route.params.lockerId.split("-")[1]}` })}
      />
    </HomeStack.Navigator>
  );
}

// ---- Stack inside the History tab ----
const HistoryStack = createNativeStackNavigator<HistoryStackParamList>();
function HistoryStackScreen() {
  return (
    <HistoryStack.Navigator screenOptions={baseHeader}>
      <HistoryStack.Screen name="History" component={HistoryScreen} options={{ headerLeft: () => <MenuButton inset /> }} />
      <HistoryStack.Screen name="LogDetail" component={LogDetailScreen} options={{ title: "Activity detail" }} />
    </HistoryStack.Navigator>
  );
}

// ---- Bottom tabs ----
const Tab = createBottomTabNavigator<TabParamList>();
const TAB_ICONS: Record<keyof TabParamList, IconName> = {
  HomeTab: "home-outline",
  HistoryTab: "time-outline",
  AlertsTab: "notifications-outline",
  ProfileTab: "person-outline",
};

function Tabs() {
  const { unreadCount } = useApp();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...baseHeader,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackScreen} options={{ title: "Home", headerShown: false }} />
      <Tab.Screen name="HistoryTab" component={HistoryStackScreen} options={{ title: "History", headerShown: false }} />
      <Tab.Screen
        name="AlertsTab"
        component={NotificationsScreen}
        options={{
          title: "Alerts",
          headerTitle: "Notifications",
          headerLeft: () => <MenuButton inset />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: "Profile", headerTitle: "Profile", headerLeft: () => <MenuButton inset /> }}
      />
    </Tab.Navigator>
  );
}

// ---- Drawer wraps the tabs and adds Settings ----
const Drawer = createDrawerNavigator<DrawerParamList>();
function MainDrawer() {
  return (
    <Drawer.Navigator screenOptions={{ ...baseHeader, drawerActiveTintColor: colors.accent }}>
      <Drawer.Screen
        name="Tabs"
        component={Tabs}
        options={{
          title: "Home",
          headerShown: false, // the tabs and stacks draw their own headers: avoids a doubled header
          drawerIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ drawerIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} /> }}
      />
    </Drawer.Navigator>
  );
}

// ---- Root stack: link screen until a student ID is linked ----
const Root = createNativeStackNavigator<RootStackParamList>();
export default function RootNavigator() {
  const { studentId } = useApp();
  if (studentId === undefined) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return (
    <Root.Navigator screenOptions={{ headerShown: false }}>
      {studentId ? <Root.Screen name="Main" component={MainDrawer} /> : <Root.Screen name="LinkStudent" component={LinkStudentScreen} />}
    </Root.Navigator>
  );
}