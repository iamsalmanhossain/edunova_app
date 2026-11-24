import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { secureStorage } from './secureStorage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://edunova-backend-tu1r.onrender.com/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor: Inject Bearer token from secure storage
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await secureStorage.getAccessToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // ignore
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Silent 401 handling with queue and refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Don't loop on refresh endpoint or login endpoint
    if (
      !originalRequest ||
      originalRequest.url?.includes('/auth/refresh-token') ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/administrator/login')
    ) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await secureStorage.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const refreshResponse = await axios.post<{
          success: boolean;
          data?: { accessToken: string; refreshToken?: string };
          token?: string;
          refreshToken?: string;
        }>(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });

        const resData = refreshResponse.data;
        const newAccessToken = resData.data?.accessToken || (resData as any).token;
        const newRefreshToken = resData.data?.refreshToken || (resData as any).refreshToken || refreshToken;

        if (!newAccessToken) {
          throw new Error('Failed to obtain new access token');
        }

        await secureStorage.setAccessToken(newAccessToken);
        await secureStorage.setRefreshToken(newRefreshToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr as AxiosError, null);
        await secureStorage.clearAllTokens();
        if (typeof onSessionExpired === 'function') {
          onSessionExpired();
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredCallback = (cb: () => void) => {
  onSessionExpired = cb;
};
