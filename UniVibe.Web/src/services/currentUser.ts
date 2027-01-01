import { useSyncExternalStore } from "react";
import { api } from "./api";
import { unwrap } from "./unwrap";

export interface CurrentUser {
  firstName?: string;
  lastName?: string;
  username?: string;
  profilePictureUrl?: string;
}

let user: CurrentUser | null = null;
let loadPromise: Promise<CurrentUser | null> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export const currentUser = {
  load: (options?: { force?: boolean }): Promise<CurrentUser | null> => {
    if (loadPromise && !options?.force) {
      return loadPromise;
    }

    const activeToken = Symbol("current-user-load");
    let currentToken: symbol | null = activeToken;

    const request = (async () => {
      try {
        user = unwrap<CurrentUser>(await api.get("/users/profile/me")) ?? null;
        emit();
        return user;
      } catch (error) {
        console.error("Kullanıcı bilgisi alınamadı:", error);
        return user;
      } finally {
        if (currentToken === activeToken) {
          loadPromise = null;
        }
        currentToken = null;
      }
    })();

    loadPromise = request;
    return request;
  },
  patch: (changes: Partial<CurrentUser>) => {
    user = user ? { ...user, ...changes } : changes;
    emit();
  },
  clear: () => {
    user = null;
    loadPromise = null;
    emit();
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCurrentUser(): CurrentUser | null {
  return useSyncExternalStore(subscribe, () => user);
}

export function displayNameOf(value: CurrentUser | null): string {
  return [value?.firstName, value?.lastName].filter(Boolean).join(" ");
}