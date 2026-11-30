import type { EventItem } from "../types/event";

const eventCache = new Map<string, EventItem>();

export function cacheEvent(event: EventItem): void {
  if (!event?.id) return;
  const existing = eventCache.get(event.id);
  eventCache.set(event.id, existing ? { ...existing, ...event } : event);
}

export function getCachedEvent(id?: string): EventItem | null {
  if (!id) return null;
  return eventCache.get(id) ?? null;
}
