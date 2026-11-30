import React, { useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts } from "../../constants/theme";

const PALETTE = [
  { bg: Colors.brand[100], text: Colors.brand[800] },
  { bg: Colors.coral[100], text: Colors.coral[700] },
  { bg: Colors.emerald[100], text: Colors.emerald[800] },
  { bg: Colors.amber[100], text: Colors.amber[900] },
  { bg: Colors.violet[100], text: Colors.violet[800] },
  { bg: Colors.sky[100], text: Colors.sky[800] },
] as const;

function tintFor(name: string) {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initialsOf(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase("tr-TR");
}

interface AvatarProps {
  name?: string;
  src?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

export default function Avatar({
  name,
  src,
  size = 40,
  style,
  imageStyle,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const tint = tintFor(name ?? "");

  if (src && failedSrc !== src) {
    return (
      <Image
        source={{ uri: src }}
        accessibilityLabel={name ?? ""}
        onError={() => setFailedSrc(src)}
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
          imageStyle,
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tint.bg,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.initials,
          {
            color: tint.text,
            fontSize: Math.max(11, Math.round(size * 0.36)),
          },
        ]}
      >
        {initialsOf(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initials: {
    fontFamily: Fonts.sansSemiBold,
    fontWeight: "600",
  },
});
