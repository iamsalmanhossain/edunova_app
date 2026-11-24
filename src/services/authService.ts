import { apiClient } from './apiClient';
import { secureStorage } from './secureStorage';
import { User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterStudentPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  instituteId: string;
  departmentId: string;
  rollNo: string;
  registrationNo?: string;
  semester: number;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  session?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
}

export interface RegisterTeacherPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  instituteId: string;
  departmentId: string;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  designation?: string;
  qualification?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
}

export interface ClaimStudentPayload {
  departmentId: string;
  shift: 'FIRST' | 'SECOND' | 'FIRST_SHIFT' | 'SECOND_SHIFT';
  rollNo: string;
  name?: string;
  email: string;
  password: string;
  phone?: string;
  registrationNo?: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<{ user: User; accessToken: string }> {
    const res = await apiClient.post<any>('/auth/login', {
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });

    const resData = res.data?.data || res.data;
    const token = resData?.accessToken || resData?.token;
    const refreshToken = resData?.refreshToken;
    const user = resData?.user;

    if (!token || !user) {
      throw new Error(res.data?.message || 'Invalid credentials or response structure from server.');
    }

    await secureStorage.setAccessToken(token);
    if (refreshToken) {
      await secureStorage.setRefreshToken(refreshToken);
    }
    if (user.role) {
      await secureStorage.setUserRole(user.role);
    }

    return { user, accessToken: token };
  },

  async adminLogin(payload: LoginPayload): Promise<{ user: User; accessToken: string }> {
    const res = await apiClient.post<any>('/auth/administrator/login', {
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });

    const resData = res.data?.data || res.data;
    const token = resData?.accessToken || resData?.token;
    const refreshToken = resData?.refreshToken;
    const user = resData?.user;

    if (!token || !user) {
      throw new Error(res.data?.message || 'Invalid administrator credentials.');
    }

    await secureStorage.setAccessToken(token);
    if (refreshToken) {
      await secureStorage.setRefreshToken(refreshToken);
    }
    if (user.role) {
      await secureStorage.setUserRole(user.role);
    }

    return { user, accessToken: token };
  },

  async registerStudent(payload: RegisterStudentPayload): Promise<any> {
    const res = await apiClient.post('/auth/register/student', payload);
    const resData = res.data?.data || res.data;
    const token = resData?.accessToken || resData?.token;
    if (token) {
      await secureStorage.setAccessToken(token);
      if (resData.refreshToken) await secureStorage.setRefreshToken(resData.refreshToken);
      if (resData.user?.role) await secureStorage.setUserRole(resData.user.role);
    }
    return res.data;
  },

  async registerTeacher(payload: RegisterTeacherPayload): Promise<any> {
    const res = await apiClient.post('/auth/register/teacher', payload);
    const resData = res.data?.data || res.data;
    const token = resData?.accessToken || resData?.token;
    if (token) {
      await secureStorage.setAccessToken(token);
      if (resData.refreshToken) await secureStorage.setRefreshToken(resData.refreshToken);
      if (resData.user?.role) await secureStorage.setUserRole(resData.user.role);
    }
    return res.data;
  },

  async claimStudentAccount(payload: ClaimStudentPayload): Promise<any> {
    const res = await apiClient.post('/auth/claim-account', payload);
    const resData = res.data?.data || res.data;
    const token = resData?.tokens?.accessToken || resData?.accessToken || resData?.token;
    if (token) {
      await secureStorage.setAccessToken(token);
      const refresh = resData?.tokens?.refreshToken || resData?.refreshToken;
      if (refresh) await secureStorage.setRefreshToken(refresh);
      const role = resData?.student?.user?.role || 'STUDENT';
      await secureStorage.setUserRole(role);
    }
    return res.data;
  },

  async checkStudentRoll(params: { departmentId: string; shift: string; rollNo: string }) {
    const res = await apiClient.get<any>(
      `/auth/check-roll?departmentId=${encodeURIComponent(params.departmentId)}&shift=${encodeURIComponent(
        params.shift
      )}&rollNo=${encodeURIComponent(params.rollNo.trim())}`
    );
    return res.data?.data || res.data;
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<any>('/auth/me');
    const data = res.data?.data || res.data?.user || res.data;
    return data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      await secureStorage.clearAllTokens();
    }
  },
};
