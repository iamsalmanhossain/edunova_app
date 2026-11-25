import { create } from 'zustand';
import { AuthUser, Institute, ShiftType } from '../types';
import { secureStorage } from '../services/secureStorage';
import { setSessionExpiredCallback } from '../services/apiClient';
import { authService } from '../services/authService';
import { DEFAULT_INSTITUTE } from '../constants/brand';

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
    availableInstitutes: [
      DEFAULT_INSTITUTE,
      {
        id: 'b45e7f1a-92c1-4ef3-8a3b-28394019284a',
        name: 'Dhaka Polytechnic Institute',
        shortName: 'DPI',
        code: '50117',
        departments: [
          { id: 'cst', name: 'Computer Science & Technology', code: 'CST' },
          { id: 'ent', name: 'Electronics Technology', code: 'ENT' },
          { id: 'civil', name: 'Civil Technology', code: 'CIVIL' },
          { id: 'mech', name: 'Mechanical Technology', code: 'MECH' },
        ],
      },
      {
        id: 'fpi',
        name: 'Feni Polytechnic Institute',
        shortName: 'FPI',
        code: '68015',
        departments: [
          { id: 'cst', name: 'Computer Science & Technology', code: 'CST' },
          { id: 'civil', name: 'Civil Technology', code: 'CIVIL' },
          { id: 'ent', name: 'Electronics Technology', code: 'ENT' },
        ],
      },
    ],

    setUser: (user) => {
      const resolvedShift: ShiftType =
        user?.studentProfile?.shift || user?.teacherProfile?.shift || 'FIRST_SHIFT';
      set({
        user,
        isAuthenticated: !!user,
        activeShift: resolvedShift,
      });
    },

    updateUser: (patch) => {
      const current = get().user;
      if (!current) return;
      set({ user: { ...current, ...patch } });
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
        const token = await secureStorage.getAccessToken();
        const isBio = await secureStorage.isBiometricEnabled();
        const savedInstituteId = await secureStorage.getSelectedInstituteId();

        const institutes = get().availableInstitutes;
        const matched = institutes.find((i) => i.id === savedInstituteId) || DEFAULT_INSTITUTE;

        if (token) {
          try {
            const me = await authService.getMe();
            const resolvedShift: ShiftType =
              me?.studentProfile?.shift || me?.teacherProfile?.shift || 'FIRST_SHIFT';
            set({
              user: me,
              isAuthenticated: !!me,
              activeShift: resolvedShift,
              biometricEnabled: isBio,
              currentInstitute: matched,
              isLoading: false,
            });
          } catch {
            set({
              biometricEnabled: isBio,
              currentInstitute: matched,
              isLoading: false,
            });
          }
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
      set({
        user: null,
        isAuthenticated: false,
      });
    },
  };
});
