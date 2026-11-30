import { Ionicons } from "@expo/vector-icons";
import React, { type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii } from "../../constants/theme";

export type AlertTone = "error" | "success" | "warning" | "info";

const TONE_MAP: Record<
  AlertTone,
  {
    bg: string;
    border: string;
    text: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  error: {
    bg: Colors.coral[50],
    border: Colors.coral[200],
    text: Colors.coral[700],
    icon: "alert-circle-outline",
  },
  success: {
    bg: Colors.emerald[50],
    border: Colors.emerald[200],
    text: Colors.emerald[800],
    icon: "checkmark-circle-outline",
  },
  warning: {
    bg: Colors.amber[50],
    border: "#fde68a",
    text: Colors.amber[900],
    icon: "warning-outline",
  },
  info: {
    bg: Colors.brand[50],
    border: Colors.brand[100],
    text: Colors.brand[800],
    icon: "information-circle-outline",
  },
};

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export default function Alert({
  tone = "error",
  title,
  style,
  children,
}: AlertProps) {
  const palette = TONE_MAP[tone];
  const isPlainText =
    typeof children === "string" || typeof children === "number";

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <Ionicons
        name={palette.icon}
        size={18}
        color={palette.text}
        style={styles.icon}
      />
      <View style={styles.body}>
        {title ? (
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
        ) : null}
        {isPlainText ? (
          <Text style={[styles.text, { color: palette.text }]}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  icon: {
    marginTop: 1,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  text: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
  },
});
