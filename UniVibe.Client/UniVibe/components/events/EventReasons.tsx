import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { EventItem } from "../../types/event";
import Alert from "../ui/Alert";

export default function EventReasons({ event }: { event: EventItem }) {
  const { t } = useTranslation();
  if (!event.rejectionReason && !event.cancellationReason) return null;

  return (
    <View style={styles.stack}>
      {event.rejectionReason ? (
        <Alert tone="error" title={t("Student_RejectionReason")}>
          {event.rejectionReason}
        </Alert>
      ) : null}
      {event.cancellationReason ? (
        <Alert tone="warning" title={t("Student_CancellationReason")}>
          {event.cancellationReason}
        </Alert>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
});
