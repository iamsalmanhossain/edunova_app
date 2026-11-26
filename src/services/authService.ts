import { apiClient } from './apiClient';
import { secureStorage } from './secureStorage';
import {
  ActiveSession,
  AuthResponse,
  AuthUser,
  CheckRollParams,
  CheckRollResponse,
  ClaimStudentAccountPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  ResetPasswordPayload,
  StudentRegisterPayload,
  TeacherRegisterPayload,
  VerifyEmailPayload,
} from '../types';

function extractAuthPayload(data: unknown): {
  accessToken?: string;
  refreshToken?: string;
  user?: AuthUser;
} {
  const raw = data as Record<string, unknown> | undefined;
  const nested = (raw?.data as Record<string, unknown> | undefined) || raw;
  const tokens = nested?.tokens as Record<string, unknown> | undefined;
  return {
    accessToken:
      (tokens?.accessToken as string | undefined) ||
      (nested?.accessToken as string | undefined) ||
      (nested?.token as string | undefined),
    refreshToken:
      (tokens?.refreshToken as string | undefined) ||
      (nested?.refreshToken as string | undefined),
    user: (nested?.user as AuthUser | undefined) || (raw?.user as AuthUser | undefined),
  };
}

export const authService = {
  async checkRoll(params: CheckRollParams): Promise<CheckRollResponse> {
    try {
      const query = new URLSearchParams({
        departmentId: params.departmentId,
        shift: params.shift,
        rollNo: params.rollNo.trim(),
      });
      const res = await apiClient.get<CheckRollResponse>(
        `/auth/check-roll?${query.toString()}`,
        { skipAuth: true }
      );
      return res.data ?? { exists: false, isClaimed: false };
    } catch {
      return { exists: false, isClaimed: false };
    }
  },

  async claimStudentAccount(payload: ClaimStudentAccountPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>('/auth/claim-account', payload, {
      skipAuth: true,
    });
    const { accessToken, refreshToken, user } = extractAuthPayload(res.data);
    if (accessToken) {
      await secureStorage.setAccessToken(accessToken);
      if (refreshToken) await secureStorage.setRefreshToken(refreshToken);
      await secureStorage.setUserRole(user?.role || 'STUDENT');
    }
    return {
      success: true,
      message: res.message,
      data: { accessToken, refreshToken, user },
    };
  },

  async registerStudent(payload: StudentRegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>('/auth/register/student', payload, {
      skipAuth: true,
    });
    const { accessToken, refreshToken, user } = extractAuthPayload(res.data);
    if (accessToken) {
      await secureStorage.setAccessToken(accessToken);
      if (refreshToken) await secureStorage.setRefreshToken(refreshToken);
      if (user?.role) await secureStorage.setUserRole(user.role);
    }
    return {
      success: true,
      message: res.message,
      data: { accessToken, refreshToken, user },
    };
  },

  async registerTeacher(payload: TeacherRegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>('/auth/register/teacher', payload, {
      skipAuth: true,
    });
    const { accessToken, refreshToken, user } = extractAuthPayload(res.data);
    if (accessToken) {
      await secureStorage.setAccessToken(accessToken);
      if (refreshToken) await secureStorage.setRefreshToken(refreshToken);
      if (user?.role) await secureStorage.setUserRole(user.role);
    }
    return {
      success: true,
      message: res.message,
      data: { accessToken, refreshToken, user },
    };
  },

  async verifyEmailOtp(payload: VerifyEmailPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>(
      '/auth/verify-email',
      {
        email: payload.email,
        otp: payload.otp || payload.code,
      },
      { skipAuth: true }
    );
    return {
      success: true,
      message: res.message || 'Institutional email verified successfully.',
      data: res.data,
    };
  },

  async resendEmailOtp(payload: { email: string }): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>(
      '/auth/resend-email-otp',
      payload,
      { skipAuth: true }
    );
    return {
      success: true,
      message: res.message || `A new 6-digit confirmation code has been sent to ${payload.email}.`,
      data: res.data,
    };
  },

  async login(
    credentials: LoginCredentials
  ): Promise<{ user: AuthUser; accessToken: string; refreshToken?: string }> {
    const res = await apiClient.post<AuthResponse['data']>(
      '/auth/login',
      {
        email: credentials.email.trim().toLowerCase(),
        password: credentials.password,
      },
      { skipAuth: true }
    );

    const { accessToken, refreshToken, user } = extractAuthPayload(res.data);
    if (!accessToken || !user) {
      throw new Error(res.message || 'Invalid credentials or response structure.');
    }

    await secureStorage.setAccessToken(accessToken);
    if (refreshToken) await secureStorage.setRefreshToken(refreshToken);
    if (user.role) await secureStorage.setUserRole(user.role);
    await secureStorage.setUser(user);

    return { user, accessToken, refreshToken };
  },

  async adminLogin(
    credentials: LoginCredentials
  ): Promise<{ user: AuthUser; accessToken: string; refreshToken?: string }> {
    const res = await apiClient.post<AuthResponse['data']>(
      '/auth/administrator/login',
      {
        email: credentials.email.trim().toLowerCase(),
        password: credentials.password,
      },
      { skipAuth: true }
    );

    const { accessToken, refreshToken, user } = extractAuthPayload(res.data);
    if (!accessToken || !user) {
      throw new Error(res.message || 'Invalid admin credentials.');
    }

    await secureStorage.setAccessToken(accessToken);
    if (refreshToken) await secureStorage.setRefreshToken(refreshToken);
    if (user.role) await secureStorage.setUserRole(user.role);
    await secureStorage.setUser(user);

    return { user, accessToken, refreshToken };
  },

  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string }> {
    const res = await apiClient.post<{ accessToken: string; refreshToken?: string }>(
      '/auth/refresh',
      { refreshToken },
      { skipAuth: true }
    );
    return res.data!;
  },

  async logout(): Promise<void> {
    try {
      const refreshToken = await secureStorage.getRefreshToken();
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // ignore
    } finally {
      await secureStorage.clearAllTokens();
    }
  },

  async logoutAllDevices(): Promise<void> {
    try {
      await apiClient.post('/auth/logout-all');
    } catch {
      // ignore
    } finally {
      await secureStorage.clearAllTokens();
    }
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>('/auth/forgot-password', payload, {
      skipAuth: true,
    });
    return {
      success: true,
      message: res.message,
      data: res.data,
    };
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse['data']>('/auth/reset-password', payload, {
      skipAuth: true,
    });
    return {
      success: true,
      message: res.message,
      data: res.data,
    };
  },

  async getActiveSessions(): Promise<ActiveSession[]> {
    const res = await apiClient.get<ActiveSession[]>('/auth/sessions');
    return Array.isArray(res.data) ? res.data : [];
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/auth/sessions/${sessionId}`);
  },

  async getMe(): Promise<AuthUser> {
    const res = await apiClient.get<AuthUser>('/users/profile');
    return res.data!;
  },
};
