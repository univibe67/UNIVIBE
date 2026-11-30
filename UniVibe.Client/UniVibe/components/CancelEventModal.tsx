import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { Colors } from "../constants/theme";
import { getErrorMessage } from "../services/errorMessage";
import { eventService } from "../services/eventService";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import { Field, Textarea } from "./ui/Field";
import IconTile from "./ui/IconTile";
import Modal from "./ui/Modal";

interface CancelEventModalProps {
  eventId: string | null;
  onClose: () => void;
  onCancelled: () => void;
}

export default function CancelEventModal({
  eventId,
  onClose,
  onCancelled,
}: CancelEventModalProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setReason("");
    setError("");
    onClose();
  };

  const submit = async () => {
    if (!eventId) return;
    if (!reason.trim()) {
      setError(t("UI_CancelReasonRequired"));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await eventService.cancelEvent(eventId, reason);
      Toast.show({
        type: "success",
        text1: t("Student_CancelSuccess"),
      });
      setReason("");
      onCancelled();
    } catch (err) {
      setError(getErrorMessage(err) || t("Student_CancelError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(eventId)}
      onClose={close}
      dismissible={!submitting}
      title={t("Student_CancelModalTitle")}
      description={t("Student_CancelModalDescription")}
      icon={
        <IconTile tone="danger">
          <Ionicons
            name="calendar-clear-outline"
            size={20}
            color={Colors.coral[600]}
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
            {t("Student_CancelBtn")}
          </Button>
          <Button
            variant="danger"
            onPress={submit}
            loading={submitting}
            style={styles.footerBtn}
          >
            {submitting
              ? t("Student_Cancelling")
              : t("Student_ConfirmCancel")}
          </Button>
        </View>
      }
    >
      <View style={styles.form}>
        <Field label={t("Student_CancellationReason")} required>
          <Textarea
            numberOfLines={4}
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              if (error) setError("");
            }}
            placeholder={t("Student_CancelReasonPlaceholder")}
          />
        </Field>
        {error ? <Alert>{error}</Alert> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
