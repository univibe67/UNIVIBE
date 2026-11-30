import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert as RNAlert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";
import { SelectionModal } from "../../components/SelectionModal";
import AdminHeader from "../../components/admin/AdminHeader";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/Field";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { adminService, type AdminUser } from "../../services/adminService";
import { getErrorMessage } from "../../services/errorMessage";
import { useAuthStore } from "../../store/useAuthStore";
import type { ItemModel } from "../../types/auth.types";
import { normalizeRole, roleValue } from "../../utils/userRole";

type UserFilter = "all" | "active" | "suspended";

const fullNameOf = (u: AdminUser) =>
  `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();

export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const currentUserId = (
    useAuthStore((state) => state.userId) ?? ""
  ).toLowerCase();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await adminService.getUsers();
      setUsers(data);
    } catch (err) {
      Toast.show({ type: "error", text1: getErrorMessage(err) });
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

  const activeCount = users.filter((u) => u.isActive).length;

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return users.filter((u) => {
      const matchesFilter =
        filter === "all" || u.isActive === (filter === "active");
      const haystack = `${fullNameOf(u)} ${u.email ?? ""}`.toLocaleLowerCase(
        "tr-TR",
      );
      return matchesFilter && (!term || haystack.includes(term));
    });
  }, [users, filter, search]);

  const updateRole = async (user: AdminUser, roleStr: string) => {
    const newRole = roleValue(roleStr);
    if (newRole === null) {
      Toast.show({ type: "error", text1: t("Admin_InvalidRole") });
      return;
    }
    try {
      await adminService.changeUserRole(user.id, newRole);
      setUsers((curr) =>
        curr.map((item) =>
          item.id === user.id ? { ...item, role: newRole } : item,
        ),
      );
      Toast.show({ type: "success", text1: t("UI_RoleUpdated") });
    } catch (err) {
      Toast.show({ type: "error", text1: getErrorMessage(err) });
    }
  };

  const confirmToggleStatus = (user: AdminUser) => {
    const name = fullNameOf(user) || user.email || "";
    RNAlert.alert(
      user.isActive
        ? t("Admin_SuspendUser_Title")
        : t("Admin_ActivateUser_Title"),
      user.isActive
        ? t("Admin_SuspendUser_Confirm", { name })
        : t("Admin_ActivateUser_Confirm", { name }),
      [
        { text: t("Admin_Cancel"), style: "cancel" },
        {
          text: user.isActive ? t("Admin_Suspend") : t("Admin_Activate"),
          style: user.isActive ? "destructive" : "default",
          onPress: async () => {
            try {
              if (user.isActive) {
                await adminService.suspendUser(user.id);
              } else {
                await adminService.activateUser(user.id);
              }
              setUsers((curr) =>
                curr.map((item) =>
                  item.id === user.id
                    ? { ...item, isActive: !item.isActive }
                    : item,
                ),
              );
              Toast.show({
                type: "success",
                text1: user.isActive
                  ? t("UI_UserSuspended")
                  : t("UI_UserActivated"),
              });
            } catch (err) {
              Toast.show({
                type: "error",
                text1:
                  getErrorMessage(err) ||
                  t(
                    user.isActive
                      ? "Admin_Error_Suspend"
                      : "Admin_Error_Activate",
                  ),
              });
            }
          },
        },
      ],
    );
  };

  const roleItems: ItemModel[] = [
    { id: "Student", name: t("Role_Student") },
    { id: "Teacher", name: t("Role_Teacher") },
    { id: "Admin", name: t("Role_Admin") },
  ];

  const filterTabs: { value: UserFilter; label: string; count: number }[] = [
    { value: "all", label: t("Admin_All"), count: users.length },
    { value: "active", label: t("Admin_Active"), count: activeCount },
    {
      value: "suspended",
      label: t("Admin_Suspended"),
      count: users.length - activeCount,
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
                <Text style={styles.title}>{t("Admin_UsersTitle")}</Text>
                <Text style={styles.subtitle}>
                  {t("Admin_UsersDescription")}
                </Text>
              </View>

              <SearchInput
                value={search}
                onChangeText={setSearch}
                placeholder={t("Admin_SearchUsers")}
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
                  name="people-outline"
                  size={22}
                  color={Colors.brand[600]}
                />
              }
              title={t("Admin_NoUsersFound")}
            />
          }
          renderItem={({ item: user }) => {
            const isSelf = user.id.toLowerCase() === currentUserId;
            const roleName = normalizeRole(user.role);
            const roleLabel = roleName ? t(`Role_${roleName}`) : t("Admin_Unknown");

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.identity}>
                    <Avatar name={fullNameOf(user)} size={38} />
                    <View style={styles.identityBody}>
                      <Text numberOfLines={1} style={styles.userName}>
                        {fullNameOf(user) || user.email}
                      </Text>
                      <Text numberOfLines={1} style={styles.userEmail}>
                        {user.title || user.email}
                      </Text>
                    </View>
                  </View>

                  <Badge tone={user.isActive ? "success" : "danger"}>
                    {user.isActive ? t("Admin_Active") : t("Admin_Suspended")}
                  </Badge>
                </View>

                <View style={styles.cardActions}>
                  {isSelf ? (
                    <Badge tone="brand">{t("Admin_YourAccount")}</Badge>
                  ) : (
                    <>
                      <Pressable
                        onPress={() => setRoleTarget(user)}
                        style={styles.roleBtn}
                      >
                        <Text style={styles.roleBtnText}>{roleLabel}</Text>
                        <Ionicons
                          name="chevron-down"
                          size={14}
                          color={Colors.ink[500]}
                        />
                      </Pressable>

                      <Button
                        size="sm"
                        variant={user.isActive ? "dangerSoft" : "successSoft"}
                        onPress={() => confirmToggleStatus(user)}
                      >
                        {user.isActive
                          ? t("Admin_Suspend")
                          : t("Admin_Activate")}
                      </Button>
                    </>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      <SelectionModal
        open={Boolean(roleTarget)}
        title={t("Admin_Role")}
        items={roleItems}
        selectedId={roleTarget ? normalizeRole(roleTarget.role) : null}
        searchable={false}
        onClose={() => setRoleTarget(null)}
        onSelect={(item) => {
          if (roleTarget) {
            void updateRole(roleTarget, String(item.id));
          }
          setRoleTarget(null);
        }}
      />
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  identityBody: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  userEmail: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink[500],
    marginTop: 1,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingTop: 10,
  },
  roleBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  roleBtnText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    fontWeight: "500",
    color: Colors.ink[800],
  },
});
