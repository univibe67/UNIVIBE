import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { Colors, Fonts } from "../constants/theme";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Modal from "./ui/Modal";

export interface PublicChatUser {
  userId: string;
  name: string;
  profileImage?: string | null;
  isOrganizer?: boolean;
}

interface UserPublicProfileModalProps {
  user: PublicChatUser | null;
  onClose: () => void;
}

export default function UserPublicProfileModal({
  user,
  onClose,
}: UserPublicProfileModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      open={Boolean(user)}
      onClose={onClose}
      size="sm"
      title={user?.name || t("Student_Unknown")}
      footer={
        <Button variant="secondary" fullWidth onPress={onClose}>
          {t("Admin_Close")}
        </Button>
      }
    >
      {user ? (
        <View style={styles.container}>
          <Avatar
            name={user.name}
            src={user.profileImage}
            size={76}
          />
          <Text style={styles.name}>{user.name}</Text>
          <Badge tone={user.isOrganizer ? "brand" : "neutral"}>
            {user.isOrganizer
              ? t("Event_BadgeOrganizer")
              : t("Event_BadgeParticipant")}
          </Badge>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: 12,
    gap: 10,
  },
  name: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    fontWeight: "700",
    color: Colors.ink[900],
    textAlign: "center",
    marginTop: 4,
  },
});
