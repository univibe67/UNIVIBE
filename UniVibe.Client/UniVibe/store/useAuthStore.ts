import { create } from "zustand";
import { api, setUnauthorizedHandler } from "../services/api";
import { tokenService } from "../services/tokenService";
import { unwrap } from "../services/unwrap";
import type { CurrentUser } from "../types/user";
import type { UserRole } from "../utils/userRole";

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  role: UserRole | null;
  userFirstName: string | null;
  userLastName: string | null;
  profile: CurrentUser | null;
  isLoading: boolean;
  login: (
    token: string,
    refreshToken?: string | null,
    firstName?: string | null,
    lastName?: string | null,
    role?: string | number,
  ) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  loadProfile: () => Promise<void>;
  patchProfile: (changes: Partial<CurrentUser>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => {
  setUnauthorizedHandler(() => {
    set({
      isAuthenticated: false,
      userId: null,
      role: null,
      userFirstName: null,
      userLastName: null,
      profile: null,
      isLoading: false,
    });
  });

  return {
    isAuthenticated: false,
    userId: null,
    role: null,
    userFirstName: null,
    userLastName: null,
    profile: null,
    isLoading: true,

    login: async (token, refreshToken, firstName, lastName, role) => {
      await tokenService.saveTokens(token, refreshToken, role);
      const userId = tokenService.getUserIdFromToken(token);
      const resolvedRole = await tokenService.getRole(token);
      set({
        isAuthenticated: true,
        userId,
        role: resolvedRole,
        userFirstName: firstName ?? null,
        userLastName: lastName ?? null,
      });
    },

    logout: async () => {
      await tokenService.clearTokens();
      set({
        isAuthenticated: false,
        userId: null,
        role: null,
        userFirstName: null,
        userLastName: null,
        profile: null,
      });
    },

    checkAuth: async () => {
      try {
        const hasSession = await tokenService.hasValidSession();
        if (hasSession) {
          const userId = await tokenService.getUserId();
          const role = await tokenService.getRole();
          set({
            isAuthenticated: true,
            userId,
            role,
            isLoading: false,
          });
        } else {
          await tokenService.clearTokens();
          set({
            isAuthenticated: false,
            userId: null,
            role: null,
            isLoading: false,
          });
        }
      } catch {
        set({
          isAuthenticated: false,
          userId: null,
          role: null,
          isLoading: false,
        });
      }
    },

    loadProfile: async () => {
      try {
        const profile = unwrap<CurrentUser>(await api.get("/users/profile/me"));
        if (profile) {
          set({
            profile,
            userFirstName: profile.firstName ?? get().userFirstName,
            userLastName: profile.lastName ?? get().userLastName,
          });
        }
      } catch {
        // Handled by api interceptor if 401/404
      }
    },

    patchProfile: (changes) => {
      const prev = get().profile;
      const next = prev ? { ...prev, ...changes } : changes;
      set({
        profile: next,
        userFirstName: next.firstName ?? get().userFirstName,
        userLastName: next.lastName ?? get().userLastName,
      });
    },
  };
});
