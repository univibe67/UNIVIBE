import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Fonts, Layout, Shadows } from "../../constants/theme";
import { useAuthStore } from "../../store/useAuthStore";

export default function AdminTabsLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.role);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (role !== "Admin") {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.brand[700],
        tabBarInactiveTintColor: Colors.ink[400],
        tabBarLabelStyle: {
          fontFamily: Fonts.sansSemiBold,
          fontSize: 11,
          fontWeight: "600",
        },
        tabBarItemStyle: isTablet ? { maxWidth: 160 } : undefined,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.ink[200],
          borderTopWidth: 1,
          height:
            58 +
            (Platform.OS === "ios"
              ? insets.bottom
              : Math.max(insets.bottom, 6)),
          paddingBottom:
            Platform.OS === "ios"
              ? insets.bottom
              : Math.max(insets.bottom, 6),
          paddingTop: 6,
          justifyContent: isTablet ? "center" : undefined,
          ...Shadows.card,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("Admin_NavigationOverview"),
          tabBarLabel: t("Admin_NavigationOverview"),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "grid" : "grid-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="events"
        options={{
          title: t("Admin_NavigationEvents"),
          tabBarLabel: t("Admin_NavigationEvents"),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="users"
        options={{
          title: t("Admin_NavigationUsers"),
          tabBarLabel: t("Admin_NavigationUsers"),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "people" : "people-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="feedback"
        options={{
          title: t("Admin_NavigationFeedback"),
          tabBarLabel: t("Admin_NavigationFeedback"),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "chatbox-ellipses" : "chatbox-ellipses-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
