export interface FilterableEvent {
  id?: string;
  title?: string;
  eventDate?: string;
  status?: string | number | null;
  isActive?: boolean;
  isDeleted?: boolean;
}

export function isEventApproved(status?: string | number | null): boolean {
  if (status === null || status === undefined) return false;
  if (status === 2) return true;

  const s = String(status).trim().toLowerCase();
  return (
    s === "2" ||
    s === "approved" ||
    s === "onaylandi" ||
    s === "onaylandı" ||
    s === "active" ||
    s === "aktif"
  );
}

export function isEventInFuture(eventDate?: string | null): boolean {
  if (!eventDate) return false;
  const eventTime = new Date(eventDate).getTime();
  if (Number.isNaN(eventTime)) return false;
  return eventTime > Date.now();
}

export function isEventActiveAndJoinable(
  event?: FilterableEvent | null,
): boolean {
  if (!event) return false;
  if (event.isDeleted) return false;
  if (event.isActive === false) return false;

  const rawStatus = event.status;
  const statusStr = String(rawStatus ?? "").trim().toLowerCase();

  if (
    rawStatus === 1 ||
    rawStatus === 3 ||
    rawStatus === 4 ||
    rawStatus === 5 ||
    statusStr === "pending" ||
    statusStr === "bekliyor" ||
    statusStr === "onay bekliyor" ||
    statusStr === "rejected" ||
    statusStr === "reddedildi" ||
    statusStr === "cancelled" ||
    statusStr === "canceled" ||
    statusStr === "iptal" ||
    statusStr === "iptal edildi" ||
    statusStr === "draft" ||
    statusStr === "taslak" ||
    statusStr === "completed" ||
    statusStr === "tamamlandi" ||
    statusStr === "tamamlandı"
  ) {
    return false;
  }

  if (!isEventApproved(rawStatus)) return false;
  if (!isEventInFuture(event.eventDate)) return false;

  return true;
}
