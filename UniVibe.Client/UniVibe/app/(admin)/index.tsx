import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import AdminHeader from "../../components/admin/AdminHeader";
import Alert from "../../components/ui/Alert";
import IconTile from "../../components/ui/IconTile";
import { Colors, Fonts, Layout, Radii, Shadows } from "../../constants/theme";
import {
  adminService,
  type AdminEventStatistics,
  type AdminFeedback,
  type AdminUser,
} from "../../services/adminService";
import { getErrorMessage } from "../../services/errorMessage";

function StatCard({
  label,
  value,
  iconName,
  iconColor,
  iconBg,
  barColor,
  isWide,
}: {
  label: string;
  value: number;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  barColor: string;
  isWide: boolean;
}) {
  return (
    <View style={[styles.statCard, isWide && styles.statCardWide]}>
      <View style={styles.statTop}>
        <Text style={styles.statLabel} numberOfLines={2}>
          {label}
        </Text>
        <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={iconName} size={18} color={iconColor} />
        </View>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <View style={[styles.statBar, { backgroundColor: barColor }]} />
    </View>
  );
}

function QueueLink({
  icon,
  title,
  text,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.queueRow,
        pressed && styles.queueRowPressed,
      ]}
    >
      {icon}
      <View style={styles.queueBody}>
        <Text style={styles.queueTitle}>{title}</Text>
        <Text style={styles.queueText}>{text}</Text>
      </View>
      <Ionicons name="arrow-forward" size={16} color={Colors.ink[400]} />
    </Pressable>
  );
}

export default function AdminOverviewScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= Layout.tabletBreakpoint;

  const [stats, setStats] = useState<AdminEventStatistics>({
    totalCreatedEvents: 0,
    activeEvents: 0,
    pendingEvents: 0,
  });
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [feedbacks, setFeedbacks] = useState<AdminFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [statsRes, usersRes, feedbackRes] = await Promise.all([
        adminService.getStatistics(),
        adminService.getUsers(),
        adminService.getFeedbacks(),
      ]);
      setStats(statsRes);
      setUsers(usersRes);
      setFeedbacks(feedbackRes);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const pendingCount = stats.pendingEvents ?? 0;
  const suspendedUsers = users.filter((u) => !u.isActive).length;

  return (
    <View style={styles.screen}>
      <AdminHeader />

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
        </View>
      ) : (
        <ScrollView
          bounces
          overScrollMode="always"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadData();
              }}
              tintColor={Colors.brand[600]}
              colors={[Colors.brand[600]]}
            />
          }
        >
          <View style={styles.headerBlock}>
            <Text style={styles.title}>{t("Admin_OverviewTitle")}</Text>
            <Text style={styles.subtitle}>
              {t("Admin_OverviewDescription")}
            </Text>
          </View>

          {error ? <Alert>{error}</Alert> : null}

          <View style={styles.statsGrid}>
            <StatCard
              isWide={isWide}
              label={t("Admin_TotalUsers")}
              value={users.length}
              iconName="people-outline"
              iconColor={Colors.brand[600]}
              iconBg={Colors.brand[50]}
              barColor={Colors.brand[500]}
            />
            <StatCard
              isWide={isWide}
              label={t("Admin_TotalEvents")}
              value={stats.totalCreatedEvents}
              iconName="calendar-outline"
              iconColor={Colors.violet[800]}
              iconBg={Colors.violet[100]}
              barColor="#7c3aed"
            />
            <StatCard
              isWide={isWide}
              label={t("Admin_ActiveEvents")}
              value={stats.activeEvents}
              iconName="checkmark-done-outline"
              iconColor={Colors.emerald[700]}
              iconBg={Colors.emerald[50]}
              barColor={Colors.vibe}
            />
            <StatCard
              isWide={isWide}
              label={t("Admin_PendingEvents")}
              value={pendingCount}
              iconName="time-outline"
              iconColor={Colors.coral[600]}
              iconBg={Colors.coral[50]}
              barColor={Colors.coral[500]}
            />
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>
              {t("Admin_OverviewSummaryTitle")}
            </Text>

            <QueueLink
              onPress={() => router.push("/(admin)/events")}
              icon={
                <IconTile tone={pendingCount > 0 ? "warning" : "success"}>
                  <Ionicons
                    name={
                      pendingCount > 0
                        ? "shield-outline"
                        : "checkmark-circle-outline"
                    }
                    size={20}
                    color={
                      pendingCount > 0
                        ? Colors.amber[800]
                        : Colors.emerald[700]
                    }
                  />
                </IconTile>
              }
              title={t("Admin_Summary_EventsHeading")}
              text={
                pendingCount > 0
                  ? t("Admin_Summary_PendingEvents", { count: pendingCount })
                  : t("Admin_Summary_NoPendingEvents")
              }
            />

            <QueueLink
              onPress={() => router.push("/(admin)/feedback")}
              icon={
                <IconTile>
                  <Ionicons
                    name="chatbox-ellipses-outline"
                    size={20}
                    color={Colors.brand[600]}
                  />
                </IconTile>
              }
              title={t("Admin_Summary_FeedbackHeading")}
              text={
                feedbacks.length > 0
                  ? t("Admin_Summary_TotalFeedback", {
                      count: feedbacks.length,
                    })
                  : t("Admin_Summary_NoFeedbackYet")
              }
            />

            <QueueLink
              onPress={() => router.push("/(admin)/users")}
              icon={
                <IconTile>
                  <Ionicons
                    name="people-outline"
                    size={20}
                    color={Colors.brand[600]}
                  />
                </IconTile>
              }
              title={t("Admin_Summary_UsersHeading")}
              text={
                suspendedUsers > 0
                  ? t("Admin_Summary_SuspendedWarning", {
                      count: suspendedUsers,
                    })
                  : t("Admin_Summary_AllUsersActive")
              }
            />
          </View>
        </ScrollView>
      )}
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
  scrollContent: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
  headerBlock: {
    gap: 4,
  },
  title: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 26,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    width: "48%",
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 16,
    paddingBottom: 20,
    overflow: "hidden",
    ...Shadows.card,
  },
  statCardWide: {
    width: "23.8%",
  },
  statTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  statLabel: {
    flex: 1,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[500],
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 32,
    fontWeight: "800",
    color: Colors.ink[900],
    marginTop: 14,
  },
  statBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
  },
  summaryCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    overflow: "hidden",
    ...Shadows.card,
  },
  summaryTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.ink[900],
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  queueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  queueRowPressed: {
    backgroundColor: Colors.ink[50],
  },
  queueBody: {
    flex: 1,
    minWidth: 0,
  },
  queueTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[900],
  },
  queueText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[500],
    marginTop: 2,
  },
});
