import React, { type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii } from "../../constants/theme";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconTile}>{icon}</View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.ink[300],
    backgroundColor: "rgba(255, 255, 255, 0.65)",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: Radii.lg,
    backgroundColor: Colors.brand[50],
    borderWidth: 1,
    borderColor: Colors.brand[100],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "700",
    color: Colors.ink[900],
    textAlign: "center",
  },
  description: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[600],
    textAlign: "center",
    marginTop: 6,
    maxWidth: 320,
  },
  action: {
    marginTop: 20,
  },
});
