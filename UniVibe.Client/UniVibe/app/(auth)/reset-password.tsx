import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import AuthShell from "../../components/auth/AuthShell";
import PasswordRules from "../../components/auth/PasswordRules";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import PasswordInput from "../../components/ui/PasswordInput";
import { Colors, Fonts } from "../../constants/theme";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";
import {
  REGISTER_PASSWORD_RULES,
  meetsPasswordRules,
} from "../../utils/password";

export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string; token?: string }>();
  const email = typeof params.email === "string" ? params.email : "";
  const token = typeof params.token === "string" ? params.token : "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async () => {
    setError("");

    if (!email || !token) {
      setError(t("Reset_InvalidLinkError"));
      return;
    }
    if (!meetsPasswordRules(newPassword, REGISTER_PASSWORD_RULES)) {
      setError(t("UI_PasswordRulesUnmet"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("Reset_PasswordMismatch"));
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword({ email, token, newPassword });
      setIsSuccess(true);
    } catch (err) {
      setError(getErrorMessage(err) || t("Reset_DefaultError"));
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <AuthShell>
        <View style={styles.successBox}>
          <View style={styles.successIcon}>
            <Ionicons
              name="checkmark-circle-outline"
              size={30}
              color={Colors.emerald[700]}
            />
          </View>
          <Text style={styles.successTitle}>{t("Reset_SuccessTitle")}</Text>
          <Text style={styles.successDesc}>{t("Reset_SuccessDesc")}</Text>
          <Button
            size="lg"
            fullWidth
            style={styles.successBtn}
            onPress={() => router.replace("/(auth)/login")}
          >
            {t("Reset_LoginButton")}
          </Button>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("Reset_Title")}
      description={t("Reset_Description")}
      backTo={{
        label: t("Reset_BackToLogin"),
        onPress: () => router.replace("/(auth)/login"),
      }}
    >
      <View style={styles.form}>
        {error ? <Alert>{error}</Alert> : null}

        <View>
          <Field label={t("Reset_NewPasswordLabel")}>
            <PasswordInput
              autoComplete="new-password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="••••••••"
            />
          </Field>
          <PasswordRules
            password={newPassword}
            rules={REGISTER_PASSWORD_RULES}
          />
        </View>

        <Field label={t("Reset_ConfirmPasswordLabel")}>
          <PasswordInput
            autoComplete="new-password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="••••••••"
          />
        </Field>

        <Button
          size="lg"
          fullWidth
          loading={isLoading}
          onPress={handleSubmit}
        >
          {isLoading ? t("Reset_Loading") : t("Reset_SubmitButton")}
        </Button>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  successBox: {
    alignItems: "center",
    paddingVertical: 12,
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.emerald[100],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  successTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 22,
    fontWeight: "700",
    color: Colors.ink[900],
    textAlign: "center",
  },
  successDesc: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[500],
    textAlign: "center",
    marginTop: 8,
  },
  successBtn: {
    marginTop: 24,
  },
});
