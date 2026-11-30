import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert as RNAlert,
  Animated,
  Easing,
  Linking,
  Modal as RNModal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import EventCard from "../../components/EventCard";
import EventChatModal from "../../components/EventChatModal";
import FeedbackModal from "../../components/FeedbackModal";
import ChangePasswordModal from "../../components/profile/ChangePasswordModal";
import DeleteAccountModal from "../../components/profile/DeleteAccountModal";
import EditProfileModal from "../../components/profile/EditProfileModal";
import StudentHeader from "../../components/student/StudentHeader";
import AmbientBackdrop from "../../components/ui/AmbientBackdrop";
import Avatar from "../../components/ui/Avatar";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import VibeWave from "../../components/ui/VibeWave";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { getErrorMessage } from "../../services/errorMessage";
import { eventService } from "../../services/eventService";
import { userService } from "../../services/userService";
import { useAuthStore } from "../../store/useAuthStore";
import { cacheEvent } from "../../utils/eventCache";
import type { EventItem } from "../../types/event";
import type { UserProfile } from "../../types/user";
import { gradeLabelKey } from "../../utils/grades";

type ActiveModal =
  | "edit"
  | "password"
  | "feedback"
  | "delete"
  | "photo"
  | null;

function isSafeLink(value?: string): boolean {
  return /^https?:\/\//i.test(value ?? "");
}

function InfoRow({
  iconName,
  label,
  value,
  onPress,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons
        name={iconName}
        size={17}
        color={Colors.ink[400]}
        style={styles.infoIcon}
      />
      <View style={styles.infoBody}>
        <Text style={styles.infoLabel}>{label}</Text>
        {onPress ? (
          <Pressable onPress={onPress}>
            <Text style={[styles.infoValue, styles.linkValue]}>{value}</Text>
          </Pressable>
        ) : (
          <Text style={styles.infoValue}>{value}</Text>
        )}
      </View>
    </View>
  );
}

function SettingRow({
  iconName,
  label,
  danger = false,
  onPress,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        pressed && (danger ? styles.settingDangerPressed : styles.settingPressed),
      ]}
    >
      <Ionicons
        name={iconName}
        size={19}
        color={danger ? Colors.coral[600] : Colors.ink[500]}
      />
      <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.ink[400]} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const logout = useAuthStore((state) => state.logout);
  const patchProfile = useAuthStore((state) => state.patchProfile);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [joinedEvents, setJoinedEvents] = useState<EventItem[]>([]);
  const [createdEvents, setCreatedEvents] = useState<EventItem[]>([]);
  const [activeTab, setActiveTab] = useState<"joined" | "created">("joined");

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [chatEvent, setChatEvent] = useState<EventItem | null>(null);
  const [lightboxAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (activeModal !== "photo") return;
    lightboxAnim.setValue(0);
    Animated.timing(lightboxAnim, {
      toValue: 1,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [activeModal, lightboxAnim]);

  const fetchAll = useCallback(async () => {
    try {
      const [profileRes, joinedRes, activeRes] = await Promise.all([
        userService.getMyProfile(),
        eventService.getMyJoinedEvents().catch(() => []),
        eventService.getMyActiveEvent().catch(() => null),
      ]);
      setProfile(profileRes);
      patchProfile({
        firstName: profileRes.firstName,
        lastName: profileRes.lastName,
        username: profileRes.username,
        profilePictureUrl: profileRes.profilePictureUrl,
      });
      setJoinedEvents(Array.isArray(joinedRes) ? joinedRes : []);
      setCreatedEvents(activeRes?.id ? [activeRes] : []);
    } catch (err) {
      Toast.show({
        type: "error",
        text1: getErrorMessage(err),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [patchProfile]);

  useFocusEffect(
    useCallback(() => {
      void fetchAll();
    }, [fetchAll]),
  );

  const pickAndUploadImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      const res = await userService.uploadProfilePicture(asset.uri);
      const rawUrl =
        typeof res === "string" ? res : res?.imageUrl || (res as any)?.data;
      if (rawUrl) {
        const profilePictureUrl = `${rawUrl}?t=${Date.now()}`;
        setProfile((prev) => (prev ? { ...prev, profilePictureUrl } : prev));
        patchProfile({ profilePictureUrl });
      }
      Toast.show({ type: "success", text1: t("UI_PhotoUpdated") });
    } catch (err) {
      Toast.show({
        type: "error",
        text1: getErrorMessage(err) || t("Student_PhotoUploadError"),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => {
    RNAlert.alert(
      t("Auth_LogoutConfirmTitle"),
      t("Auth_LogoutConfirmMessage"),
      [
        { text: t("Auth_Cancel"), style: "cancel" },
        {
          text: t("Auth_Yes"),
          style: "destructive",
          onPress: async () => {
            await logout();
            Toast.show({ type: "success", text1: t("Auth_LogoutSuccess") });
            router.replace("/(auth)/login");
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <StudentHeader />
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
          <Text style={styles.loadingText}>{t("Admin_LoadingDetails")}</Text>
        </View>
      </View>
    );
  }

  const fullName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ");
  const titlePrefix = profile?.title?.trim() ?? "";
  const displayName = titlePrefix
    ? `${titlePrefix} ${fullName}`.trim()
    : fullName;
  const gradeKey = gradeLabelKey(profile?.grade);

  return (
    <View style={styles.screen}>
      <AmbientBackdrop />
      <StudentHeader />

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
              void fetchAll();
            }}
            tintColor={Colors.brand[600]}
            colors={[Colors.brand[600]]}
          />
        }
      >
        <View style={isWide ? styles.wideGrid : styles.narrowStack}>
          <View style={isWide ? styles.wideLeftCol : undefined}>
            <View style={styles.profileCard}>
          <View style={styles.banner}>
            <VibeWave opacity={0.78} />
          </View>

          <View style={styles.profileHeader}>
            <View style={styles.avatarWrap}>
              <Pressable
                disabled={!profile?.profilePictureUrl}
                onPress={() => setActiveModal("photo")}
                style={styles.avatarRing}
              >
                {uploading ? (
                  <View style={styles.avatarLoader}>
                    <ActivityIndicator color={Colors.brand[600]} />
                  </View>
                ) : (
                  <Avatar
                    name={displayName}
                    src={profile?.profilePictureUrl}
                    size={80}
                  />
                )}
              </Pressable>

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void pickAndUploadImage();
                }}
                disabled={uploading}
                hitSlop={6}
                style={styles.cameraBadge}
                accessibilityRole="button"
                accessibilityLabel={t("Student_ChangeProfilePhoto")}
              >
                <Ionicons name="camera" size={14} color={Colors.white} />
              </Pressable>
            </View>

            <Text style={styles.displayName}>{displayName}</Text>
            <Text style={styles.username}>@{profile?.username}</Text>
            <Text style={styles.bio}>
              {profile?.bio || t("Student_NoBio")}
            </Text>

            <Button
              variant="secondary"
              size="sm"
              fullWidth
              style={styles.editBtn}
              onPress={() => setActiveModal("edit")}
            >
              <Ionicons name="pencil" size={14} color={Colors.ink[700]} />
              <Text style={styles.editBtnText}>{t("Student_EditProfile")}</Text>
            </Button>
          </View>

          <View style={styles.infoList}>
            {profile?.universityName ? (
              <InfoRow
                iconName="business-outline"
                label={t("Student_University")}
                value={profile.universityName}
              />
            ) : null}
            {profile?.facultyName ? (
              <InfoRow
                iconName="book-outline"
                label={t("Student_Faculty")}
                value={profile.facultyName}
              />
            ) : null}
            {profile?.departmentName ? (
              <InfoRow
                iconName="school-outline"
                label={t("Student_Department")}
                value={`${profile.departmentName}${gradeKey ? ` · ${t(gradeKey)}` : ""}`}
              />
            ) : null}
            <InfoRow
              iconName="mail-outline"
              label={t("Student_Email")}
              value={profile?.email || "-"}
            />
            {profile?.phoneNumber ? (
              <InfoRow
                iconName="call-outline"
                label={t("Student_Phone")}
                value={profile.phoneNumber}
              />
            ) : null}
            {profile?.socialMediaLink ? (
              <InfoRow
                iconName={
                  isSafeLink(profile.socialMediaLink)
                    ? "link-outline"
                    : "at-outline"
                }
                label={t("Student_SocialMedia")}
                value={profile.socialMediaLink.replace(/^https?:\/\//i, "")}
                onPress={
                  isSafeLink(profile.socialMediaLink)
                    ? () =>
                        void Linking.openURL(profile.socialMediaLink!).catch(
                          () => {},
                        )
                    : undefined
                }
              />
            ) : null}
          </View>
        </View>
          </View>

          <View style={isWide ? styles.wideRightCol : styles.narrowStack}>
        <View style={styles.eventsSection}>
          <View style={styles.segmented}>
            {(
              [
                {
                  key: "joined",
                  label: t("Student_JoinedEvents"),
                  count: joinedEvents.length,
                },
                {
                  key: "created",
                  label: t("Student_CreatedEvents"),
                  count: createdEvents.length,
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.segTab, active && styles.segTabActive]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.segText, active && styles.segTextActive]}
                  >
                    {tab.label} ({tab.count})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeTab === "joined" ? (
            joinedEvents.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalCards}
              >
                {joinedEvents.map((ev) => (
                  <View key={ev.id} style={styles.compactCardWrap}>
                    <EventCard
                      compact
                      event={{ ...ev, isJoined: true }}
                      onPress={() => {
                        cacheEvent({ ...ev, isJoined: true });
                        router.push(`/event/${ev.id}`);
                      }}
                      onOpenComments={() =>
                        setChatEvent({ ...ev, isJoined: true })
                      }
                    />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <EmptyState
                icon={
                  <Ionicons
                    name="calendar-outline"
                    size={22}
                    color={Colors.brand[600]}
                  />
                }
                title={t("Student_NoJoinedEvents")}
              />
            )
          ) : createdEvents.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalCards}
            >
              {createdEvents.map((ev) => (
                <View key={ev.id} style={styles.compactCardWrap}>
                  <EventCard
                    compact
                    event={{ ...ev, isCreator: true }}
                    onPress={() => {
                      cacheEvent({ ...ev, isCreator: true });
                      router.push(`/event/${ev.id}`);
                    }}
                    onOpenComments={() =>
                      setChatEvent({ ...ev, isCreator: true })
                    }
                  />
                </View>
              ))}
            </ScrollView>
          ) : (
            <EmptyState
              icon={
                <Ionicons
                  name="add-circle-outline"
                  size={22}
                  color={Colors.brand[600]}
                />
              }
              title={t("Student_NoCreatedEvents")}
            />
          )}
        </View>

        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>
            {t("Student_AccountSettings")}
          </Text>
          <SettingRow
            iconName="lock-closed-outline"
            label={t("Student_ChangePassword")}
            onPress={() => setActiveModal("password")}
          />
          <SettingRow
            iconName="chatbox-ellipses-outline"
            label={t("Student_FeedbackButton")}
            onPress={() => setActiveModal("feedback")}
          />
          <SettingRow
            iconName="log-out-outline"
            label={t("Auth_Logout")}
            onPress={handleLogout}
          />
          <SettingRow
            danger
            iconName="trash-outline"
            label={t("Student_DeleteAccount")}
            onPress={() => setActiveModal("delete")}
          />
        </View>
          </View>
        </View>
      </ScrollView>

      {activeModal === "edit" && profile ? (
        <EditProfileModal
          open
          profile={profile}
          onClose={() => setActiveModal(null)}
          onSaved={() => {
            setActiveModal(null);
            void fetchAll();
          }}
        />
      ) : null}

      <ChangePasswordModal
        open={activeModal === "password"}
        onClose={() => setActiveModal(null)}
      />

      <DeleteAccountModal
        open={activeModal === "delete"}
        profile={profile}
        onClose={() => setActiveModal(null)}
      />

      <FeedbackModal
        open={activeModal === "feedback"}
        onClose={() => setActiveModal(null)}
      />

      <RNModal
        visible={activeModal === "photo" && Boolean(profile?.profilePictureUrl)}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setActiveModal(null)}
      >
        <Animated.View style={[styles.lightboxRoot, { opacity: lightboxAnim }]}>
          <Pressable
            style={styles.lightboxBackdrop}
            onPress={() => setActiveModal(null)}
            accessibilityLabel={t("Admin_Close")}
          >
            <Pressable
              onPress={() => setActiveModal(null)}
              accessibilityRole="button"
              accessibilityLabel={t("Admin_Close")}
              hitSlop={10}
              style={({ pressed }) => [
                styles.lightboxCloseBtn,
                { top: Math.max(insets.top + 12, 20) },
                pressed && styles.lightboxCloseBtnPressed,
              ]}
            >
              <Ionicons name="close" size={22} color={Colors.white} />
            </Pressable>

            {profile?.profilePictureUrl ? (
              <Animated.View
                style={[
                  styles.lightboxFrame,
                  {
                    transform: [
                      {
                        scale: lightboxAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.94, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Pressable
                  onPress={(e) => e.stopPropagation()}
                  style={styles.lightboxImage}
                >
                  <Image
                    source={{ uri: profile.profilePictureUrl }}
                    contentFit="cover"
                    style={styles.lightboxImage}
                  />
                </Pressable>
              </Animated.View>
            ) : null}
          </Pressable>
        </Animated.View>
      </RNModal>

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
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
  },
  scrollContent: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 112,
    gap: 18,
  },
  narrowStack: {
    gap: 18,
  },
  wideGrid: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  wideLeftCol: {
    width: 330,
  },
  wideRightCol: {
    flex: 1,
    minWidth: 0,
    gap: 18,
  },
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    overflow: "hidden",
    ...Shadows.card,
  },
  banner: {
    height: 112,
    backgroundColor: Colors.brand[700],
    overflow: "hidden",
  },
  profileHeader: {
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  avatarWrap: {
    position: "relative",
    alignSelf: "flex-start",
    marginTop: -40,
    marginBottom: 10,
  },
  avatarRing: {
    borderRadius: 44,
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
  },
  avatarLoader: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.ink[100],
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.brand[600],
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  displayName: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 22,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  username: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
    marginTop: 2,
  },
  bio: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[600],
    marginTop: 10,
  },
  editBtn: {
    marginTop: 14,
  },
  editBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[800],
  },
  infoList: {
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  infoIcon: {
    marginTop: 2,
  },
  infoBody: {
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
  },
  infoValue: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    fontWeight: "500",
    color: Colors.ink[800],
    marginTop: 2,
  },
  linkValue: {
    color: Colors.brand[700],
    textDecorationLine: "underline",
  },
  eventsSection: {
    gap: 12,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: Colors.white,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 4,
    gap: 4,
  },
  segTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    alignItems: "center",
  },
  segTabActive: {
    backgroundColor: Colors.brand[50],
  },
  segText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.ink[500],
  },
  segTextActive: {
    color: Colors.brand[700],
  },
  horizontalCards: {
    gap: 12,
    paddingVertical: 2,
  },
  compactCardWrap: {
    width: 248,
  },
  settingsCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    overflow: "hidden",
    ...Shadows.card,
  },
  settingsTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.ink[900],
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  settingPressed: {
    backgroundColor: Colors.ink[50],
  },
  settingDangerPressed: {
    backgroundColor: Colors.coral[50],
  },
  settingLabel: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.ink[800],
  },
  settingLabelDanger: {
    color: Colors.coral[700],
  },
  lightboxRoot: {
    flex: 1,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  lightboxCloseBtn: {
    position: "absolute",
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxCloseBtnPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.28)",
  },
  lightboxFrame: {
    width: "88%",
    maxWidth: 420,
    aspectRatio: 1,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.35)",
  },
  lightboxImage: {
    width: "100%",
    height: "100%",
  },
});
