import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { router } from "expo-router";
import { Platform } from "react-native";
import { getErrorMessage } from "./errorMessage";
import i18n from "./i18n";
import { setTokensSavedListener, tokenService } from "./tokenService";

function resolveApiBaseUrl(): string {
  const rawApiUrl = (
    process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api"
  ).replace(/\/+$/, "");

  const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(
    rawApiUrl,
  );
  if (!isLocalhost) {
    return rawApiUrl;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ??
    (Constants as any).manifest?.debuggerHost;

  if (typeof hostUri === "string" && hostUri.trim()) {
    const devHost = hostUri.split(":")[0]?.trim();
    const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(devHost || "");
    if (isIpv4 && devHost !== "127.0.0.1" && devHost !== "0.0.0.0") {
      return rawApiUrl.replace(
        /^(https?:\/\/)(localhost|127\.0\.0\.1)/i,
        `$1${devHost}`,
      );
    }
  }

  if (Platform.OS === "android") {
    return rawApiUrl.replace(
      /^(https?:\/\/)(localhost|127\.0\.0\.1)/i,
      "$110.0.2.2",
    );
  }

  return rawApiUrl;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getHubBaseUrl(): string {
  return API_BASE_URL.replace(/\/api\/?$/i, "");
}

export type UserFacingError = Error & { userMessage?: string };

export interface UnwrappedAxiosInstance extends Omit<AxiosInstance, "get" | "post" | "put" | "patch" | "delete" | "request"> {
  <T = any>(config: AxiosRequestConfig): Promise<T>;
  request<T = any>(config: AxiosRequestConfig): Promise<T>;
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  put<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  patch<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
}) as unknown as UnwrappedAxiosInstance;

let refreshPromise: Promise<string> | null = null;
let refreshFailed = false;
let isRedirecting = false;
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function resetRefreshState() {
  refreshFailed = false;
  refreshPromise = null;
  isRedirecting = false;
}

setTokensSavedListener(resetRefreshState);

async function redirectToLogin() {
  if (isRedirecting) return;
  isRedirecting = true;
  await tokenService.clearTokens();
  unauthorizedHandler?.();
  try {
    router.replace("/(auth)/login");
  } catch {
    // Router may not be mounted yet
  }
}

export async function requestTokenRefresh(): Promise<string> {
  if (refreshFailed) {
    await redirectToLogin();
    return Promise.reject(new Error("Refresh token session expired"));
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = await tokenService.getRefreshToken();
  const expiredToken = await tokenService.getAccessToken();

  if (
    !refreshToken ||
    refreshToken === "undefined" ||
    refreshToken === "null" ||
    !refreshToken.trim()
  ) {
    refreshFailed = true;
    await redirectToLogin();
    return Promise.reject(new Error("No refresh token available"));
  }

  refreshPromise = (async () => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/auth/tokens/refresh`,
        {
          token: expiredToken || "",
          refreshToken: refreshToken.trim(),
        },
        {
          headers: {
            "Content-Type": "application/json",
            "Accept-Language": (i18n.language || "tr").startsWith("en")
              ? "en-US"
              : "tr-TR",
          },
          timeout: 4000,
        },
      );

      const responseData = response?.data;
      const data = responseData?.data || responseData;
      const newAccessToken = data?.token || data?.accessToken;
      const newRefreshToken = data?.refreshToken;
      const role = data?.role;

      if (!newAccessToken || !newRefreshToken) {
        throw new Error("Invalid token refresh payload");
      }

      refreshFailed = false;
      await tokenService.saveTokens(newAccessToken, newRefreshToken, role);
      return newAccessToken;
    } catch (err) {
      refreshFailed = true;
      await redirectToLogin();
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

api.interceptors.request.use(
  async (config) => {
    const url = (config.url || "").toLowerCase();
    const isAuthEndpoint = url.includes("auth/");

    if (config.headers) {
      const currentLang = (i18n.language || "tr").startsWith("en")
        ? "en-US"
        : "tr-TR";
      config.headers["Accept-Language"] = currentLang;
    }

    if (isAuthEndpoint) {
      return config;
    }

    let token = await tokenService.getAccessToken();
    const refreshToken = await tokenService.getRefreshToken();

    if (token && tokenService.isTokenExpired(token, 30)) {
      if (refreshToken && refreshToken.trim().length > 0) {
        try {
          token = await requestTokenRefresh();
        } catch {
          token = null;
        }
      } else {
        await tokenService.clearTokens();
        token = null;
      }
    }

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response: any) => {
    const apiResponse = response.data;
    const requestUrl = (response.config?.url || "").toLowerCase();

    if (
      apiResponse &&
      typeof apiResponse === "object" &&
      "isSuccessful" in apiResponse
    ) {
      if (apiResponse.isSuccessful === false) {
        if (requestUrl.includes("/users/profile/me")) {
          void redirectToLogin();
        }

        const userMessage = getErrorMessage({
          response: { data: apiResponse },
        });
        const error: UserFacingError = new Error(userMessage);
        error.userMessage = userMessage;
        error.message = userMessage;
        return Promise.reject(error);
      }
      return apiResponse.data !== null ? apiResponse.data : apiResponse;
    }

    return apiResponse;
  },
  async (error: any) => {
    const originalRequest = error.config;
    const originalUrl = (originalRequest?.url || "").toLowerCase();
    const isAuthEndpoint = originalUrl.includes("auth/");
    const status = error.response?.status;

    if (
      originalUrl.includes("/users/profile/me") &&
      (status === 404 || status === 403 || status === 401)
    ) {
      await redirectToLogin();
      return Promise.reject(error);
    }

    if (status === 401 && !isAuthEndpoint) {
      const skipRedirect =
        Boolean(originalRequest?.headers?.["X-Skip-Auth-Redirect"]) ||
        Boolean(originalRequest?.headers?.["x-skip-auth-redirect"]);

      if (skipRedirect) {
        const userMessage = getErrorMessage(error);
        const enrichedError: UserFacingError =
          error instanceof Error ? error : new Error(userMessage);
        enrichedError.userMessage = userMessage;
        enrichedError.message = userMessage;
        return Promise.reject(enrichedError);
      }

      if (originalRequest._retry) {
        await redirectToLogin();
        return Promise.reject(new Error("Unauthorized request after retry"));
      }

      originalRequest._retry = true;

      try {
        const newAccessToken = await requestTokenRefresh();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        await redirectToLogin();
        return Promise.reject(new Error(getErrorMessage(refreshError)));
      }
    }

    const userMessage = getErrorMessage(error);
    const enrichedError: UserFacingError =
      error instanceof Error ? error : new Error(userMessage);
    enrichedError.userMessage = userMessage;
    enrichedError.message = userMessage;
    return Promise.reject(enrichedError);
  },
);
