import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import AuthShell from "../../components/auth/AuthShell";
import EmailSentNotice from "../../components/auth/EmailSentNotice";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";

const REMEMBERED_EMAIL_KEY = "univibe_remembered_email";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadSaved = async () => {
      try {
        const saved = await SecureStore.getItemAsync(REMEMBERED_EMAIL_KEY);
        if (saved) setEmail(saved);
      } catch {
        // Ignore
      }
    };
    void loadSaved();
  }, []);

  const handleSubmit = async () => {
    setError("");
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError(t("Forgot_EmailRequired"));
      return;
    }

    setIsLoading(true);
    try {
      const response = (await authService.forgotPassword({
        email: cleanEmail,
      })) as any;
      setSuccess(
        response?.message ||
          response?.data?.message ||
          (typeof response === "string" && response.trim() ? response : "") ||
          t("Forgot_SuccessMessage"),
      );
    } catch (err) {
      setError(getErrorMessage(err) || t("Forgot_ErrorMessage"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t("Forgot_PageTitle")}
      description={t("Forgot_PageDescription")}
      backTo={{
        label: t("Forgot_BackToLogin"),
        onPress: () => router.replace("/(auth)/login"),
      }}
    >
      {success ? (
        <EmailSentNotice title={success} text={t("Forgot_CheckEmail")} />
      ) : (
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
          <Button
            size="lg"
            fullWidth
            loading={isLoading}
            onPress={handleSubmit}
          >
            {isLoading ? t("Forgot_Sending") : t("Forgot_PageSubmit")}
          </Button>
        </View>
      )}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
});
