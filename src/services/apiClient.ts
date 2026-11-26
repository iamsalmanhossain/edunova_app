import { ApiResponse } from '../types';
import { secureStorage } from './secureStorage';

export const RENDER_FALLBACK_URL = 'https://edunova-backend-tu1r.onrender.com/api/v1';
const rawBaseUrl = (process.env.EXPO_PUBLIC_API_URL || RENDER_FALLBACK_URL).replace(/\/+$/, '');
export const API_BASE_URL = rawBaseUrl.endsWith('/api') ? `${rawBaseUrl}/v1` : rawBaseUrl;

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  retryCount?: number;
  timeout?: number;
}

export interface ApiClientError extends Error {
  status?: number;
  data?: unknown;
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export const setSessionExpiredCallback = (cb: () => void) => {
  onSessionExpired = cb;
};

function makeUrl(endpoint: string, base: string = API_BASE_URL): string {
  if (endpoint.startsWith('http')) return endpoint;
  const cleanBase = base.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${cleanBase}${cleanEndpoint}`;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) {
    await secureStorage.clearAllTokens();
    return null;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const response = await fetch(makeUrl('/auth/refresh'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await secureStorage.clearAllTokens();
        if (typeof onSessionExpired === 'function') onSessionExpired();
        return null;
      }

      const result = await response.json();
      const payload = result?.data || result;
      const newAccessToken: string | undefined = payload?.accessToken || payload?.token;
      const newRefreshToken: string | undefined = payload?.refreshToken;
      const refreshedUser = payload?.user;

      if (newAccessToken) {
        await secureStorage.setAccessToken(newAccessToken);
        if (newRefreshToken) {
          await secureStorage.setRefreshToken(newRefreshToken);
        }
        if (refreshedUser) {
          await secureStorage.setUser(refreshedUser);
        }
        return newAccessToken;
      }

      await secureStorage.clearAllTokens();
      if (typeof onSessionExpired === 'function') onSessionExpired();
      return null;
    } catch {
      // Do not wipe tokens on transient network errors; keep user session intact
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      (Array.isArray(data?.message) ? data.message.join(', ') : data?.message) ||
      `Request failed with status ${response.status}`;

    const error = new Error(errorMessage) as ApiClientError;
    error.status = response.status;
    error.data = data;
    throw error;
  }

  if (data && typeof data === 'object') {
    if ('data' in data && 'success' in data) {
      return data as ApiResponse<T>;
    }
    return {
      success: true,
      statusCode: response.status,
      data: data as T,
    };
  }

  return {
    success: true,
    statusCode: response.status,
    data: data as T,
  };
}

export async function fetchClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
// step 1/2
