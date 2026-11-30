import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";
import AdminHeader from "../../components/admin/AdminHeader";
import EventCover from "../../components/events/EventCover";
import EventFacts from "../../components/events/EventFacts";
import EventReasons from "../../components/events/EventReasons";
import EventStatusBadge from "../../components/events/EventStatusBadge";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SearchInput, Textarea } from "../../components/ui/Field";
import IconTile from "../../components/ui/IconTile";
import Modal from "../../components/ui/Modal";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { adminService, type AdminEvent } from "../../services/adminService";
import { getErrorMessage } from "../../services/errorMessage";
import { formatCategoryName } from "../../utils/categoryLabel";
import {
  EventStatus,
  canApproveEvent,
  canRejectEvent,
  effectiveEventStatus,
  isEventPast,
} from "../../utils/eventStatus";
import { formatDate } from "../../utils/format";

type StatusFilter = "all" | "pending" | "approved" | "rejected" | "cancelled";

const FILTER_STATUS: Record<Exclude<StatusFilter, "all">, number> = {
  pending: EventStatus.Pending,
  approved: EventStatus.Approved,
  rejected: EventStatus.Rejected,
  cancelled: EventStatus.Cancelled,
};

export default function AdminEventsScreen() {
  const { t, i18n } = useTranslation();
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [now] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminEvent | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [all, pending] = await Promise.all([
        adminService.getEvents(),
        adminService.getPendingEvents(),
      ]);
      const combined: AdminEvent[] = [
        ...pending,
        ...all.filter((ev) => !pending.some((p) => p.id === ev.id)),
      ];
      setEvents(combined);
      setErrorMsg("");
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const counts = useMemo(() => {
    const map: Record<number, number> = {};
    for (const ev of events) {
      const status = effectiveEventStatus(ev);
      map[status] = (map[status] ?? 0) + 1;
    }
    return map;
  }, [events]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return events.filter((ev) => {
      const matchesFilter =
        filter === "all" || effectiveEventStatus(ev) === FILTER_STATUS[filter];
      const haystack = `${ev.title} ${ev.organizerName ?? ""}`.toLocaleLowerCase(
        "tr-TR",
      );
      return matchesFilter && (!term || haystack.includes(term));
    });
  }, [events, filter, search]);

  const applyLocal = (eventId: string, changes: Partial<AdminEvent>) => {
    setEvents((curr) =>
      curr.map((e) => (e.id === eventId ? { ...e, ...changes } : e)),
    );
    setSelected((curr) =>
      curr?.id === eventId ? { ...curr, ...changes } : curr,
    );
  };

  const approve = async (eventId: string) => {
    setBusyId(eventId);
    try {
      await adminService.approveEvent(eventId);
      applyLocal(eventId, { status: EventStatus.Approved });
      Toast.show({ type: "success", text1: t("UI_EventApproved") });
      void load();
    } catch (err) {
      Toast.show({
        type: "error",
        text1: getErrorMessage(err) || t("Admin_Error_Approve"),
      });
    } finally {
      setBusyId(null);
    }
  };

  const openReject = (eventId: string) => {
    setRejectId(eventId);
    setRejectReason("");
    setRejectError("");
  };

  const confirmReject = async () => {
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError(t("Admin_Reason_Required"));
      return;
    }
    if (!rejectId) return;

    setRejecting(true);
    setRejectError("");
    try {
      await adminService.rejectEvent(rejectId, reason);
      applyLocal(rejectId, {
        status: EventStatus.Rejected,
        rejectionReason: reason,
      });
      setRejectId(null);
      Toast.show({ type: "success", text1: t("UI_EventRejected") });
      void load();
    } catch (err) {
      setRejectError(getErrorMessage(err) || t("Admin_Error_Reject"));
    } finally {
      setRejecting(false);
    }
  };

  const viewDetails = async (event: AdminEvent) => {
    setSelected(event);
    setDetailLoading(true);
    try {
      const detail = await adminService.getEvent(event.id);
      setSelected((curr) =>
        curr?.id === event.id
          ? {
              ...curr,
              ...detail,
              status: detail.status ?? event.status,
              organizerName:
                detail.organizerName ?? detail.creatorName ?? curr.organizerName,
            }
          : curr,
      );
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const filterTabs: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: t("Admin_All"), count: events.length },
    {
      value: "pending",
      label: t("Admin_Status_Pending"),
      count: counts[EventStatus.Pending] ?? 0,
    },
    {
      value: "approved",
      label: t("Admin_Status_Approved"),
      count: counts[EventStatus.Approved] ?? 0,
    },
    {
      value: "rejected",
      label: t("Admin_Status_Rejected"),
      count: counts[EventStatus.Rejected] ?? 0,
    },
    {
      value: "cancelled",
      label: t("Admin_Status_Cancelled"),
      count: counts[EventStatus.Cancelled] ?? 0,
    },
  ];

  return (
    <View style={styles.screen}>
      <AdminHeader />

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          bounces
          overScrollMode="always"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={Colors.brand[600]}
              colors={[Colors.brand[600]]}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerSection}>
              <View>
                <Text style={styles.title}>{t("Admin_EventsTitle")}</Text>
                <Text style={styles.subtitle}>
                  {t("Admin_EventsDescription")}
                </Text>
              </View>

              {errorMsg ? <Alert>{errorMsg}</Alert> : null}

              <SearchInput
                value={search}
                onChangeText={setSearch}
                placeholder={t("Admin_SearchPlaceholder")}
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                {filterTabs.map((tab) => {
                  const active = filter === tab.value;
                  return (
                    <Pressable
                      key={tab.value}
                      onPress={() => setFilter(tab.value)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          active && styles.filterTextActive,
                        ]}
                      >
                        {tab.label} ({tab.count})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon={
                <Ionicons
                  name="calendar-outline"
                  size={22}
                  color={Colors.brand[600]}
                />
              }
              title={t("Admin_NoEventsFound")}
            />
          }
          renderItem={({ item: ev }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.cardTitle}>{ev.title}</Text>
                  <Text style={styles.cardSub}>
                    {ev.organizerName ?? t("Admin_Unknown")} ·{" "}
                    {ev.categoryName
                      ? formatCategoryName(ev.categoryName, t)
                      : t("Admin_CategoryMissing")}
                  </Text>
                </View>
                <EventStatusBadge status={ev.status} isDeleted={ev.isDeleted} />
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.dateWrap}>
                  <Text style={styles.dateText}>
                    {formatDate(ev.eventDate, i18n.language)}
                  </Text>
                  {isEventPast(ev.eventDate, now) ? (
                    <Badge tone="neutral">{t("Admin_Ended")}</Badge>
                  ) : null}
                </View>

                <View style={styles.actionsRow}>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    onPress={() => void viewDetails(ev)}
                    accessibilityLabel={t("Admin_ViewDetails")}
                  >
                    <Ionicons
                      name="eye-outline"
                      size={18}
                      color={Colors.ink[600]}
                    />
                  </Button>
                  <Button
                    variant="successSoft"
                    size="iconSm"
                    disabled={!canApproveEvent(ev, now)}
                    loading={busyId === ev.id}
                    onPress={() => void approve(ev.id)}
                    accessibilityLabel={t("Admin_Approve")}
                  >
                    {busyId !== ev.id ? (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={Colors.emerald[700]}
                      />
                    ) : null}
                  </Button>
                  <Button
                    variant="dangerSoft"
                    size="iconSm"
                    disabled={!canRejectEvent(ev, now)}
                    onPress={() => openReject(ev.id)}
                    accessibilityLabel={t("Admin_Reject")}
                  >
                    <Ionicons
                      name="close"
                      size={18}
                      color={Colors.coral[700]}
                    />
                  </Button>
                </View>
              </View>
            </View>
          )}
        />
      )}

      <Modal
        open={Boolean(selected)}
        bare
        size="lg"
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <View style={styles.modalFooterRow}>
              <Button
                variant="secondary"
                style={styles.modalFooterBtn}
                onPress={() => setSelected(null)}
              >
                {t("Admin_Close")}
              </Button>
              <Button
                variant="dangerSoft"
                style={styles.modalFooterBtn}
                disabled={!canRejectEvent(selected, now)}
                onPress={() => openReject(selected.id)}
              >
                {t("Admin_Reject")}
              </Button>
              <Button
                style={styles.modalFooterBtn}
                disabled={!canApproveEvent(selected, now)}
                loading={busyId === selected.id}
                onPress={() => void approve(selected.id)}
              >
                {t("Admin_Approve")}
              </Button>
            </View>
          ) : undefined
        }
      >
        {selected ? (
          <View>
            <View style={styles.detailCover}>
              <EventCover
                title={selected.title}
                imageUrl={selected.imageUrl}
                categoryName={selected.categoryName}
                iconSize={36}
              />
            </View>
            <View style={styles.detailBody}>
              <EventStatusBadge
                status={selected.status}
                isDeleted={selected.isDeleted}
              />
              <Text style={styles.detailTitle}>{selected.title}</Text>
              <EventReasons event={selected} />
              <EventFacts event={selected} />
              <View style={styles.detailDescBlock}>
                <Text style={styles.detailDescLabel}>
                  {t("Admin_DescriptionLabel")}
                </Text>
                <Text style={styles.detailDescText}>
                  {detailLoading && !selected.description
                    ? t("Admin_LoadingDetails")
                    : selected.description || t("Admin_NoDescription")}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(rejectId)}
        onClose={() => setRejectId(null)}
        dismissible={!rejecting}
        title={t("Admin_Reject_Modal_Title")}
        description={t("Admin_Reject_Modal_Desc")}
        icon={
          <IconTile tone="danger">
            <Ionicons name="close" size={20} color={Colors.coral[600]} />
          </IconTile>
        }
        footer={
          <View style={styles.modalFooterRow}>
            <Button
              variant="secondary"
              style={styles.modalFooterBtn}
              disabled={rejecting}
              onPress={() => setRejectId(null)}
            >
              {t("Admin_Cancel")}
            </Button>
            <Button
              variant="danger"
              style={styles.modalFooterBtn}
              loading={rejecting}
              onPress={confirmReject}
            >
              {rejecting ? t("Admin_Rejecting") : t("Admin_Reject_Confirm")}
            </Button>
          </View>
        }
      >
        <Field
          label={t("Admin_Rejection_Reason")}
          error={rejectError || undefined}
          required
        >
          <Textarea
            numberOfLines={4}
            invalid={Boolean(rejectError)}
            value={rejectReason}
            onChangeText={(text) => {
              setRejectReason(text);
              if (rejectError) setRejectError("");
            }}
            placeholder={t("Admin_Reject_Placeholder")}
          />
        </Field>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.ink[50],
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  headerSection: {
    gap: 12,
    marginBottom: 4,
  },
  title: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 24,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
    marginTop: 2,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.ink[200],
  },
  filterChipActive: {
    backgroundColor: Colors.brand[600],
    borderColor: Colors.brand[600],
  },
  filterText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.ink[700],
  },
  filterTextActive: {
    color: Colors.white,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 14,
    gap: 12,
    ...Shadows.card,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  cardSub: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[500],
    marginTop: 2,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingTop: 10,
  },
  dateWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  dateText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[500],
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  detailCover: {
    height: 180,
    width: "100%",
    backgroundColor: Colors.ink[100],
  },
  detailBody: {
    padding: 20,
    gap: 14,
  },
  detailTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  detailDescBlock: {
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingTop: 14,
    gap: 6,
  },
  detailDescLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[900],
  },
  detailDescText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[600],
  },
  modalFooterRow: {
    flexDirection: "row",
    gap: 8,
  },
  modalFooterBtn: {
    flex: 1,
  },
});
