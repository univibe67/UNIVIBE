import React, { useId } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Colors, Fonts } from "../../constants/theme";

interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 32 }: LogoMarkProps) {
  const id = useId().replace(/:/g, "");
  const gradId = `univibe-grad-${id}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={Colors.brand[700]} />
          <Stop offset="1" stopColor="#3d8bff" />
        </LinearGradient>
      </Defs>
      <Rect width="32" height="32" rx="9.5" fill={`url(#${gradId})`} />
      <Path
        d="M10 9.5v7.8a6 6 0 0 0 12 0v-3.6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <Circle cx="22" cy="8.6" r="2.5" fill={Colors.coral[500]} />
    </Svg>
  );
}

interface LogoProps {
  tone?: "dark" | "light";
  size?: number;
  textSize?: number;
  style?: StyleProp<ViewStyle>;
}

export default function Logo({
  tone = "dark",
  size = 32,
  textSize = 20,
  style,
}: LogoProps) {
  const light = tone === "light";

  return (
    <View style={[styles.container, style]} accessible accessibilityLabel="UniVibe">
      <LogoMark size={size} />
      <Text
        style={[
          styles.wordmark,
          {
            fontSize: textSize,
            color: light ? Colors.white : Colors.ink[900],
          },
        ]}
      >
        Uni
        <Text style={{ color: light ? Colors.coral[400] : Colors.coral[500] }}>
          Vibe
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmark: {
    fontFamily: Fonts.displayExtraBold,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
});
