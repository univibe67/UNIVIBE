import { Ionicons } from "@expo/vector-icons";
import {
  HubConnection,
  HubConnectionState,
} from "@microsoft/signalr";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors, Fonts, Radii } from "../constants/theme";
import { getErrorMessage } from "../services/errorMessage";
import {
  createEventChatConnection,
  getEventMessages,
  normalizeMessage,
  sendEventMessageHttp,
  type EventMessageItem,
} from "../services/eventChatService";
import i18nInstance from "../services/i18n";
import { useAuthStore } from "../store/useAuthStore";
import type { EventItem } from "../types/event";
import UserPublicProfileModal, {
  type PublicChatUser,
} from "./UserPublicProfileModal";
import Alert from "./ui/Alert";
import Avatar from "./ui/Avatar";
import Button from "./ui/Button";

interface EventCommentsChatProps {
  eventId: string;
  event?: EventItem;
  isJoined?: boolean;
  isCreator?: boolean;
  creatorId?: string;
  listHeight?: number;
  nestedInScrollView?: boolean;
}

function formatMessageTime(dateString: string, currentLang = "tr"): string {
  try {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const locale = currentLang.startsWith("en") ? "en-US" : "tr-TR";
    const timeStr = d.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isToday) return timeStr;

    const dateStr = d.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
    });
    return `${dateStr}, ${timeStr}`;
  } catch {
    return "";
  }
}

export default function EventCommentsChat({
  eventId,
  event,
  isJoined,
  isCreator,
  creatorId,
  listHeight = 320,
  nestedInScrollView = false,
}: EventCommentsChatProps) {
  const { t, i18n } = useTranslation();
  const currentUserId = useAuthStore((state) => state.userId);

  const [messages, setMessages] = useState<EventMessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(
    Boolean(eventId && (isJoined || isCreator)),
  );
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<PublicChatUser | null>(null);

  const connectionRef = useRef<HubConnection | null>(null);
  const listRef = useRef<FlatList<EventMessageItem> | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);

  const effectiveCreatorId =
    creatorId ??
    event?.creatorId ??
    event?.createdById ??
    event?.organizerId ??
    event?.userId ??
    (isCreator && currentUserId ? currentUserId : undefined);

  const isJoinedUser = Boolean(isJoined);
  const isCreatorUser = Boolean(
    isCreator ||
      (creatorId &&
        currentUserId &&
        creatorId.toLowerCase() === currentUserId.toLowerCase()),
  );

  const canAccessChat = isJoinedUser || isCreatorUser;
  const canPostMessage = isJoinedUser || isCreatorUser;

  useEffect(() => {
    if (!eventId || !canAccessChat) {
      return;
    }

    let isMounted = true;

    getEventMessages(eventId, 1, 50)
      .then((data) => {
        if (!isMounted) return;
        const sorted = [...data].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
        setMessages(sorted);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [eventId, canAccessChat]);

  useEffect(() => {
    if (!eventId || !canAccessChat) return;

    let isDisposed = false;
    const connection = createEventChatConnection();
    connectionRef.current = connection;

    connection.on("ReceiveMessage", (rawMessage: any) => {
      if (isDisposed) return;
      const normalizedMsg = normalizeMessage(rawMessage);
      if (!normalizedMsg.eventId) normalizedMsg.eventId = eventId;

      setMessages((prev) => {
        if (prev.some((m) => m.id === normalizedMsg.id)) return prev;
        return [...prev, normalizedMsg];
      });
    });

    connection.on("OnError", (errorMessage: string) => {
      if (isDisposed) return;
      const errLower = (errorMessage || "").toLowerCase();
      if (
        errLower.includes("accessdenied") ||
        errLower.includes("forbidden") ||
        errLower.includes("yetki")
      ) {
        return;
      }
      setChatError(errorMessage || i18nInstance.t("UI_ChatError"));
      setTimeout(() => setChatError(null), 6000);
    });

    const connectHub = async () => {
      if (isDisposed) return;
      try {
        if (connection.state === HubConnectionState.Disconnected) {
          await connection.start();
        }
        if (!isDisposed && connection.state === HubConnectionState.Connected) {
          await connection.invoke("JoinEventGroup", eventId);
        }
      } catch {
        // Fallback to HTTP sending if SignalR fails to negotiate
      }
    };

    void connectHub();

    return () => {
      isDisposed = true;
      if (connectionRef.current === connection) {
        connectionRef.current = null;
      }
      try {
        if (connection.state === HubConnectionState.Connected) {
          connection.invoke("LeaveEventGroup", eventId).catch(() => {});
        }
      } catch {
        // ignore
      }
      connection.stop().catch(() => {});
    };
  }, [eventId, canAccessChat]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 80);
    }
  }, [messages.length]);

  const handleSendMessage = async () => {
    const trimmed = content.trim();
    if (!trimmed || isSending || !canPostMessage) return;

    setIsSending(true);
    setChatError(null);

    try {
      const conn = connectionRef.current;
      if (conn && conn.state === HubConnectionState.Connected) {
        await conn.invoke("SendMessage", eventId, trimmed);
        setContent("");
      } else {
        const sent = await sendEventMessageHttp(eventId, trimmed);
        setMessages((prev) =>
          prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
        );
        setContent("");
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      const msgLower = (msg || "").toLowerCase();
      if (!msgLower.includes("accessdenied") && !msgLower.includes("yetki")) {
        setChatError(msg || t("UI_ChatSendError"));
        setTimeout(() => setChatError(null), 6000);
      }
    } finally {
      setIsSending(false);
    }
  };

  const visibleError =
    chatError &&
    !chatError.toLowerCase().includes("accessdenied") &&
    !chatError.toLowerCase().includes("yetki")
      ? chatError
      : null;

  const renderMessageItem = (msg: EventMessageItem) => {
    const isMe = Boolean(
      currentUserId &&
        msg.userId &&
        msg.userId.toLowerCase() === currentUserId.toLowerCase(),
    );
    const isOrganizer = Boolean(
      effectiveCreatorId &&
        msg.userId &&
        msg.userId.toLowerCase() === effectiveCreatorId.toLowerCase(),
    );

    const openProfile = () =>
      setSelectedUser({
        userId: msg.userId,
        name: msg.senderName,
        profileImage: msg.senderProfileImage,
        isOrganizer,
      });

    return (
      <View
        style={[
          styles.msgRow,
          isMe ? styles.msgRowMe : styles.msgRowOther,
        ]}
      >
        <Pressable onPress={openProfile}>
          <Avatar
            name={msg.senderName}
            src={msg.senderProfileImage}
            size={32}
          />
        </Pressable>

        <View
          style={[
            styles.msgCol,
            isMe ? styles.msgColMe : styles.msgColOther,
          ]}
        >
          <View style={[styles.msgMeta, isMe && styles.msgMetaMe]}>
            <Pressable onPress={openProfile}>
              <Text style={styles.senderName}>{msg.senderName}</Text>
            </Pressable>
            {isOrganizer ? (
              <View style={styles.orgBadge}>
                <Text style={styles.orgBadgeText}>
                  {t("Event_BadgeOrganizer")}
                </Text>
              </View>
            ) : null}
            <Text style={styles.timeText}>
              {formatMessageTime(msg.createdAt, i18n.language)}
            </Text>
          </View>

          <View
            style={[
              styles.bubble,
              isMe ? styles.bubbleMe : styles.bubbleOther,
            ]}
          >
            <Text
              style={[
                styles.bubbleText,
                isMe ? styles.bubbleTextMe : styles.bubbleTextOther,
              ]}
            >
              {msg.content}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      {visibleError ? <Alert>{visibleError}</Alert> : null}

      <View style={[styles.chatBox, { height: listHeight }]}>
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="small" color={Colors.brand[600]} />
            <Text style={styles.stateText}>{t("Event_ChatLoading")}</Text>
          </View>
        ) : messages.length === 0 ? (
          <View style={styles.centerState}>
            <Ionicons
              name="chatbubbles-outline"
              size={28}
              color={Colors.ink[400]}
            />
            <Text style={styles.stateText}>
              {canPostMessage
                ? t("Event_NoCommentsYet")
                : t("Event_ChatJoinRequired")}
            </Text>
          </View>
        ) : nestedInScrollView ? (
          <ScrollView
            ref={scrollRef}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() =>
              scrollRef.current?.scrollToEnd({ animated: false })
            }
          >
            {messages.map((msg) => (
              <React.Fragment key={msg.id}>
                {renderMessageItem(msg)}
              </React.Fragment>
            ))}
          </ScrollView>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            renderItem={({ item }) => renderMessageItem(item)}
          />
        )}
      </View>

      {canPostMessage ? (
        <View style={styles.composerRow}>
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder={t("Event_ChatPlaceholder")}
            placeholderTextColor={Colors.ink[400]}
            editable={!isSending}
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={handleSendMessage}
            style={styles.input}
          />
          <Button
            size="icon"
            disabled={!content.trim()}
            loading={isSending}
            onPress={handleSendMessage}
            accessibilityLabel={t("Event_ChatSend")}
          >
            {!isSending ? (
              <Ionicons name="send" size={17} color={Colors.white} />
            ) : null}
          </Button>
        </View>
      ) : (
        <View style={styles.lockedBanner}>
          <Ionicons name="lock-closed-outline" size={15} color={Colors.ink[600]} />
          <Text style={styles.lockedText}>{t("Event_ChatJoinRequired")}</Text>
        </View>
      )}

      <UserPublicProfileModal
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  chatBox: {
    borderRadius: Radii.md,
    backgroundColor: Colors.ink[50],
    borderWidth: 1,
    borderColor: Colors.ink[200],
    overflow: "hidden",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 8,
  },
  stateText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.ink[500],
    textAlign: "center",
  },
  listContent: {
    padding: 14,
    gap: 14,
  },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  msgRowMe: {
    flexDirection: "row-reverse",
  },
  msgRowOther: {
    flexDirection: "row",
  },
  msgCol: {
    maxWidth: "78%",
  },
  msgColMe: {
    alignItems: "flex-end",
  },
  msgColOther: {
    alignItems: "flex-start",
  },
  msgMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  msgMetaMe: {
    justifyContent: "flex-end",
  },
  senderName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.ink[800],
  },
  orgBadge: {
    backgroundColor: Colors.brand[100],
    borderRadius: Radii.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  orgBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    fontWeight: "600",
    color: Colors.brand[800],
  },
  timeText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink[500],
  },
  bubble: {
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  bubbleMe: {
    backgroundColor: Colors.brand[600],
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextMe: {
    color: Colors.white,
  },
  bubbleTextOther: {
    color: Colors.ink[800],
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[900],
    ...Platform.select({
      web: {
        outlineStyle: "none",
        outlineWidth: 0,
      } as any,
    }),
  },
  lockedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radii.md,
    backgroundColor: Colors.ink[100],
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lockedText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    fontWeight: "500",
    color: Colors.ink[600],
    flexShrink: 1,
  },
});
