import React, { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Colors, Radii } from "../../constants/theme";

export type IconTileTone = "brand" | "danger" | "warning" | "success" | "neutral";

const TONE_BG: Record<IconTileTone, string> = {
  brand: Colors.brand[50],
  danger: Colors.coral[50],
  warning: Colors.amber[50],
  success: Colors.emerald[50],
  neutral: Colors.ink[100],
};

interface IconTileProps {
  tone?: IconTileTone;
  size?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export default function IconTile({
  tone = "brand",
  size = 40,
  style,
  children,
}: IconTileProps) {
  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          backgroundColor: TONE_BG[tone],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
