import React, { type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "dangerSoft"
  | "successSoft";

export type ButtonSize = "sm" | "md" | "lg" | "icon" | "iconSm";

interface ButtonProps extends Omit<PressableProps, "style" | "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: ReactNode;
}

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  style,
  textStyle,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const spinnerColor =
    variant === "primary" || variant === "danger"
      ? Colors.white
      : variant === "dangerSoft"
        ? Colors.coral[700]
        : variant === "successSoft"
          ? Colors.emerald[700]
          : Colors.ink[700];

  const isPlainTextChild =
    typeof children === "string" || typeof children === "number";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variantContainerStyles[variant],
        sizeContainerStyles[size],
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && variantPressedStyles[variant],
        pressed && !isDisabled && styles.pressedScale,
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading && (
        <ActivityIndicator
          size="small"
          color={spinnerColor}
          style={children ? styles.spinnerMargin : undefined}
        />
      )}
      {isPlainTextChild ? (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={[
            styles.textBase,
            variantTextStyles[variant],
            sizeTextStyles[size],
            textStyle,
          ]}
        >
          {children}
        </Text>
      ) : (
        <View style={styles.contentRow}>{children}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radii.md,
  },
  fullWidth: {
    width: "100%",
  },
  disabled: {
    opacity: 0.5,
  },
  pressedScale: {
    transform: [{ scale: 0.985 }],
  },
  spinnerMargin: {
    marginRight: 2,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  textBase: {
    fontFamily: Fonts.sansSemiBold,
    fontWeight: "600",
    textAlign: "center",
  },
});

const variantContainerStyles: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: Colors.brand[600],
    ...Shadows.glow,
  },
  secondary: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    ...Shadows.card,
  },
  ghost: {
    backgroundColor: Colors.transparent,
  },
  danger: {
    backgroundColor: Colors.coral[500],
    ...Shadows.dangerGlow,
  },
  dangerSoft: {
    backgroundColor: Colors.coral[50],
  },
  successSoft: {
    backgroundColor: Colors.emerald[50],
  },
};

const variantPressedStyles: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: Colors.brand[700] },
  secondary: { backgroundColor: Colors.ink[50], borderColor: Colors.brand[300] },
  ghost: { backgroundColor: Colors.ink[100] },
  danger: { backgroundColor: Colors.coral[600] },
  dangerSoft: { backgroundColor: Colors.coral[100] },
  successSoft: { backgroundColor: Colors.emerald[100] },
};

const variantTextStyles: Record<ButtonVariant, TextStyle> = {
  primary: { color: Colors.white },
  secondary: { color: Colors.ink[800] },
  ghost: { color: Colors.ink[600] },
  danger: { color: Colors.white },
  dangerSoft: { color: Colors.coral[700] },
  successSoft: { color: Colors.emerald[700] },
};

const sizeContainerStyles: Record<ButtonSize, ViewStyle> = {
  sm: { height: 36, paddingHorizontal: 12 },
  md: { height: 44, paddingHorizontal: 16 },
  lg: { height: 48, paddingHorizontal: 20 },
  icon: { width: 44, height: 44, paddingHorizontal: 0 },
  iconSm: { width: 36, height: 36, paddingHorizontal: 0 },
};

const sizeTextStyles: Record<ButtonSize, TextStyle> = {
  sm: { fontSize: 13 },
  md: { fontSize: 14 },
  lg: { fontSize: 15 },
  icon: { fontSize: 14 },
  iconSm: { fontSize: 13 },
};
