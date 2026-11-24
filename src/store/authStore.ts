import { create } from 'zustand';
import { User, Institute, ShiftType } from '../types';
import { secureStorage } from '../services/secureStorage';
import { DEFAULT_INSTITUTE } from '../constants/brand';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeShift: ShiftType;
  biometricEnabled: boolean;
  currentInstitute: Institute;
  availableInstitutes: Institute[];

  // Actions
  setUser: (user: User | null) => void;
  setActiveShift: (shift: ShiftType) => void;
  setBiometricEnabled: (enabled: boolean) => void;
  setCurrentInstitute: (institute: Institute) => void;
  addInstitute: (institute: Institute) => void;
  initializeAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  activeShift: 'FIRST_SHIFT',
  biometricEnabled: false,
  currentInstitute: DEFAULT_INSTITUTE,
  availableInstitutes: [
    DEFAULT_INSTITUTE,
    {
      id: 'dpi',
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
    set({
      user,
      isAuthenticated: !!user,
      activeShift: user?.shift || 'FIRST_SHIFT',
    });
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
        // We will maintain state or validate GET /auth/me
        set({
          biometricEnabled: isBio,
          currentInstitute: matched,
          isLoading: false,
        });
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
    await secureStorage.clearAllTokens();
    set({
      user: null,
      isAuthenticated: false,
    });
  },
}));
