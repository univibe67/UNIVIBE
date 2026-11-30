import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Toast from "react-native-toast-message";
import { Colors, Fonts } from "../../constants/theme";
import { getErrorMessage } from "../../services/errorMessage";
import { userService } from "../../services/userService";
import { useAuthStore } from "../../store/useAuthStore";
import type { UserProfile } from "../../types/user";
import Alert from "../ui/Alert";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { Field, Input, Textarea } from "../ui/Field";
import IconTile from "../ui/IconTile";
import Modal from "../ui/Modal";

interface EditProfileModalProps {
  open: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function EditProfileModal({
  open,
  profile,
  onClose,
  onSaved,
}: EditProfileModalProps) {
  const { t } = useTranslation();
  const patchProfile = useAuthStore((state) => state.patchProfile);

  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [socialMediaLink, setSocialMediaLink] = useState(
    profile?.socialMediaLink ?? "",
  );
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(
    profile?.profilePictureUrl,
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setUploadingPhoto(true);
    try {
      const res = await userService.uploadProfilePicture(asset.uri);
      const rawUrl =
        typeof res === "string" ? res : res?.imageUrl || (res as any)?.data;
      if (rawUrl) {
        const nextUrl = `${rawUrl}?t=${Date.now()}`;
        setPhotoUrl(nextUrl);
        patchProfile({ profilePictureUrl: nextUrl });
      }
      Toast.show({ type: "success", text1: t("UI_PhotoUpdated") });
    } catch (err) {
      Toast.show({
        type: "error",
        text1: getErrorMessage(err) || t("Student_PhotoUploadError"),
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      await userService.updateProfile({
        username: username.trim(),
        bio: bio.trim(),
        socialMediaLink: socialMediaLink.trim(),
      });
      patchProfile({ username: username.trim() });
      Toast.show({ type: "success", text1: t("UI_ProfileUpdated") });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err) || t("Student_UpdateError"));
    } finally {
      setSaving(false);
    }
  };

  const displayName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ");

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!saving && !uploadingPhoto}
      title={t("Student_EditProfile")}
      icon={
        <IconTile>
          <Ionicons
            name="person-outline"
            size={20}
            color={Colors.brand[600]}
          />
        </IconTile>
      }
      footer={
        <View style={styles.footerRow}>
          <Button
            variant="secondary"
            onPress={onClose}
            disabled={saving}
            style={styles.footerBtn}
          >
            {t("Student_CancelBtn")}
          </Button>
          <Button
            onPress={submit}
            loading={saving}
            style={styles.footerBtn}
          >
            {saving ? t("Student_Saving") : t("Student_Save")}
          </Button>
        </View>
      }
    >
      <View style={styles.form}>
        <View style={styles.avatarRow}>
          <Avatar name={displayName} src={photoUrl} size={60} />
          <Pressable
            onPress={handlePickPhoto}
            disabled={uploadingPhoto}
            style={({ pressed }) => [
              styles.photoBtn,
              pressed && styles.photoBtnPressed,
            ]}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={Colors.brand[700]}
            />
            <Text style={styles.photoBtnText}>
              {uploadingPhoto
                ? t("Student_Saving")
                : t("Student_ChangeProfilePhoto")}
            </Text>
          </Pressable>
        </View>

        <Field
          label={t("Student_FieldUsername")}
          hint={t("Student_UsernameWarning")}
        >
          <Input
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={setUsername}
          />
        </Field>

        <Field
          label={t("Student_Bio")}
          counter={{ value: bio.length, max: 150 }}
        >
          <Textarea
            numberOfLines={3}
            maxLength={150}
            value={bio}
            onChangeText={setBio}
          />
        </Field>

        <Field label={t("Student_SocialMedia")}>
          <Input
            keyboardType="url"
            autoCapitalize="none"
            placeholder="https://"
            value={socialMediaLink}
            onChangeText={setSocialMediaLink}
          />
        </Field>

        {error ? <Alert>{error}</Alert> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  photoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.brand[50],
    borderWidth: 1,
    borderColor: Colors.brand[100],
  },
  photoBtnPressed: {
    opacity: 0.75,
  },
  photoBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.brand[700],
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
