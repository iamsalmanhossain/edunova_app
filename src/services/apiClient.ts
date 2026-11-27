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

function sanitizeErrorMessage(raw: string, status: number): string {
  const trimmed = raw.trim();
  if (
    status === 404 &&
    (/^Cannot\s+(GET|POST|PUT|PATCH|DELETE)\s+\//i.test(trimmed) || trimmed === 'Not Found')
  ) {
    return 'This action is currently unavailable on the server. Please try again later.';
  }
  if (/^Cannot\s+(GET|POST|PUT|PATCH|DELETE)\s+\//i.test(trimmed)) {
    return 'Unable to complete this request right now. Please try again later.';
  }
  if (status >= 500) {
    return 'Something went wrong on the server. Please try again in a moment.';
  }
  const cleaned = trimmed
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\/api(?:\/v\d+)?\/[^\s)]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || `Request failed (${status}). Please try again.`;
}

async function parseResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const rawMessage =
      (Array.isArray(data?.message) ? data.message.join(', ') : data?.message) ||
      `Request failed with status ${response.status}`;

    const errorMessage = sanitizeErrorMessage(String(rawMessage), response.status);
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
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  if (!options.skipAuth) {
    const token = await secureStorage.getAccessToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const targetUrl = makeUrl(endpoint);
  const timeoutMs = options.timeout ?? 20000;

  let controller: AbortController | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let signal = options.signal;

  if (!signal && typeof AbortController !== 'undefined') {
    controller = new AbortController();
    signal = controller.signal;
    timeoutId = setTimeout(() => controller?.abort(), timeoutMs);
  }

  try {
    const response = await fetch(targetUrl, {
      ...options,
      headers,
      signal,
    });

    if (
      response.status === 401 &&
      !options.skipAuth &&
      (options.retryCount || 0) < 1 &&
      !endpoint.includes('/auth/refresh') &&
      !endpoint.includes('/auth/login') &&
      !endpoint.includes('/auth/logout') &&
      !endpoint.includes('/auth/administrator/login')
    ) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        headers.set('Authorization', `Bearer ${newToken}`);
        return fetchClient<T>(endpoint, {
          ...options,
          headers,
          retryCount: (options.retryCount || 0) + 1,
        });
      }
    }

    return await parseResponse<T>(response);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    fetchClient<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetchClient<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetchClient<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetchClient<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),

  getBlob: async (endpoint: string, options?: RequestOptions): Promise<Blob> => {
    const headers = new Headers(options?.headers || {});
    if (!options?.skipAuth && !headers.has('Authorization')) {
      const token = await secureStorage.getAccessToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }

    const url = makeUrl(endpoint);
    const res = await fetch(url, { ...options, headers, method: 'GET' });

    if (res.status === 401 && !options?.skipAuth && (options?.retryCount || 0) < 1) {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) {
        return apiClient.getBlob(endpoint, {
          ...options,
          retryCount: (options?.retryCount || 0) + 1,
        });
      }
    }

    if (res.status === 204) {
      throw new Error('The requested report has no content available (Status 204).');
    }

    if (!res.ok) {
      let serverMsg = `Download failed with status ${res.status}`;
      try {
        const errorJson = await res.json();
        if (errorJson?.message) {
          serverMsg = Array.isArray(errorJson.message)
            ? errorJson.message.join(', ')
            : errorJson.message;
        }
      } catch {
        // non-JSON
      }
      throw new Error(serverMsg);
    }

    const blob = await res.blob();
    if (blob.size === 0) {
      throw new Error('Server returned an empty binary stream (0 bytes).');
    }
    return blob;
  },
};
