import React, { type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "solid";

interface BadgeProps {
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children: ReactNode;
}

export default function Badge({
  tone = "neutral",
  style,
  textStyle,
  children,
}: BadgeProps) {
  const isPlainText =
    typeof children === "string" || typeof children === "number";

  return (
    <View style={[styles.base, toneContainerStyles[tone], style]}>
      {isPlainText ? (
        <Text
          numberOfLines={1}
          style={[styles.text, toneTextStyles[tone], textStyle]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  text: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "600",
  },
});

const toneContainerStyles: Record<BadgeTone, ViewStyle> = {
  neutral: { backgroundColor: Colors.ink[100] },
  brand: { backgroundColor: Colors.brand[50] },
  success: { backgroundColor: Colors.emerald[50] },
  warning: { backgroundColor: Colors.amber[50] },
  danger: { backgroundColor: Colors.coral[50] },
  solid: { backgroundColor: "rgba(255, 255, 255, 0.95)", ...Shadows.card },
};

const toneTextStyles: Record<BadgeTone, TextStyle> = {
  neutral: { color: Colors.ink[700] },
  brand: { color: Colors.brand[700] },
  success: { color: Colors.emerald[700] },
  warning: { color: Colors.amber[800] },
  danger: { color: Colors.coral[700] },
  solid: { color: Colors.ink[800] },
};
