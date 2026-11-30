import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Radii, Shadows } from "../../constants/theme";

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

function FloatingTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, 16),
          pointerEvents: "box-none",
        },
      ]}
    >
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          const iconName: keyof typeof Ionicons.glyphMap =
            route.name === "index"
              ? isFocused
                ? "compass"
                : "compass-outline"
              : route.name === "create"
                ? "add"
                : isFocused
                  ? "person"
                  : "person-outline";

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabBtn,
                isFocused && styles.tabBtnActive,
                !isFocused && pressed && styles.tabBtnPressed,
                pressed && styles.tabBtnScale,
              ]}
            >
              <Ionicons
                name={iconName}
                size={route.name === "create" ? 24 : 22}
                color={isFocused ? Colors.brand[700] : Colors.ink[400]}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("Student_Discover"),
          tabBarAccessibilityLabel: t("Student_Discover"),
        }}
      />

      <Tabs.Screen
        name="create"
        options={{
          title: t("Student_CreateEvent"),
          tabBarAccessibilityLabel: t("Student_CreateEvent"),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: t("Nav_Profile"),
          tabBarAccessibilityLabel: t("Nav_Profile"),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 30,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
    borderRadius: Radii.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    ...Shadows.pop,
  },
  tabBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: "#EFF6FF",
  },
  tabBtnPressed: {
    backgroundColor: Colors.ink[50],
  },
  tabBtnScale: {
    transform: [{ scale: 0.94 }],
  },
});
