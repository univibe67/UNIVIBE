import { Platform } from "react-native";

export const Colors = {
  brand: {
    50: "#eef5ff",
    100: "#d9e8ff",
    200: "#bcd6ff",
    300: "#8ebcff",
    400: "#5a98fa",
    500: "#3378f0",
    600: "#1f62d6",
    700: "#1559ac",
    800: "#164a8c",
    900: "#173f73",
    950: "#10284a",
  },
  coral: {
    50: "#fff1f3",
    100: "#ffe0e5",
    200: "#ffc6cf",
    400: "#f86b81",
    500: "#ef3653",
    600: "#d61f3e",
    700: "#b31733",
  },
  vibe: "#10b981",
  emerald: {
    50: "#ecfdf5",
    100: "#d1fae5",
    200: "#a7f3d0",
    700: "#047857",
    800: "#065f46",
  },
  amber: {
    50: "#fffbeb",
    100: "#fef3c7",
    800: "#92400e",
    900: "#78350f",
  },
  violet: {
    100: "#ede9fe",
    800: "#5b21b6",
  },
  sky: {
    100: "#e0f2fe",
    800: "#075985",
  },
  ink: {
    50: "#f5f7fb",
    100: "#eceff5",
    200: "#dde2eb",
    300: "#c3cad7",
    400: "#8f99ab",
    500: "#667085",
    600: "#4a5468",
    700: "#344054",
    800: "#1d2939",
    900: "#0d1b33",
  },
  white: "#ffffff",
  black: "#000000",
  transparent: "transparent",

  light: {
    text: "#0d1b33",
    background: "#f5f7fb",
    tint: "#1f62d6",
    icon: "#667085",
    tabIconDefault: "#8f99ab",
    tabIconSelected: "#1f62d6",
  },
  dark: {
    text: "#ffffff",
    background: "#10284a",
    tint: "#ffffff",
    icon: "#8f99ab",
    tabIconDefault: "#8f99ab",
    tabIconSelected: "#ffffff",
  },
} as const;

export const BrandGradient = ["#1559ac", "#1f62d6", "#3d8bff"] as const;

export const Fonts = {
  sans: "Onest_400Regular",
  sansMedium: "Onest_500Medium",
  sansSemiBold: "Onest_600SemiBold",
  sansBold: "Onest_700Bold",
  displaySemiBold: "PlusJakartaSans_600SemiBold",
  displayBold: "PlusJakartaSans_700Bold",
  displayExtraBold: "PlusJakartaSans_800ExtraBold",
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export interface ShadowStyle {
  boxShadow?: string;
  elevation?: number;
}

export const Shadows: Record<
  "card" | "raised" | "glow" | "dangerGlow" | "pop",
  ShadowStyle
> = {
  card: Platform.select({
    android: { elevation: 2 },
    default: { boxShadow: "0px 2px 8px rgba(13, 27, 51, 0.06)" },
  }) as ShadowStyle,
  raised: Platform.select({
    android: { elevation: 6 },
    default: { boxShadow: "0px 12px 20px rgba(21, 89, 172, 0.18)" },
  }) as ShadowStyle,
  glow: Platform.select({
    android: { elevation: 6 },
    default: { boxShadow: "0px 8px 16px rgba(31, 98, 214, 0.35)" },
  }) as ShadowStyle,
  dangerGlow: Platform.select({
    android: { elevation: 6 },
    default: { boxShadow: "0px 8px 16px rgba(239, 54, 83, 0.35)" },
  }) as ShadowStyle,
  pop: Platform.select({
    android: { elevation: 12 },
    default: { boxShadow: "0px 16px 32px rgba(13, 27, 51, 0.24)" },
  }) as ShadowStyle,
};

export const Layout = {
  maxContentWidth: 640,
  tabletBreakpoint: 768,
} as const;
