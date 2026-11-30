import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Radii } from "../../constants/theme";
import { categoryVisual } from "../../utils/categoryVisual";

interface EventCoverProps {
  title: string;
  imageUrl?: string | null;
  categoryName?: string;
  iconSize?: number;
}

function hashOf(value: string): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

export default function EventCover({
  title,
  imageUrl,
  categoryName,
  iconSize = 28,
}: EventCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const gradId = useId().replace(/:/g, "");
  const { iconName, from, to, glow } = categoryVisual(categoryName);

  if (imageUrl && failedUrl !== imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        contentFit="cover"
        transition={200}
        onError={() => setFailedUrl(imageUrl)}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={title}
      />
    );
  }

  const variant = hashOf(title || "UniVibe");
  const mirror = variant % 2 === 1;
  const lift = (variant % 5) * 12;

  return (
    <View style={[StyleSheet.absoluteFill, styles.fallbackContainer]}>
      <Svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id={`cover-${gradId}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="300" fill={`url(#cover-${gradId})`} />
        <G transform={mirror ? "translate(400 0) scale(-1 1)" : undefined}>
          <Circle cx="330" cy="30" r="150" fill="#ffffff" opacity="0.13" />
          <Circle cx="40" cy="300" r="130" fill={glow} opacity="0.4" />
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Path
              key={index}
              d={`M-30 ${200 - lift + index * 20} C 110 ${130 - lift + index * 20}, 230 ${260 - lift + index * 20}, 430 ${140 - lift + index * 20}`}
              stroke="#ffffff"
              strokeOpacity={0.3 - index * 0.04}
              strokeWidth="2"
              fill="none"
            />
          ))}
        </G>
      </Svg>

      <View style={styles.iconTile}>
        <Ionicons name={iconName} size={iconSize} color="#ffffff" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fallbackContainer: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconTile: {
    padding: 14,
    borderRadius: Radii.lg,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
});
