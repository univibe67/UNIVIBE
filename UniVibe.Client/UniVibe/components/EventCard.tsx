import { Ionicons } from "@expo/vector-icons";
import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../constants/theme";
import type { EventItem } from "../types/event";
import { formatCategoryName } from "../utils/categoryLabel";
import { EventStatus, effectiveEventStatus } from "../utils/eventStatus";
import { dateParts, formatCardDate } from "../utils/format";
import EventCover from "./events/EventCover";
import EventStatusBadge from "./events/EventStatusBadge";

interface EventCardProps {
  event: EventItem;
  compact?: boolean;
  onPress: () => void;
  onOpenComments?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export const EventCard = ({
  event,
  compact = false,
  onPress,
  onOpenComments,
  style,
  children,
}: EventCardProps) => {
  const { t, i18n } = useTranslation();
  const parts = dateParts(event.eventDate, i18n.language);
  const showStatus = effectiveEventStatus(event) !== EventStatus.Approved;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      <View style={[styles.coverWrap, compact && styles.coverWrapCompact]}>
        <EventCover
          title={event.title}
          imageUrl={event.imageUrl}
          categoryName={event.categoryName}
          iconSize={compact ? 24 : 30}
        />

        {parts ? (
          <View style={styles.dateBadge}>
            <Text style={styles.dateDay}>{parts.day}</Text>
            <Text style={styles.dateMonth}>{parts.month}</Text>
          </View>
        ) : null}

        {showStatus ? (
          <View style={styles.statusWrap}>
            <EventStatusBadge
              status={event.status}
              isDeleted={event.isDeleted}
            />
          </View>
        ) : null}

        <View style={styles.categoryPill}>
          <Text numberOfLines={1} style={styles.categoryText}>
            {formatCategoryName(event.categoryName, t)}
          </Text>
        </View>
      </View>

      <View style={[styles.body, compact && styles.bodyCompact]}>
        <Text numberOfLines={compact ? 1 : 2} style={styles.title}>
          {event.title}
        </Text>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color={Colors.brand[500]} />
          <Text numberOfLines={1} style={styles.metaText}>
            {formatCardDate(event.eventDate, i18n.language)}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={14} color={Colors.coral[500]} />
          <Text numberOfLines={1} style={styles.metaText}>
            {event.location || t("Student_NoLocation")}
          </Text>
        </View>

        {children}

        <View style={styles.footer}>
          {event.isCreator ? (
            <View style={styles.creatorPill}>
              <Text style={styles.creatorPillText}>{t("UI_YourEvent")}</Text>
            </View>
          ) : event.isJoined ? (
            <View style={styles.joinedPill}>
              <Ionicons
                name="checkmark-circle"
                size={13}
                color={Colors.emerald[700]}
              />
              <Text style={styles.joinedPillText}>{t("UI_Joined")}</Text>
            </View>
          ) : (
            <View style={styles.detailHint}>
              <Text style={styles.detailHintText}>
                {t("Student_ViewDetails")}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color={Colors.brand[600]}
              />
            </View>
          )}

          {onOpenComments ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenComments();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t("Event_CommentsButton")}: ${event.title}`}
              hitSlop={6}
              style={({ pressed }) => [
                styles.chatButton,
                pressed && styles.chatButtonPressed,
              ]}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={16}
                color={Colors.ink[500]}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

export default EventCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    overflow: "hidden",
    ...Shadows.card,
  },
  cardPressed: {
    borderColor: Colors.brand[300],
    opacity: 0.96,
    transform: [{ scale: 0.988 }],
  },
  coverWrap: {
    height: 164,
    width: "100%",
    backgroundColor: Colors.ink[100],
    overflow: "hidden",
  },
  coverWrapCompact: {
    height: 132,
  },
  dateBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    minWidth: 46,
    borderRadius: Radii.md,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: "center",
    ...Shadows.card,
  },
  dateDay: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 17,
    lineHeight: 19,
    fontWeight: "800",
    color: Colors.brand[700],
  },
  dateMonth: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: Colors.coral[500],
    textTransform: "uppercase",
    marginTop: 1,
  },
  statusWrap: {
    position: "absolute",
    top: 10,
    right: 10,
  },
  categoryPill: {
    position: "absolute",
    bottom: 10,
    left: 10,
    maxWidth: "74%",
    borderRadius: Radii.full,
    backgroundColor: "rgba(13, 27, 51, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.35)",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    fontWeight: "600",
    color: Colors.white,
  },
  body: {
    padding: 14,
    gap: 6,
  },
  bodyCompact: {
    padding: 12,
    gap: 5,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: Colors.ink[900],
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[500],
  },
  footer: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  creatorPill: {
    borderRadius: Radii.full,
    backgroundColor: Colors.brand[50],
    borderWidth: 1,
    borderColor: Colors.brand[100],
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  creatorPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    fontWeight: "700",
    color: Colors.brand[700],
  },
  joinedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.emerald[50],
    borderWidth: 1,
    borderColor: Colors.emerald[200],
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  joinedPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    fontWeight: "700",
    color: Colors.emerald[700],
  },
  detailHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detailHintText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.brand[600],
  },
  chatButton: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: Colors.ink[50],
    borderWidth: 1,
    borderColor: Colors.ink[200],
    alignItems: "center",
    justifyContent: "center",
  },
  chatButtonPressed: {
    backgroundColor: Colors.brand[50],
    borderColor: Colors.brand[200],
  },
});
