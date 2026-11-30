import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { Colors, Fonts, Radii } from "../../constants/theme";
import type { EventItem } from "../../types/event";
import {
  isEventActiveAndJoinable,
  isEventInFuture,
} from "../../utils/eventFilter";
import Button from "../ui/Button";

interface EventActionsProps {
  event: EventItem;
  joining: boolean;
  leaving: boolean;
  onJoin: () => void;
  onLeave: () => void;
}

export default function EventActions({
  event,
  joining,
  leaving,
  onJoin,
  onLeave,
}: EventActionsProps) {
  const { t } = useTranslation();

  if (event.isCreator) {
    return (
      <View style={styles.creatorBox}>
        <Text style={styles.creatorText}>{t("Student_CreatedByYou")}</Text>
      </View>
    );
  }

  if (event.isJoined) {
    return (
      <View style={styles.stack}>
        <View style={styles.joinedPill}>
          <Ionicons
            name="checkmark-circle"
            size={18}
            color={Colors.emerald[700]}
          />
          <Text style={styles.joinedText}>{t("Student_JoinedBadge")}</Text>
        </View>
        {isEventInFuture(event.eventDate) ? (
          <Button
            variant="dangerSoft"
            fullWidth
            loading={leaving}
            onPress={onLeave}
          >
            {leaving ? t("Student_Leaving") : t("Student_LeaveEventBtn")}
          </Button>
        ) : null}
      </View>
    );
  }

  if (!isEventActiveAndJoinable(event)) return null;

  return (
    <Button fullWidth size="lg" loading={joining} onPress={onJoin}>
      {t("Student_JoinEventBtn")}
    </Button>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  creatorBox: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  creatorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.brand[700],
    textAlign: "center",
  },
  joinedPill: {
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.emerald[50],
    borderWidth: 1,
    borderColor: Colors.emerald[200],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  joinedText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.emerald[700],
  },
});
