import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import CancelEventModal from "../../components/CancelEventModal";
import EventChatModal from "../../components/EventChatModal";
import EventActions from "../../components/events/EventActions";
import EventCover from "../../components/events/EventCover";
import EventFacts from "../../components/events/EventFacts";
import EventReasons from "../../components/events/EventReasons";
import EventStatusBadge from "../../components/events/EventStatusBadge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { Colors, Fonts, Layout, Radii, Shadows } from "../../constants/theme";
import { getErrorMessage } from "../../services/errorMessage";
import { eventService } from "../../services/eventService";
import type { EventItem } from "../../types/event";
import { cacheEvent, getCachedEvent } from "../../utils/eventCache";
import { EventStatus, effectiveEventStatus } from "../../utils/eventStatus";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EventDetailScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string | string[] }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;
  const isWide = width >= 860;

  const isValidEventId = Boolean(id && UUID_REGEX.test(id));
  const initialCached = isValidEventId ? getCachedEvent(id) : null;

  const [event, setEvent] = useState<EventItem | null>(() => initialCached);
  const [loading, setLoading] = useState(
    () => isValidEventId && !initialCached,
  );
  const [error, setError] = useState(() =>
    initialCached || isValidEventId ? "" : t("UI_EventNotFound"),
  );
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const fetchEvent = useCallback(async () => {
    if (!id || !isValidEventId) return;
    const cached = getCachedEvent(id);
    try {
      const data = await eventService.getEventById(id);
      if (data?.id) {
        const merged: EventItem = {
          ...cached,
          ...data,
          isJoined: data.isJoined ?? cached?.isJoined,
          isCreator: data.isCreator ?? cached?.isCreator,
        };
        cacheEvent(merged);
        setEvent(merged);
        setError("");
      } else if (!cached) {
        setError(t("UI_EventNotFound"));
      }
    } catch (err) {
      if (!cached) {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [id, isValidEventId, t]);

  useEffect(() => {
    if (!id || !isValidEventId) return;
    let active = true;
    const cached = getCachedEvent(id);
    eventService
      .getEventById(id)
      .then((data) => {
        if (!active) return;
        if (data?.id) {
          const merged: EventItem = {
            ...cached,
            ...data,
            isJoined: data.isJoined ?? cached?.isJoined,
            isCreator: data.isCreator ?? cached?.isCreator,
          };
          cacheEvent(merged);
          setEvent(merged);
          setError("");
        } else if (!cached) {
          setError(t("UI_EventNotFound"));
        }
      })
      .catch((err) => {
        if (active && !cached) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isValidEventId, t]);

  const handleJoin = async () => {
    if (!id) return;
    setJoining(true);
    try {
      await eventService.joinEvent(id);
      Toast.show({ type: "success", text1: t("Student_JoinSuccess") });
      await fetchEvent();
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setEvent((prev) => (prev ? { ...prev, isJoined: true } : prev));
        Toast.show({
          type: "success",
          text1: t("Student_AlreadyJoinedNotice"),
        });
      } else {
        Toast.show({
          type: "error",
          text1: getErrorMessage(err) || t("Student_JoinError"),
        });
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    if (!id) return;
    setLeaving(true);
    try {
      await eventService.leaveEvent(id);
      setEvent((prev) => (prev ? { ...prev, isJoined: false } : prev));
      Toast.show({ type: "success", text1: t("Student_LeaveSuccess") });
      await fetchEvent();
    } catch (err) {
      Toast.show({
        type: "error",
        text1: getErrorMessage(err) || t("Student_LeaveError"),
      });
    } finally {
      setLeaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centerState}>
        <ActivityIndicator size="large" color={Colors.brand[600]} />
        <Text style={styles.loadingText}>{t("Admin_LoadingDetails")}</Text>
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={styles.centerState}>
        <EmptyState
          icon={
            <Ionicons
              name="calendar-clear-outline"
              size={22}
              color={Colors.brand[600]}
            />
          }
          title={t("UI_EventNotFound")}
          description={error}
          action={
            <Button variant="secondary" onPress={() => router.back()}>
              {t("RegComplete_Back")}
            </Button>
          }
        />
      </SafeAreaView>
    );
  }

  const status = effectiveEventStatus(event);
  const canCancel = Boolean(
    event.isCreator && status !== EventStatus.Cancelled,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          bounces
          overScrollMode="always"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.pageShell}
        >
          <View style={styles.topActionRow}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backRow}
              hitSlop={8}
              accessibilityLabel={t("RegComplete_Back")}
            >
              <Ionicons name="arrow-back" size={18} color={Colors.ink[600]} />
              <Text style={styles.backText}>{t("RegComplete_Back")}</Text>
            </Pressable>

            <Pressable
              onPress={() => setChatOpen(true)}
              style={({ pressed }) => [
                styles.chatHeaderBtn,
                pressed && styles.chatHeaderBtnPressed,
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("Event_CommentsButton")}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={18}
                color={Colors.brand[700]}
              />
              <Text style={styles.chatHeaderBtnText}>
                {t("Event_CommentsButton")}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.coverBox, isTablet && styles.coverBoxTablet]}>
            <EventCover
              title={event.title}
              imageUrl={event.imageUrl}
              categoryName={event.categoryName}
              iconSize={isTablet ? 56 : 48}
            />
          </View>

          <View style={[styles.content, isWide && styles.wideGrid]}>
              <View style={isWide ? styles.wideMainCol : styles.narrowStack}>
                {status !== EventStatus.Approved ? (
                  <EventStatusBadge
                    status={event.status}
                    isDeleted={event.isDeleted}
                  />
                ) : null}

                <Text style={[styles.title, isTablet && styles.titleTablet]}>
                  {event.title}
                </Text>

                <EventReasons event={event} />

                <View style={styles.card}>
                  <EventFacts event={event} />

                  <View style={styles.descBlock}>
                    <Text style={styles.sectionTitle}>
                      {t("Student_EventDescription")}
                    </Text>
                    <Text style={styles.descText}>
                      {event.description || t("Student_NoEventDescription")}
                    </Text>
                  </View>
                </View>

                {!isWide ? (
                  <View style={styles.card}>
                    <EventActions
                      event={event}
                      joining={joining}
                      leaving={leaving}
                      onJoin={handleJoin}
                      onLeave={handleLeave}
                    />
                    {canCancel ? (
                      <Button
                        variant="dangerSoft"
                        fullWidth
                        onPress={() => setCancelOpen(true)}
                      >
                        {t("Student_CancelEventButton")}
                      </Button>
                    ) : null}
                  </View>
                ) : null}
              </View>

              {isWide ? (
                <View style={styles.wideSideCol}>
                  <View style={styles.card}>
                    <EventActions
                      event={event}
                      joining={joining}
                      leaving={leaving}
                      onJoin={handleJoin}
                      onLeave={handleLeave}
                    />
                    {canCancel ? (
                      <Button
                        variant="dangerSoft"
                        fullWidth
                        onPress={() => setCancelOpen(true)}
                      >
                        {t("Student_CancelEventButton")}
                      </Button>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CancelEventModal
        eventId={cancelOpen ? event.id : null}
        onClose={() => setCancelOpen(false)}
        onCancelled={() => {
          setCancelOpen(false);
          router.replace("/(tabs)/profile");
        }}
      />

      <EventChatModal
        event={chatOpen ? event : null}
        onClose={() => setChatOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ink[50],
  },
  flex: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: Colors.ink[50],
    gap: 10,
  },
  loadingText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
  },
  pageShell: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 16,
  },
  topActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    minHeight: 36,
    gap: 6,
  },
  chatHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    backgroundColor: Colors.brand[50],
    borderWidth: 1,
    borderColor: Colors.brand[200],
  },
  chatHeaderBtnPressed: {
    backgroundColor: Colors.brand[100],
  },
  chatHeaderBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.brand[700],
  },
  backText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[600],
  },
  coverBox: {
    height: 220,
    width: "100%",
    borderRadius: Radii.xl,
    backgroundColor: Colors.ink[100],
    overflow: "hidden",
  },
  coverBoxTablet: {
    height: 320,
  },
  content: {
    width: "100%",
    gap: 14,
  },
  narrowStack: {
    gap: 14,
  },
  wideGrid: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 20,
  },
  wideMainCol: {
    flex: 1,
    minWidth: 0,
    gap: 14,
  },
  wideSideCol: {
    width: 320,
    gap: 14,
  },
  title: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  titleTablet: {
    fontSize: 34,
    lineHeight: 40,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 16,
    gap: 14,
    ...Shadows.card,
  },
  descBlock: {
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingTop: 14,
    gap: 6,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  descText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.ink[600],
  },
});
