import * as SecureStore from "expo-secure-store";
import { normalizeRole, type UserRole } from "../utils/userRole";

const ACCESS_TOKEN_KEY = "univibe_access_token";
const REFRESH_TOKEN_KEY = "univibe_refresh_token";
const USER_ROLE_KEY = "univibe_user_role";

type TokenClaims = Record<string, unknown>;

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (base64.length % 4)) % 4;
  const padded = base64 + "=".repeat(pad);

  if (typeof globalThis.atob === "function") {
    const binary = globalThis.atob(padded);
    try {
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    } catch {
      return binary;
    }
  }

  const clean = padded.replace(/=+$/, "");
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = BASE64_CHARS.indexOf(clean[i]);
    const c2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c3 = i + 2 < clean.length ? BASE64_CHARS.indexOf(clean[i + 2]) : -1;
    const c4 = i + 3 < clean.length ? BASE64_CHARS.indexOf(clean[i + 3]) : -1;
    if (c1 < 0 || c2 < 0) break;

    bytes.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) {
      bytes.push(((c2 & 15) << 4) | (c3 >> 2));
    }
    if (c4 >= 0) {
      bytes.push(((c3 & 3) << 6) | c4);
    }
  }

  try {
    return new TextDecoder().decode(new Uint8Array(bytes));
  } catch {
    return String.fromCharCode(...bytes);
  }
}

function decodeToken(token: string): TokenClaims | null {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;
    const decoded = decodeBase64Url(parts[1]);
    return JSON.parse(decoded) as TokenClaims;
  } catch {
    return null;
  }
}

function getRoleFromClaims(claims: TokenClaims | null): UserRole | null {
  if (!claims || typeof claims !== "object") return null;

  const direct =
    claims.role ??
    claims.Role ??
    claims.roles ??
    claims.Roles ??
    claims["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ??
    claims["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role"];

  if (Array.isArray(direct)) {
    for (const item of direct) {
      if (typeof item === "string" || typeof item === "number") {
        const norm = normalizeRole(item);
        if (norm) return norm;
      }
    }
  } else if (typeof direct === "string" || typeof direct === "number") {
    const norm = normalizeRole(direct);
    if (norm) return norm;
  }

  for (const [key, val] of Object.entries(claims)) {
    const lowerKey = key.toLowerCase();
    if (lowerKey === "role" || lowerKey.endsWith("/role") || lowerKey.endsWith("role")) {
      if (typeof val === "string" || typeof val === "number") {
        const norm = normalizeRole(val);
        if (norm) return norm;
      }
      if (Array.isArray(val)) {
        for (const item of val) {
          if (typeof item === "string" || typeof item === "number") {
            const norm = normalizeRole(item);
            if (norm) return norm;
          }
        }
      }
    }
  }

  return null;
}

async function readStorage(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage write error
  }
}

async function deleteStorage(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore storage delete error
  }
}

function sanitizeToken(value: string | null): string | null {
  return value && value !== "undefined" && value !== "null" && value.trim().length > 0
    ? value.trim()
    : null;
}

let onTokensSaved: (() => void) | null = null;
export function setTokensSavedListener(listener: () => void) {
  onTokensSaved = listener;
}

export const tokenService = {
  getAccessToken: async (): Promise<string | null> => {
    return sanitizeToken(await readStorage(ACCESS_TOKEN_KEY));
  },

  getRefreshToken: async (): Promise<string | null> => {
    return sanitizeToken(await readStorage(REFRESH_TOKEN_KEY));
  },

  isTokenExpired: (token?: string | null, skewSeconds = 30): boolean => {
    if (!token || token === "undefined" || token === "null" || !token.trim()) {
      return true;
    }
    const claims = decodeToken(token);
    if (!claims || claims.exp === undefined || claims.exp === null) {
      return true;
    }
    const expNum = typeof claims.exp === "number" ? claims.exp : Number(claims.exp);
    if (!expNum || Number.isNaN(expNum)) {
      return true;
    }
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return expNum <= nowInSeconds + skewSeconds;
  },

  hasValidSession: async (): Promise<boolean> => {
    const accessToken = await tokenService.getAccessToken();
    const refreshToken = await tokenService.getRefreshToken();
    const hasValidAccess = Boolean(
      accessToken && !tokenService.isTokenExpired(accessToken, 0),
    );
    const hasValidRefresh = Boolean(refreshToken && refreshToken.trim().length > 0);
    return hasValidAccess || hasValidRefresh;
  },

  getUserIdFromToken: (token?: string | null): string | null => {
    if (!token) return null;
    const claims = decodeToken(token);
    if (!claims) return null;
    const id =
      claims["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ||
      claims["nameid"] ||
      claims["sub"] ||
      claims["id"] ||
      claims["UserId"] ||
      claims["userId"];
    return typeof id === "string" ? id : null;
  },

  getUserId: async (): Promise<string | null> => {
    const token = await tokenService.getAccessToken();
    return tokenService.getUserIdFromToken(token);
  },

  getRole: async (token?: string | null): Promise<UserRole | null> => {
    const currentToken = token ?? (await tokenService.getAccessToken()) ?? "";
    if (currentToken) {
      const roleFromClaims = getRoleFromClaims(decodeToken(currentToken));
      if (roleFromClaims) return roleFromClaims;
    }
    const storedRole = await readStorage(USER_ROLE_KEY);
    if (storedRole && storedRole !== "undefined" && storedRole !== "null") {
      const norm = normalizeRole(storedRole);
      if (norm) return norm;
    }
    return null;
  },

  saveTokens: async (
    accessToken: string,
    refreshToken?: string | null,
    role?: string | number,
  ): Promise<void> => {
    if (
      accessToken &&
      typeof accessToken === "string" &&
      accessToken !== "undefined" &&
      accessToken !== "null"
    ) {
      await writeStorage(ACCESS_TOKEN_KEY, accessToken.trim());
    }
    if (
      refreshToken &&
      typeof refreshToken === "string" &&
      refreshToken !== "undefined" &&
      refreshToken !== "null"
    ) {
      await writeStorage(REFRESH_TOKEN_KEY, refreshToken.trim());
    }
    if (role !== undefined && role !== null) {
      const norm = normalizeRole(role);
      if (norm) {
        await writeStorage(USER_ROLE_KEY, norm);
        onTokensSaved?.();
        return;
      }
    }
    const extracted = getRoleFromClaims(decodeToken(accessToken));
    if (extracted) {
      await writeStorage(USER_ROLE_KEY, extracted);
    }
    onTokensSaved?.();
  },

  clearTokens: async (): Promise<void> => {
    await deleteStorage(ACCESS_TOKEN_KEY);
    await deleteStorage(REFRESH_TOKEN_KEY);
    await deleteStorage(USER_ROLE_KEY);
  },
};
