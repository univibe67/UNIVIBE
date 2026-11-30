import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { Colors } from "../constants/theme";
import { getErrorMessage } from "../services/errorMessage";
import { feedbackService } from "../services/feedbackService";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import { Field, Input, Textarea } from "./ui/Field";
import IconTile from "./ui/IconTile";
import Modal from "./ui/Modal";

interface FeedbackModalProps {
  open: boolean;
  guest?: boolean;
  onClose: () => void;
}

const EMPTY_FORM = { email: "", subject: "", message: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function FeedbackModal({
  open,
  guest = false,
  onClose,
}: FeedbackModalProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setForm(EMPTY_FORM);
    setError("");
    onClose();
  };

  const validate = (email: string, subject: string, message: string): string => {
    if (guest && !EMAIL_PATTERN.test(email)) return t("Feedback_EmailInvalid");
    if (subject.length < 3) return t("Feedback_SubjectMinLength");
    if (subject.length > 100) return t("UI_FeedbackSubjectMax");
    if (message.length < 10) return t("Feedback_MessageMinLength");
    if (message.length > 1000) return t("UI_FeedbackMessageMax");
    return "";
  };

  const submit = async () => {
    const email = form.email.trim();
    const subject = form.subject.trim();
    const message = form.message.trim();

    const validationError = validate(email, subject, message);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = (await feedbackService.submitFeedback(
        guest ? { email, subject, message } : { subject, message },
        guest,
      )) as unknown;

      const serverMessage =
        typeof response === "string"
          ? response
          : (response as { message?: string } | null)?.message;

      Toast.show({
        type: "success",
        text1: serverMessage || t("Feedback_Success"),
      });
      close();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      dismissible={!submitting}
      title={t("Feedback_ModalTitle")}
      description={t("Feedback_ModalDescription")}
      icon={
        <IconTile>
          <Ionicons
            name="chatbox-ellipses-outline"
            size={20}
            color={Colors.brand[600]}
          />
        </IconTile>
      }
      footer={
        <View style={styles.footerRow}>
          <Button
            variant="secondary"
            onPress={close}
            disabled={submitting}
            style={styles.footerBtn}
          >
            {t("Auth_Cancel")}
          </Button>
          <Button
            onPress={submit}
            loading={submitting}
            style={styles.footerBtn}
          >
            {submitting ? t("Feedback_Sending") : t("Feedback_Send")}
          </Button>
        </View>
      }
    >
      <View style={styles.form}>
        {!guest ? (
          <Alert tone="info">{t("Feedback_DailyLimitNotice")}</Alert>
        ) : null}

        {guest ? (
          <Field label={t("Feedback_Email")} required>
            <Input
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={form.email}
              onChangeText={(text) =>
                setForm((current) => ({ ...current, email: text }))
              }
              placeholder={t("Feedback_EmailPlaceholder")}
            />
          </Field>
        ) : null}

        <Field
          label={t("Feedback_Subject")}
          required
          counter={{ value: form.subject.length, max: 100 }}
        >
          <Input
            maxLength={100}
            value={form.subject}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, subject: text }))
            }
            placeholder={t("Feedback_SubjectPlaceholder")}
          />
        </Field>

        <Field
          label={t("Feedback_Message")}
          required
          counter={{ value: form.message.length, max: 1000 }}
        >
          <Textarea
            numberOfLines={4}
            maxLength={1000}
            value={form.message}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, message: text }))
            }
            placeholder={t("Feedback_MessagePlaceholder")}
          />
        </Field>

        {error ? <Alert>{error}</Alert> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
