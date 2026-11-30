import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import FeedbackModal from "../../components/FeedbackModal";
import AuthShell from "../../components/auth/AuthShell";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import PasswordInput from "../../components/ui/PasswordInput";
import { Colors, Fonts } from "../../constants/theme";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";
import { tokenService } from "../../services/tokenService";
import { useAuthStore } from "../../store/useAuthStore";
import { normalizeRole } from "../../utils/userRole";

const REMEMBERED_EMAIL_KEY = "univibe_remembered_email";

async function getRememberedEmail(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REMEMBERED_EMAIL_KEY);
  } catch {
    return null;
  }
}

async function setRememberedEmail(email: string | null): Promise<void> {
  try {
    if (email) await SecureStore.setItemAsync(REMEMBERED_EMAIL_KEY, email);
    else await SecureStore.deleteItemAsync(REMEMBERED_EMAIL_KEY);
  } catch {
    // Ignore storage failures
  }
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const login = useAuthStore((state) => state.login);
  const loadProfile = useAuthStore((state) => state.loadProfile);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    getRememberedEmail().then((saved) => {
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    });
  }, []);

  const handleLogin = async () => {
    setError("");
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError(t("Login_Error_FieldsRequired"));
      return;
    }

    setIsLoading(true);
    await setRememberedEmail(rememberMe ? cleanEmail : null);

    try {
      const response = await authService.login({
        email: cleanEmail,
        password,
      });

      const token = response?.token || response?.accessToken;
      const refreshToken = response?.refreshToken;
      if (!token) throw new Error(t("Login_Error_NoToken"));

      const roleFromBackend = response?.role;
      const userRole =
        (await tokenService.getRole(token)) ||
        (roleFromBackend !== undefined ? normalizeRole(roleFromBackend) : null);

      if (!userRole) throw new Error(t("Login_Error_NoRole"));

      await login(
        token,
        refreshToken,
        response?.firstName ?? null,
        response?.lastName ?? null,
        userRole,
      );
      void loadProfile();
      router.replace((userRole === "Admin" ? "/(admin)" : "/(tabs)") as Href);
    } catch (err) {
      setError(getErrorMessage(err) || t("Login_Error_Default"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t("Login_Eyebrow")}
      description={t("UI_LoginDescription")}
      footer={
        <Pressable
          onPress={() => setFeedbackOpen(true)}
          style={({ pressed }) => [
            styles.feedbackTrigger,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="chatbox-ellipses-outline"
            size={15}
            color={Colors.ink[500]}
          />
          <Text style={styles.feedbackText}>{t("Student_FeedbackButton")}</Text>
        </Pressable>
      }
    >
      <View style={styles.form}>
        {error ? <Alert>{error}</Alert> : null}

        <Field label={t("Login_Email")}>
          <Input
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            placeholder="ad.soyad@universite.edu.tr"
          />
        </Field>

        <Field label={t("Login_Password")}>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
          />
        </Field>

        <View style={styles.optionsRow}>
          <Pressable
            onPress={() => setRememberMe((prev) => !prev)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: rememberMe }}
            style={styles.rememberRow}
          >
            <View
              style={[
                styles.checkbox,
                rememberMe && styles.checkboxChecked,
              ]}
            >
              {rememberMe ? (
                <Ionicons name="checkmark" size={12} color={Colors.white} />
              ) : null}
            </View>
            <Text style={styles.rememberLabel}>{t("UI_RememberMe")}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(auth)/forgot-password")}
            hitSlop={6}
          >
            <Text style={styles.forgotLink}>{t("Login_ForgotPassword")}</Text>
          </Pressable>
        </View>

        <Button
          size="lg"
          fullWidth
          loading={isLoading}
          onPress={handleLogin}
        >
          {isLoading ? t("Login_Loading") : t("Login_Button")}
        </Button>
      </View>

      <View style={styles.registerRow}>
        <Text style={styles.registerPrompt}>{t("Login_NoAccount")} </Text>
        <Pressable onPress={() => router.push("/(auth)/register")} hitSlop={6}>
          <Text style={styles.registerLink}>{t("Login_RegisterLink")}</Text>
        </Pressable>
      </View>

      <Text style={styles.legal}>{t("Auth_Legal")}</Text>

      <FeedbackModal
        guest
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 36,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.ink[300],
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: Colors.brand[600],
    borderColor: Colors.brand[600],
  },
  rememberLabel: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[600],
  },
  forgotLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.brand[700],
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 24,
  },
  registerPrompt: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
  },
  registerLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.brand[700],
  },
  legal: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.ink[500],
    textAlign: "center",
    marginTop: 20,
  },
  feedbackTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  feedbackText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.ink[500],
  },
  pressed: {
    opacity: 0.7,
  },
});
