import { router } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import AuthShell from "../../components/auth/AuthShell";
import EmailSentNotice from "../../components/auth/EmailSentNotice";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import { Colors, Fonts } from "../../constants/theme";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";

export default function RegisterInitiateScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async () => {
    setError("");
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError(t("Register_EmailRequired"));
      return;
    }

    setIsLoading(true);
    try {
      const response = (await authService.registerInit({
        email: cleanEmail,
      })) as any;
      setSuccess(
        response?.message ||
          response?.data?.message ||
          (typeof response === "string" && response.trim() ? response : "") ||
          t("Register_SuccessMessage"),
      );
    } catch (err) {
      setError(getErrorMessage(err) || t("Register_ErrorMessage"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t("Register_PageTitle")}
      description={t("Register_PageDescription")}
      backTo={{
        label: t("Register_BackToLogin"),
        onPress: () => router.replace("/(auth)/login"),
      }}
    >
      {success ? (
        <EmailSentNotice title={success} text={t("Register_CheckEmail")} />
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
            {isLoading ? t("Register_Sending") : t("Register_PageSubmit")}
          </Button>
        </View>
      )}

      <Text style={styles.legal}>{t("Auth_Legal")}</Text>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  legal: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.ink[500],
    textAlign: "center",
    marginTop: 20,
  },
});
