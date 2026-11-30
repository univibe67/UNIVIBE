import type {
  EventCategoryItem,
  EventItem,
  EventStatistics,
  PaginatedResult,
} from "../types/event";
import { api } from "./api";
import { unwrap } from "./unwrap";

export type EventDto = EventItem;
export type EventCategoryDto = EventCategoryItem;
export type { PaginatedResult };

export interface CreateEventPayload {
  title: string;
  description?: string;
  eventDate: string;
  location: string;
  categoryId: string;
  minGrade?: number | null;
  maxGrade?: number | null;
  imageUri?: string | null;
}

const emptyResult = <T>(
  pageNumber: number,
  pageSize: number,
): PaginatedResult<T> => ({
  items: [],
  totalCount: 0,
  pageNumber,
  pageSize,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
});

export const eventService = {
  async getEvents(
    pageNumber = 1,
    pageSize = 50,
    onlyActive = true,
  ): Promise<PaginatedResult<EventItem>> {
    const res = await api.get("/events", {
      params: { pageNumber, pageSize, onlyActive },
    });
    const data = unwrap<PaginatedResult<EventItem> | EventItem[]>(res);

    if (Array.isArray(data)) {
      return {
        items: data,
        totalCount: data.length,
        pageNumber,
        pageSize,
        totalPages: 1,
        hasPreviousPage: false,
        hasNextPage: false,
      };
    }

    if (!data || typeof data !== "object" || !Array.isArray(data.items)) {
      return emptyResult<EventItem>(pageNumber, pageSize);
    }

    return data;
  },

  async getEventById(id: string): Promise<EventItem> {
    const res = await api.get(`/events/${id}`);
    return unwrap<EventItem>(res);
  },

  async getMyActiveEvent(): Promise<EventItem | null> {
    try {
      const res = await api.get("/events/active/me");
      const data = unwrap<EventItem | null>(res);
      return data && typeof data === "object" && data.id ? data : null;
    } catch {
      return null;
    }
  },

  async getMyJoinedEvents(): Promise<EventItem[]> {
    const res = await api.get("/events/joined/me");
    const data = unwrap<EventItem[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async createEvent(payload: CreateEventPayload): Promise<unknown> {
    const formData = new FormData();
    formData.append("Title", payload.title.trim());
    formData.append("Description", (payload.description ?? "").trim());
    formData.append("EventDate", payload.eventDate);
    formData.append("Location", payload.location.trim());
    formData.append("CategoryId", payload.categoryId);

    if (payload.minGrade !== undefined && payload.minGrade !== null) {
      formData.append("MinGrade", String(payload.minGrade));
    }
    if (payload.maxGrade !== undefined && payload.maxGrade !== null) {
      formData.append("MaxGrade", String(payload.maxGrade));
    }

    if (payload.imageUri) {
      const filename = payload.imageUri.split("/").pop() || "event_image.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const ext = match ? match[1].toLowerCase() : "jpeg";
      const mimeType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;

      formData.append("ImageFile", {
        uri: payload.imageUri,
        name: filename,
        type: mimeType,
      } as any);
    }

    return await api.post("/events", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  async cancelEvent(eventId: string, reason: string): Promise<unknown> {
    return await api.patch(`/events/${eventId}/cancel`, {
      reason: reason.trim(),
    });
  },

  async joinEvent(eventId: string): Promise<unknown> {
    return await api.post(`/events/${eventId}/attendees`);
  },

  async leaveEvent(eventId: string): Promise<unknown> {
    return await api.delete(`/events/${eventId}/attendees/me`);
  },

  async getCategories(): Promise<EventCategoryItem[]> {
    const res = await api.get("/event-categories");
    const data = unwrap<EventCategoryItem[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getStatistics(): Promise<EventStatistics> {
    const res = await api.get("/events/statistics");
    return unwrap<EventStatistics>(res);
  },
};
