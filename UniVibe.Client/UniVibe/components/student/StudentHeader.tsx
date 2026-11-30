import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Radii } from "../../constants/theme";
import { useAuthStore } from "../../store/useAuthStore";
import LanguageSwitch from "../ui/LanguageSwitch";
import Logo from "../ui/Logo";

export default function StudentHeader() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const role = useAuthStore((state) => state.role);

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 8) },
      ]}
    >
      <View style={styles.inner}>
        <Pressable
          onPress={() => router.replace("/(tabs)")}
          accessibilityLabel="UniVibe"
        >
          <Logo tone="dark" size={30} textSize={19} />
        </Pressable>

        <View style={styles.right}>
          {role === "Admin" ? (
            <Pressable
              onPress={() => router.replace("/(admin)" as Href)}
              accessibilityRole="button"
              accessibilityLabel={t("Admin_BrandSubtitle")}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.iconBtnPressed,
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={Colors.brand[600]}
              />
            </Pressable>
          ) : null}
          <LanguageSwitch tone="light" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[200],
  },
  inner: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.ink[50],
    borderWidth: 1,
    borderColor: Colors.ink[200],
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnPressed: {
    backgroundColor: Colors.ink[100],
  },
});
