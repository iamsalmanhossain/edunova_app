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
// step 1/2
