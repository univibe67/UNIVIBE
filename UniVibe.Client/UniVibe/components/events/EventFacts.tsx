import { Ionicons } from "@expo/vector-icons";
import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Colors, Fonts, Radii } from "../../constants/theme";
import type { EventItem } from "../../types/event";
import { formatCategoryName } from "../../utils/categoryLabel";
import { formatDateTime } from "../../utils/format";
import { gradeLabelKey } from "../../utils/grades";

function Fact({
  iconName,
  label,
  value,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  value: ReactNode;
}) {
  return (
    <View style={styles.factRow}>
      <View style={styles.iconBox}>
        <Ionicons name={iconName} size={18} color={Colors.brand[600]} />
      </View>
      <View style={styles.factText}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

export default function EventFacts({ event }: { event: EventItem }) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 600;
  const minGrade = gradeLabelKey(event.minGrade);
  const maxGrade = gradeLabelKey(event.maxGrade);
  const gradeRange = [minGrade && t(minGrade), maxGrade && t(maxGrade)]
    .filter(Boolean)
    .join(" – ");
  const audience = [
    event.targetFaculty,
    event.targetDepartment,
    gradeRange,
  ].filter(Boolean);

  return (
    <View style={[styles.grid, isTwoCol && styles.gridTwoCol]}>
      <Fact
        iconName="calendar-outline"
        label={t("UI_DateTime")}
        value={formatDateTime(event.eventDate, i18n.language)}
      />
      <Fact
        iconName="location-outline"
        label={t("Student_FieldLocation")}
        value={event.location || t("Student_NotSpecified")}
      />
      <Fact
        iconName="person-outline"
        label={t("Student_OrganizerLabel")}
        value={event.creatorName || event.organizerName || t("Student_Unknown")}
      />
      <Fact
        iconName="pricetag-outline"
        label={t("Student_CategoryLabel")}
        value={formatCategoryName(event.categoryName, t)}
      />
      {event.participantCount !== undefined ? (
        <Fact
          iconName="people-outline"
          label={t("Admin_Participants")}
          value={String(event.participantCount)}
        />
      ) : null}
      {audience.length > 0 ? (
        <Fact
          iconName="school-outline"
          label={t("Admin_TargetAudience")}
          value={audience.join(" · ")}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 14,
  },
  gridTwoCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  factRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    minWidth: 220,
    flexGrow: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.brand[50],
    alignItems: "center",
    justifyContent: "center",
  },
  factText: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
  },
  value: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.ink[900],
    marginTop: 2,
  },
});
