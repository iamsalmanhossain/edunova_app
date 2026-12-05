import { create } from 'zustand';
import { AuthUser, Institute, ShiftType } from '../types';
import { secureStorage } from '../services/secureStorage';
import { refreshAccessToken, setSessionExpiredCallback } from '../services/apiClient';
import { authService } from '../services/authService';
import { DEFAULT_INSTITUTE } from '../constants/brand';
import { clearAllOfflineData } from '../offline/db';
import { syncEngine } from '../offline/syncEngine';
import { useSyncStore } from './syncStore';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeShift: ShiftType;
  biometricEnabled: boolean;
  currentInstitute: Institute;
  availableInstitutes: Institute[];

  setUser: (user: AuthUser | null) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  setActiveShift: (shift: ShiftType) => void;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  setCurrentInstitute: (institute: Institute) => Promise<void>;
  addInstitute: (institute: Institute) => void;
  initializeAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  setSessionExpiredCallback(() => {
    set({ user: null, isAuthenticated: false });
  });

  return {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    activeShift: 'FIRST_SHIFT',
    biometricEnabled: false,
    currentInstitute: DEFAULT_INSTITUTE,
    availableInstitutes: [],

    setUser: (user) => {
      const prevUserId = get().user?.id;
      const resolvedShift: ShiftType =
        user?.studentProfile?.shift || user?.teacherProfile?.shift || 'FIRST_SHIFT';
      const userInstitute = user?.studentProfile?.institute || user?.teacherProfile?.institute;
      void secureStorage.setUser(user);
      set((state) => ({
        user,
        isAuthenticated: !!user,
        activeShift: resolvedShift,
        currentInstitute: userInstitute
          ? {
              ...state.currentInstitute,
              id: userInstitute.id,
              name: userInstitute.name,
              code: userInstitute.code || state.currentInstitute.code,
            }
          : state.currentInstitute,
      }));
      if (user) {
        if (prevUserId && prevUserId !== user.id) {
          void clearAllOfflineData().then(() => {
            useSyncStore.getState().reset();
            void syncEngine.syncNow({ silent: true });
          });
          // Trigger initial offline-first sync on app launch when authenticated
          void useSyncStore.getState().refreshOutboxState();
          void syncEngine.syncNow({ silent: true });
        } else {
          void syncEngine.syncNow({ silent: true });
        }
      }
    },

    updateUser: (patch) => {
      const current = get().user;
      if (!current) return;
      const nextUser = { ...current, ...patch };
      void secureStorage.setUser(nextUser);
      set({ user: nextUser });
    },

    setActiveShift: (shift) => {
      set({ activeShift: shift });
    },

    setBiometricEnabled: async (enabled) => {
      await secureStorage.setBiometricEnabled(enabled);
      set({ biometricEnabled: enabled });
    },

    setCurrentInstitute: async (institute) => {
      await secureStorage.setSelectedInstituteId(institute.id);
      set({ currentInstitute: institute });
    },

    addInstitute: (institute) => {
      const list = get().availableInstitutes;
      if (!list.some((inst) => inst.id === institute.id)) {
        set({ availableInstitutes: [...list, institute] });
      }
    },

    initializeAuth: async () => {
      set({ isLoading: true });
      try {
        let token = await secureStorage.getAccessToken();
        const refreshToken = await secureStorage.getRefreshToken();
        const cachedUser = await secureStorage.getUser<AuthUser>();
        const isBio = await secureStorage.isBiometricEnabled();
        const savedInstituteId = await secureStorage.getSelectedInstituteId();

        const institutes = get().availableInstitutes;
        const matched = institutes.find((i) => i.id === savedInstituteId) || DEFAULT_INSTITUTE;

        // If access token is missing but refresh token exists, silently mint a new access token
        if (!token && refreshToken) {
          token = await refreshAccessToken();
        }

        if (token || refreshToken) {
          // Hydrate cached user immediately so user stays logged in even on slow/offline start
          if (cachedUser) {
            const cachedShift: ShiftType =
              cachedUser?.studentProfile?.shift || cachedUser?.teacherProfile?.shift || 'FIRST_SHIFT';
            set({
              user: cachedUser,
              isAuthenticated: true,
              activeShift: cachedShift,
              biometricEnabled: isBio,
              currentInstitute: matched,
              isLoading: false,
            });
          }

          try {
            const me = await authService.getMe();
            if (me) {
              await secureStorage.setUser(me);
              const resolvedShift: ShiftType =
                me?.studentProfile?.shift || me?.teacherProfile?.shift || 'FIRST_SHIFT';
              set({
                user: me,
                isAuthenticated: true,
                activeShift: resolvedShift,
                biometricEnabled: isBio,
                currentInstitute: matched,
                isLoading: false,
              });
            }
          } catch {
            // Keep cached session if network is temporarily unavailable;
            // if refresh token was rejected (401), onSessionExpired already cleared state
            const stillHasToken = await secureStorage.getRefreshToken();
            if (!stillHasToken && !cachedUser) {
              set({
                user: null,
                isAuthenticated: false,
                biometricEnabled: isBio,
                currentInstitute: matched,
                isLoading: false,
              });
              // Trigger initial offline-first sync on app launch when authenticated
          void useSyncStore.getState().refreshOutboxState();
          void syncEngine.syncNow({ silent: true });
        } else {
              set({
                biometricEnabled: isBio,
                currentInstitute: matched,
                isLoading: false,
              });
            }
          }
          // Trigger initial offline-first sync on app launch when authenticated
          void useSyncStore.getState().refreshOutboxState();
          void syncEngine.syncNow({ silent: true });
        } else {
          set({
            user: null,
            isAuthenticated: false,
            biometricEnabled: isBio,
            currentInstitute: matched,
            isLoading: false,
          });
        }
      } catch (e) {
        console.warn('Init auth failed:', e);
        set({ isLoading: false });
      }
    },

    logout: async () => {
      await authService.logout();
      await clearAllOfflineData();
      useSyncStore.getState().reset();
      set({
        user: null,
        isAuthenticated: false,
      });
    },
  };
});
