import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors, Fonts, Layout, Radii } from "../../constants/theme";
import LanguageSwitch from "../ui/LanguageSwitch";
import Logo from "../ui/Logo";

interface AuthShellProps {
  title?: string;
  description?: string;
  backTo?: {
    label: string;
    onPress?: () => void;
  };
  wide?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

export default function AuthShell({
  title,
  description,
  backTo,
  wide = false,
  footer,
  children,
}: AuthShellProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;
  const isSplitDesktop = width >= 920;
  const maxWidth = wide ? 620 : 420;

  const points: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    text: string;
    bg: string;
    color: string;
  }[] = [
    {
      icon: "calendar-outline",
      title: t("UI_AuthPointDiscover"),
      text: t("UI_AuthPointDiscoverText"),
      bg: "rgba(51, 120, 240, 0.25)",
      color: Colors.brand[200],
    },
    {
      icon: "ticket-outline",
      title: t("UI_AuthPointJoin"),
      text: t("UI_AuthPointJoinText"),
      bg: "rgba(16, 185, 129, 0.2)",
      color: "#6ee7b7",
    },
    {
      icon: "chatbubbles-outline",
      title: t("UI_AuthPointChat"),
      text: t("UI_AuthPointChatText"),
      bg: "rgba(239, 54, 83, 0.2)",
      color: Colors.coral[200],
    },
  ];

  const formColumn = (
    <ScrollView
      bounces
      overScrollMode="always"
      contentContainerStyle={[
        styles.scrollContent,
        isTablet && styles.scrollContentTablet,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          accessibilityLabel="UniVibe"
        >
          <Logo tone="dark" />
        </Pressable>
        <LanguageSwitch tone="light" />
      </View>

      <View style={[styles.main, { maxWidth }]}>
        {backTo ? (
          <Pressable
            onPress={backTo.onPress ?? (() => router.back())}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
          >
            <Ionicons name="arrow-back" size={16} color={Colors.ink[500]} />
            <Text style={styles.backLabel}>{backTo.label}</Text>
          </Pressable>
        ) : null}

        {title ? (
          <View style={styles.titleBlock}>
            <Text style={[styles.title, isTablet && styles.titleTablet]}>
              {title}
            </Text>
            {description ? (
              <Text style={styles.description}>{description}</Text>
            ) : null}
          </View>
        ) : null}

        {children}
      </View>

      {footer ? (
        <View style={[styles.footer, { maxWidth: 420 }]}>{footer}</View>
      ) : null}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {!isSplitDesktop ? (
          <View style={styles.topGlow} />
        ) : null}

        {isSplitDesktop ? (
          <View style={styles.splitRoot}>
            <View style={styles.splitLeft}>{formColumn}</View>

            <View style={styles.splitRight}>
              <View style={styles.heroCard}>
                <View style={styles.heroGlowTop} />
                <View style={styles.heroGlowBottom} />

                <View>
                  <View style={styles.brandBadge}>
                    <View style={styles.brandBadgeDot} />
                    <Text style={styles.brandBadgeText}>UniVibe</Text>
                  </View>
                  <Text style={styles.heroTitle}>{t("Login_PageTitle")}</Text>
                </View>

                <View style={styles.pointsList}>
                  {points.map((pt) => (
                    <View key={pt.title} style={styles.pointCard}>
                      <View
                        style={[styles.pointIcon, { backgroundColor: pt.bg }]}
                      >
                        <Ionicons name={pt.icon} size={20} color={pt.color} />
                      </View>
                      <View style={styles.pointBody}>
                        <Text style={styles.pointTitle}>{pt.title}</Text>
                        <Text style={styles.pointText}>{pt.text}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        ) : (
          formColumn
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  topGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: Colors.brand[50],
    opacity: 0.65,
    pointerEvents: "none",
  },
  splitRoot: {
    flex: 1,
    flexDirection: "row",
  },
  splitLeft: {
    flex: 1,
    minWidth: 0,
  },
  splitRight: {
    width: "48%",
    maxWidth: 620,
    padding: 12,
  },
  heroCard: {
    flex: 1,
    borderRadius: 32,
    backgroundColor: Colors.brand[950],
    padding: 36,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  heroGlowTop: {
    position: "absolute",
    top: -60,
    right: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: Colors.brand[600],
    opacity: 0.3,
    pointerEvents: "none",
  },
  heroGlowBottom: {
    position: "absolute",
    bottom: -80,
    left: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: Colors.coral[500],
    opacity: 0.14,
    pointerEvents: "none",
  },
  brandBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    borderRadius: Radii.full,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  brandBadgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.vibe,
  },
  brandBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.white,
  },
  heroTitle: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 42,
    lineHeight: 46,
    fontWeight: "800",
    color: Colors.white,
    marginTop: 22,
    maxWidth: 400,
    letterSpacing: -0.8,
  },
  pointsList: {
    gap: 12,
    maxWidth: 440,
  },
  pointCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: Radii.lg,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    padding: 14,
  },
  pointIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pointBody: {
    flex: 1,
    minWidth: 0,
  },
  pointTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.white,
  },
  pointText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 18,
    color: "rgba(255, 255, 255, 0.72)",
    marginTop: 2,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  scrollContentTablet: {
    paddingHorizontal: 36,
    paddingTop: 24,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  main: {
    width: "100%",
    alignSelf: "center",
    flex: 1,
    justifyContent: "center",
    paddingVertical: 12,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 2,
    marginBottom: 20,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  backLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[500],
  },
  titleBlock: {
    marginBottom: 28,
  },
  title: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 30,
    lineHeight: 35,
    fontWeight: "800",
    color: Colors.ink[900],
    letterSpacing: -0.6,
  },
  titleTablet: {
    fontSize: 36,
    lineHeight: 41,
  },
  description: {
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink[500],
    marginTop: 10,
  },
  footer: {
    width: "100%",
    alignSelf: "center",
    alignItems: "center",
    marginTop: 28,
  },
});
