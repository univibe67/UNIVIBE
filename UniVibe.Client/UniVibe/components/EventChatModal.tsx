import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { Colors, Fonts } from "../constants/theme";
import type { EventItem } from "../types/event";
import EventCommentsChat from "./EventCommentsChat";
import IconTile from "./ui/IconTile";
import Modal from "./ui/Modal";

interface EventChatModalProps {
  event: EventItem | null;
  onClose: () => void;
}

export default function EventChatModal({ event, onClose }: EventChatModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      open={Boolean(event)}
      size="lg"
      scrollable={false}
      onClose={onClose}
      title={
        event ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: Fonts.displayBold,
              fontSize: 18,
              fontWeight: "700",
              color: Colors.ink[900],
            }}
          >
            {event.title}
          </Text>
        ) : undefined
      }
      description={t("Event_CommentsModalSubtitle")}
      icon={
        <IconTile>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={20}
            color={Colors.brand[600]}
          />
        </IconTile>
      }
    >
      {event ? (
        <EventCommentsChat
          eventId={event.id}
          event={event}
          isJoined={event.isJoined}
          isCreator={event.isCreator}
          creatorId={
            event.creatorId ??
            event.createdById ??
            event.organizerId ??
            event.userId
          }
        />
      ) : null}
    </Modal>
  );
}
