import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
} from "@expo-google-fonts/onest";
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments, type Href } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Toast, { ToastConfig } from "react-native-toast-message";
import { Colors, Fonts, Shadows } from "../constants/theme";
import { initI18n } from "../services/i18n";
import { useAuthStore } from "../store/useAuthStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

const toastConfig: ToastConfig = {
  success: ({ text1, text2 }: any) => (
    <BlurView intensity={80} tint="light" style={styles.toastContainer}>
      <View style={[styles.iconContainer, { backgroundColor: Colors.emerald[50] }]}>
        <Ionicons name="checkmark-done-circle" size={26} color={Colors.vibe} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.titleText}>{text1}</Text>
        {text2 ? <Text style={styles.subText}>{text2}</Text> : null}
      </View>
    </BlurView>
  ),

  error: ({ text1, text2 }: any) => (
    <BlurView intensity={80} tint="light" style={styles.toastContainer}>
      <View style={[styles.iconContainer, { backgroundColor: Colors.coral[50] }]}>
        <Ionicons name="alert-circle" size={26} color={Colors.coral[500]} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.titleText}>{text1}</Text>
        {text2 ? <Text style={styles.subText}>{text2}</Text> : null}
      </View>
    </BlurView>
  ),
};

export default function RootLayout() {
  const { checkAuth, isAuthenticated, isLoading, role } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();
  const [i18nReady, setI18nReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    initI18n()
      .catch(() => {})
      .finally(() => setI18nReady(true));
    checkAuth();
  }, []);

  const appReady = (fontsLoaded || Boolean(fontError)) && i18nReady && !isLoading;

  useEffect(() => {
    if (!appReady) return;

    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = segments[0] === "(auth)";
    const inAdminGroup = segments[0] === "(admin)";
    const currentAuthScreen = inAuthGroup ? segments[1] : undefined;
    const isDeepLinkAuthScreen =
      currentAuthScreen === "register-complete" ||
      currentAuthScreen === "reset-password";

    if (isAuthenticated && inAuthGroup) {
      router.replace((role === "Admin" ? "/(admin)" : "/(tabs)") as Href);
    } else if (!isAuthenticated && !inAuthGroup && !isDeepLinkAuthScreen) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAdminGroup && role !== "Admin") {
      router.replace("/(tabs)");
    }
  }, [appReady, isAuthenticated, role, segments]);

  if (!appReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: Colors.ink[50],
        }}
      >
        <ActivityIndicator size="large" color={Colors.brand[600]} />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="create-event" />
        <Stack.Screen name="event/[id]" />
      </Stack>

      <Toast config={toastConfig} />
    </>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "90%",
    padding: 16,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    borderWidth: 1,
    borderColor: Colors.ink[200],
    marginTop: 10,
    ...Shadows.pop,
    overflow: "hidden",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  titleText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.ink[900],
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  subText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.ink[600],
    lineHeight: 18,
    fontWeight: "500",
  },
});
