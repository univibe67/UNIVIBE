import {
  HttpTransportType,
  HubConnection,
  HubConnectionBuilder,
  LogLevel,
} from "@microsoft/signalr";
import type { EventMessageItem } from "../types/chat";
import { api, getHubBaseUrl } from "./api";
import { tokenService } from "./tokenService";
import { unwrap } from "./unwrap";

export type { EventMessageItem };

export function normalizeMessage(raw: any): EventMessageItem {
  return {
    id: String(raw?.id ?? raw?.Id ?? `${Date.now()}-${Math.random()}`),
    eventId: String(raw?.eventId ?? raw?.EventId ?? ""),
    userId: String(raw?.userId ?? raw?.UserId ?? ""),
    senderName: String(raw?.senderName ?? raw?.SenderName ?? "Katılımcı"),
    senderProfileImage:
      raw?.senderProfileImage ?? raw?.SenderProfileImage ?? null,
    content: String(raw?.content ?? raw?.Content ?? ""),
    createdAt: String(
      raw?.createdAt ?? raw?.CreatedAt ?? new Date().toISOString(),
    ),
  };
}

export function getEventChatHubUrl(): string {
  return `${getHubBaseUrl()}/hubs/event-chat`;
}

export async function getEventMessages(
  eventId: string,
  pageNumber = 1,
  pageSize = 50,
): Promise<EventMessageItem[]> {
  try {
    const res = await api.get(`/events/${eventId}/messages`, {
      params: { pageNumber, pageSize },
    });
    const data = unwrap<unknown>(res);
    if (Array.isArray(data)) {
      return data.map(normalizeMessage);
    }
    return [];
  } catch {
    return [];
  }
}

export async function sendEventMessageHttp(
  eventId: string,
  content: string,
): Promise<EventMessageItem> {
  const res = await api.post(`/events/${eventId}/messages`, {
    content: content.trim(),
  });
  const data = unwrap<unknown>(res);
  return normalizeMessage(data);
}

export function createEventChatConnection(): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(getEventChatHubUrl(), {
      accessTokenFactory: async () => (await tokenService.getAccessToken()) ?? "",
      transport: HttpTransportType.WebSockets | HttpTransportType.LongPolling,
    })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();
}
