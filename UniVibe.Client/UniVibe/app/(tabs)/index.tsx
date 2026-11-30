import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import EventChatModal from "../../components/EventChatModal";
import CategoryChips from "../../components/events/CategoryChips";
import EventCover from "../../components/events/EventCover";
import StudentHeader from "../../components/student/StudentHeader";
import AmbientBackdrop from "../../components/ui/AmbientBackdrop";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/Field";
import Skeleton from "../../components/ui/Skeleton";
import { Colors, Fonts, Layout, Radii, Shadows } from "../../constants/theme";
import { getErrorMessage } from "../../services/errorMessage";
import { eventService } from "../../services/eventService";
import { useAuthStore } from "../../store/useAuthStore";
import type { EventItem } from "../../types/event";
import { cacheEvent } from "../../utils/eventCache";
import {
  formatCategoryName,
  getCategoryKey,
  type CategoryKey,
} from "../../utils/categoryLabel";
import { isEventActiveAndJoinable } from "../../utils/eventFilter";
import { EventStatus, effectiveEventStatus } from "../../utils/eventStatus";
import { formatCardDate } from "../../utils/format";

type DateFilter = "all" | "today" | "week";

const PAGE_SIZE = 12;
const normalize = (value?: string) => (value ?? "").toLocaleLowerCase("tr-TR");

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;
  const numColumns = isTablet ? 2 : 1;

  const userFirstName = useAuthStore((state) => state.userFirstName);
  const loadProfile = useAuthStore((state) => state.loadProfile);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [myEvent, setMyEvent] = useState<EventItem | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryKey | "">("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [chatEvent, setChatEvent] = useState<EventItem | null>(null);

  const fetchMyEvent = useCallback(async () => {
    try {
      const created = await eventService.getMyActiveEvent();
      if (!created?.id) {
        setMyEvent(null);
        return;
      }
      const status = effectiveEventStatus(created);
      const isApproved = status === EventStatus.Approved;
      const isJoinable = isEventActiveAndJoinable(created);
      setMyEvent(
        isApproved && isJoinable ? { ...created, isCreator: true } : null,
      );
    } catch {
      setMyEvent(null);
    }
  }, []);

  const fetchEvents = useCallback(async (targetPage = pageNumber) => {
    try {
      const result = await eventService.getEvents(targetPage, PAGE_SIZE, true);
      const list = result?.items ?? [];
      setEvents(list);
      setTotalCount(result?.totalCount ?? list.length);
      setLoadError("");
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pageNumber]);

  const refreshAll = useCallback(() => {
    void Promise.all([fetchEvents(pageNumber), fetchMyEvent()]);
  }, [fetchEvents, fetchMyEvent, pageNumber]);

  useEffect(() => {
    if (!userFirstName) {
      void loadProfile();
    }
  }, [userFirstName, loadProfile]);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, [refreshAll]),
  );

  const activeEvents = useMemo(
    () =>
      events
        .filter(isEventActiveAndJoinable)
        .filter((event) => !myEvent?.id || event.id !== myEvent.id)
        .sort(
          (a, b) =>
            new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
        ),
    [events, myEvent],
  );

  const filteredEvents = useMemo(() => {
    const term = normalize(search.trim());
    const now = new Date();
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() + 7);

    return activeEvents.filter((event) => {
      const matchesSearch =
        !term ||
        normalize(event.title).includes(term) ||
        normalize(event.description).includes(term) ||
        normalize(event.location).includes(term) ||
        normalize(event.creatorName ?? event.organizerName).includes(term);

      if (!matchesSearch) return false;
      if (category && getCategoryKey(event.categoryName) !== category) {
        return false;
      }

      if (dateFilter !== "all") {
        const eventDate = new Date(event.eventDate);
        if (dateFilter === "today" && !isSameDay(eventDate, now)) return false;
        if (dateFilter === "week" && (eventDate < now || eventDate > weekEnd)) {
          return false;
        }
      }

      return true;
    });
  }, [activeEvents, search, category, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasFilters = Boolean(search.trim() || category || dateFilter !== "all");

  const renderCompactRowCard = (event: EventItem, isCreatorCard = false) => (
    <Pressable
      onPress={() => {
        cacheEvent(isCreatorCard ? { ...event, isCreator: true } : event);
        router.push(`/event/${event.id}`);
      }}
      style={({ pressed }) => [
        styles.compactCard,
        isCreatorCard && styles.compactCardCreator,
        pressed && styles.compactCardPressed,
      ]}
    >
      <View style={styles.compactThumb}>
        <EventCover
          title={event.title}
          imageUrl={event.imageUrl}
          categoryName={event.categoryName}
          iconSize={22}
        />
      </View>

      <View style={styles.compactBody}>
        <View style={styles.compactBadges}>
          <Text numberOfLines={1} style={styles.compactCategory}>
            {formatCategoryName(event.categoryName, t)}
          </Text>
          {isCreatorCard ? (
            <View style={styles.createdBadge}>
              <Text style={styles.createdBadgeText}>
                {t("Student_CreatedEvents")}
              </Text>
            </View>
          ) : event.isJoined ? (
            <View style={styles.joinedBadge}>
              <Text style={styles.joinedBadgeText}>
                {t("Student_JoinedBadge", { defaultValue: "Katıldın" })}
              </Text>
            </View>
          ) : null}
        </View>

        <Text numberOfLines={1} style={styles.compactTitle}>
          {event.title}
        </Text>

        <View style={styles.compactMetaRow}>
          <View style={styles.compactMetaItem}>
            <Ionicons name="time-outline" size={12} color={Colors.ink[500]} />
            <Text numberOfLines={1} style={styles.compactMetaText}>
              {formatCardDate(event.eventDate, i18n.language)}
            </Text>
          </View>
          {event.location ? (
            <View style={styles.compactMetaItem}>
              <Ionicons
                name="location-outline"
                size={12}
                color={Colors.ink[500]}
              />
              <Text numberOfLines={1} style={styles.compactMetaText}>
                {event.location}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          setChatEvent(event);
        }}
        hitSlop={6}
        style={styles.compactChatBtn}
        accessibilityLabel={t("Event_CommentsButton")}
      >
        <Ionicons
          name="chatbubble-ellipses-outline"
          size={17}
          color={Colors.ink[400]}
        />
      </Pressable>
    </Pressable>
  );

  const renderHeader = () => (
    <View style={styles.listHeader}>
      <View style={styles.greetingPill}>
        <View style={styles.greetingDot} />
        <Text style={styles.greetingText}>
          {t("Student_Greeting")} {userFirstName ?? ""}
        </Text>
      </View>

      {myEvent ? (
        <View style={styles.myEventSection}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="calendar-outline"
              size={18}
              color={Colors.brand[600]}
            />
            <Text style={styles.sectionTitle}>{t("Student_CreatedEvents")}</Text>
          </View>

          <View style={isTablet ? styles.myEventTabletWrap : undefined}>
            {renderCompactRowCard(myEvent, true)}
          </View>
        </View>
      ) : null}

      <View style={styles.discoverHeader}>
        <View
          style={[styles.titleSearchRow, isTablet && styles.titleSearchRowTablet]}
        >
          <View style={styles.titleCountRow}>
            <Text style={styles.pageTitle}>{t("Student_ForYou")}</Text>
            {!loading ? (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>
                  {hasFilters ? filteredEvents.length : totalCount}
                </Text>
              </View>
            ) : null}
          </View>

          <SearchInput
            value={search}
            onChangeText={(val) => {
              setSearch(val);
              setPageNumber(1);
            }}
            placeholder={t("Student_SearchPlaceholder")}
            containerStyle={isTablet ? styles.searchTablet : undefined}
          />
        </View>

        <View
          style={[styles.filterBarRow, isTablet && styles.filterBarRowTablet]}
        >
          <View style={isTablet ? styles.chipsFlex : undefined}>
            <CategoryChips
              value={category}
              onChange={(val) => {
                setCategory(val);
                setPageNumber(1);
              }}
            />
          </View>

          <View style={styles.dateFilterBar}>
            {(
              [
                { id: "all", label: t("Admin_All") },
                { id: "today", label: t("UI_DateToday") },
                { id: "week", label: t("UI_DateThisWeek") },
              ] as const
            ).map((tab) => {
              const active = dateFilter === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => {
                    setDateFilter(tab.id);
                    setPageNumber(1);
                  }}
                  style={[styles.dateTab, active && styles.dateTabActive]}
                >
                  <Text
                    style={[
                      styles.dateTabText,
                      active && styles.dateTabTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    if (loading || loadError || filteredEvents.length === 0 || totalPages <= 1) {
      return null;
    }
    return (
      <View style={styles.paginationRow}>
        <Button
          variant="secondary"
          size="sm"
          disabled={pageNumber <= 1}
          onPress={() => setPageNumber((p) => Math.max(1, p - 1))}
        >
          {t("Admin_Previous")}
        </Button>
        <Text style={styles.pageText}>
          {pageNumber} / {totalPages}
        </Text>
        <Button
          variant="secondary"
          size="sm"
          disabled={pageNumber >= totalPages}
          onPress={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
        >
          {t("Admin_Next")}
        </Button>
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.skeletonList}>
          {[0, 1, 2, 3, 4].map((idx) => (
            <Skeleton key={idx} height={88} borderRadius={Radii.lg} />
          ))}
        </View>
      );
    }

    if (loadError) {
      return (
        <EmptyState
          icon={
            <Ionicons
              name="refresh-outline"
              size={22}
              color={Colors.brand[600]}
            />
          }
          title={t("UI_EventsLoadError")}
          description={loadError}
          action={
            <Button
              variant="secondary"
              onPress={() => {
                setLoading(true);
                refreshAll();
              }}
            >
              {t("UI_TryAgain")}
            </Button>
          }
        />
      );
    }

    if (hasFilters) {
      return (
        <EmptyState
          icon={
            <Ionicons
              name="search-outline"
              size={22}
              color={Colors.brand[600]}
            />
          }
          title={t("UI_NoResults")}
          description={t("UI_NoResultsHint")}
          action={
            <Button
              variant="secondary"
              onPress={() => {
                setSearch("");
                setCategory("");
                setDateFilter("all");
              }}
            >
              {t("UI_ClearFilters")}
            </Button>
          }
        />
      );
    }

    return (
      <EmptyState
        icon={
          <Ionicons
            name="calendar-outline"
            size={22}
            color={Colors.brand[600]}
          />
        }
        title={t("Student_NoEvents")}
        description={t("UI_NoEventsHint")}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <AmbientBackdrop />
      <StudentHeader />

      <FlatList
        key={`cols-${numColumns}`}
        data={!loading && !loadError ? filteredEvents : []}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.gridRow : undefined}
        keyExtractor={(item) => String(item.id)}
        bounces
        overScrollMode="always"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty()}
        ListFooterComponent={renderFooter()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              refreshAll();
            }}
            tintColor={Colors.brand[600]}
            colors={[Colors.brand[600]]}
          />
        }
        renderItem={({ item }) => (
          <View style={numColumns > 1 ? styles.gridItem : styles.listItem}>
            {renderCompactRowCard(item, false)}
          </View>
        )}
      />

      <EventChatModal
        event={chatEvent}
        onClose={() => setChatEvent(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.ink[50],
  },
  listContent: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 112,
  },
  listHeader: {
    gap: 16,
    marginBottom: 14,
  },
  greetingPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: Colors.white,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    paddingHorizontal: 14,
    paddingVertical: 7,
    ...Shadows.card,
  },
  greetingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.vibe,
  },
  greetingText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[800],
  },
  myEventSection: {
    gap: 10,
  },
  myEventTabletWrap: {
    maxWidth: 520,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  compactCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 10,
    ...Shadows.card,
  },
  compactCardCreator: {
    borderColor: Colors.brand[200],
  },
  compactCardPressed: {
    borderColor: Colors.brand[300],
    opacity: 0.96,
    transform: [{ scale: 0.988 }],
  },
  compactThumb: {
    width: 68,
    height: 68,
    borderRadius: Radii.md,
    overflow: "hidden",
    backgroundColor: Colors.ink[100],
  },
  compactBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  compactBadges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  compactCategory: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.brand[700],
    flexShrink: 1,
  },
  createdBadge: {
    backgroundColor: Colors.brand[50],
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  createdBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    fontWeight: "700",
    color: Colors.brand[700],
  },
  joinedBadge: {
    backgroundColor: Colors.emerald[50],
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  joinedBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    fontWeight: "700",
    color: Colors.emerald[700],
  },
  compactTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  compactMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  compactMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
  },
  compactMetaText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
    flexShrink: 1,
  },
  compactChatBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  discoverHeader: {
    gap: 12,
  },
  titleSearchRow: {
    gap: 12,
  },
  titleSearchRowTablet: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  searchTablet: {
    width: 288,
  },
  filterBarRow: {
    gap: 10,
  },
  filterBarRowTablet: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chipsFlex: {
    flex: 1,
    minWidth: 0,
  },
  titleCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pageTitle: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 22,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  countBadge: {
    minWidth: 26,
    height: 24,
    borderRadius: Radii.full,
    backgroundColor: Colors.brand[50],
    borderWidth: 1,
    borderColor: Colors.brand[100],
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    fontWeight: "700",
    color: Colors.brand[700],
  },
  dateFilterBar: {
    flexDirection: "row",
    alignSelf: "flex-start",
    backgroundColor: Colors.white,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 4,
    gap: 4,
    ...Shadows.card,
  },
  dateTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  dateTabActive: {
    backgroundColor: Colors.brand[50],
  },
  dateTabText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.ink[500],
  },
  dateTabTextActive: {
    color: Colors.brand[700],
  },
  skeletonList: {
    gap: 10,
  },
  gridRow: {
    gap: 12,
  },
  gridItem: {
    flex: 1,
    marginBottom: 12,
  },
  listItem: {
    marginBottom: 10,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
  },
  pageText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[600],
  },
});
