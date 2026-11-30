import { api } from "./api";
import { tokenService } from "./tokenService";
import { unwrap } from "./unwrap";
import type { EventParticipant, PublicUserProfile } from "../types/user";

export async function getPublicProfileByUsername(
  username: string,
): Promise<PublicUserProfile> {
  const res = await api.get(`/users/profile/${encodeURIComponent(username)}`);
  return unwrap<PublicUserProfile>(res);
}

export async function getPublicProfileByUserId(
  userId: string,
  eventId?: string,
): Promise<PublicUserProfile> {
  const myId = tokenService.getUserId();
  if (myId && userId.toLowerCase() === myId.toLowerCase()) {
    const meRes = await api.get("/users/profile/me");
    const me = unwrap<{ username?: string | null }>(meRes);
    if (me?.username) {
      return getPublicProfileByUsername(me.username);
    }
  }

  if (eventId) {
    const res = await api.get(`/events/${eventId}/participants`);
    const participants = unwrap<EventParticipant[]>(res);
    if (Array.isArray(participants)) {
      const match = participants.find(
        (p) => p.id?.toLowerCase() === userId.toLowerCase(),
      );
      if (match?.username) {
        return getPublicProfileByUsername(match.username);
      }
    }
  }

  throw new Error("PROFILE_UNAVAILABLE");
}
