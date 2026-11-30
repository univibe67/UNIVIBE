import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";
import AdminHeader from "../../components/admin/AdminHeader";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import Modal from "../../components/ui/Modal";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { adminService, type AdminFeedback } from "../../services/adminService";
import { getErrorMessage } from "../../services/errorMessage";
import { formatDate } from "../../utils/format";

const GUEST_EMAIL_PATTERN = /^\[Gönderen E-posta:\s*([^\]]+)\]\s*/i;

function parseFeedback(item: AdminFeedback) {
  const guestEmail =
    item.message?.match(GUEST_EMAIL_PATTERN)?.[1]?.trim() ?? null;
  const message = item.message?.replace(GUEST_EMAIL_PATTERN, "") ?? "";
  const hasName = Boolean(
    item.userFullName?.trim() && item.userFullName !== "Unknown",
  );
  const sender = hasName
    ? item.userFullName!
    : guestEmail || item.userFullName || "Unknown";
  return { guestEmail, message, hasName, sender };
}

export default function AdminFeedbackScreen() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<AdminFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadFeedbacks = useCallback(async () => {
    try {
      const data = await adminService.getFeedbacks();
      setItems(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFeedbacks();
    }, [loadFeedbacks]),
  );

  const handleResolve = async (id: string) => {
    setResolvingId(id);
    try {
      await adminService.resolveFeedback(id);
      setItems((curr) =>
        curr.map((item) =>
          item.id === id ? { ...item, isResolved: true } : item,
        ),
      );
      Toast.show({
        type: "success",
        text1: t("Admin_FeedbackResolvedSuccess", {
          defaultValue: "Geri bildirim tamamlandı olarak işaretlendi.",
        }),
      });
    } catch (err) {
      Toast.show({
        type: "error",
        text1:
          getErrorMessage(err) ||
          t("Admin_FeedbackResolveError", {
            defaultValue: "İşlem tamamlanamadı.",
          }),
      });
    } finally {
      setResolvingId(null);
    }
  };

  const selected = items.find((item) => item.id === selectedId) ?? null;
  const selectedParsed = selected ? parseFeedback(selected) : null;

  return (
    <View style={styles.screen}>
      <AdminHeader />

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
        </View>
      ) : (
        <FlatList
          data={items}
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
                void loadFeedbacks();
              }}
              tintColor={Colors.brand[600]}
              colors={[Colors.brand[600]]}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <Text style={styles.title}>{t("Admin_FeedbackTitle")}</Text>
              <Text style={styles.subtitle}>
                {t("Admin_FeedbackDescription")}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon={
                <Ionicons
                  name="mail-open-outline"
                  size={22}
                  color={Colors.brand[600]}
                />
              }
              title={t("Admin_NoFeedback")}
            />
          }
          renderItem={({ item }) => {
            const { guestEmail, message, hasName, sender } =
              parseFeedback(item);
            const displaySender =
              sender === "Unknown" ? t("Admin_Unknown") : sender;

            return (
              <Pressable
                onPress={() => setSelectedId(item.id)}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.cardHeader}>
                  <Avatar name={displaySender} size={36} />
                  <View style={styles.senderBody}>
                    <Text numberOfLines={1} style={styles.senderName}>
                      {displaySender}
                    </Text>
                    {hasName && guestEmail ? (
                      <Text numberOfLines={1} style={styles.senderEmail}>
                        {guestEmail}
                      </Text>
                    ) : null}
                  </View>
                  {item.isResolved ? (
                    <Badge tone="success">
                      {t("Admin_ResolvedBadge", { defaultValue: "Tamamlandı" })}
                    </Badge>
                  ) : null}
                  {guestEmail && !hasName ? (
                    <Badge tone="brand">{t("Feedback_GuestBadge")}</Badge>
                  ) : null}
                  <Text style={styles.dateText}>
                    {formatDate(item.createdAt, i18n.language)}
                  </Text>
                </View>

                <Text style={styles.subject}>
                  {item.subject ?? t("Admin_FeedbackDefaultSubject")}
                </Text>
                <Text numberOfLines={3} style={styles.message}>
                  {message}
                </Text>
              </Pressable>
            );
          }}
        />
      )}

      <Modal
        open={Boolean(selected && selectedParsed)}
        onClose={() => setSelectedId(null)}
        size="lg"
        footer={
          selected ? (
            <View style={styles.modalFooter}>
              <Button
                variant="secondary"
                style={styles.modalBtn}
                onPress={() => setSelectedId(null)}
              >
                {t("Admin_Close")}
              </Button>
              {!selected.isResolved ? (
                <Button
                  style={styles.modalBtn}
                  loading={resolvingId === selected.id}
                  onPress={() => void handleResolve(selected.id)}
                >
                  {t("Admin_MarkResolved", {
                    defaultValue: "Tamamlandı Olarak İşaretle",
                  })}
                </Button>
              ) : null}
            </View>
          ) : undefined
        }
      >
        {selected && selectedParsed ? (
          <View style={styles.modalBody}>
            <View style={styles.cardHeader}>
              <Avatar
                name={
                  selectedParsed.sender === "Unknown"
                    ? t("Admin_Unknown")
                    : selectedParsed.sender
                }
                size={40}
              />
              <View style={styles.senderBody}>
                <Text style={styles.senderName}>
                  {selectedParsed.sender === "Unknown"
                    ? t("Admin_Unknown")
                    : selectedParsed.sender}
                </Text>
                {selectedParsed.hasName && selectedParsed.guestEmail ? (
                  <Text style={styles.senderEmail}>
                    {selectedParsed.guestEmail}
                  </Text>
                ) : null}
              </View>
              {selected.isResolved ? (
                <Badge tone="success">
                  {t("Admin_ResolvedBadge", { defaultValue: "Tamamlandı" })}
                </Badge>
              ) : null}
            </View>

            <View style={styles.modalDivider}>
              <Text style={styles.modalSubject}>
                {selected.subject ?? t("Admin_FeedbackDefaultSubject")}
              </Text>
              <Text style={styles.modalMessage}>{selectedParsed.message}</Text>
            </View>
          </View>
        ) : null}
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
  headerBlock: {
    gap: 4,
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
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 16,
    gap: 10,
    ...Shadows.card,
  },
  cardPressed: {
    borderColor: Colors.brand[300],
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  senderBody: {
    flex: 1,
    minWidth: 0,
  },
  senderName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[900],
  },
  senderEmail: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
  },
  dateText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
  },
  subject: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  message: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[600],
  },
  modalBody: {
    gap: 14,
  },
  modalDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingTop: 14,
    gap: 8,
  },
  modalSubject: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  modalMessage: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.ink[700],
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
  },
  modalBtn: {
    flex: 1,
  },
});
