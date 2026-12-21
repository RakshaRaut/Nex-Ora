import { create } from 'zustand';
import { api, normalizeApiError, setAccessToken, setSessionExpiredHandler, USE_DEMO_AUTH } from '@/lib/api';
import type { ApiEnvelope } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
}

interface ApiSession {
  accessToken: string;
  user: Pick<SessionUser, 'id' | 'name' | 'email'>;
  organizationId: string;
}

interface AuthState {
  /** Demo mode starts with a local session so the workspace is immediately explorable. */
  isAuthenticated: boolean;
  isInitializing: boolean;
  user: SessionUser;
  login: (email: string, name?: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; organizationName: string }) => Promise<void>;
  initializeSession: () => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
  updateProfile: (patch: Partial<Pick<SessionUser, 'name' | 'email' | 'title'>>) => void;
}

const DEMO_USER: SessionUser = {
  id: 'USR-001',
  name: 'Aanya Kapoor',
  email: 'aanya@northstar.demo',
  role: 'Organization Admin',
  title: 'Director of Operations',
};

let sessionInitialization: Promise<void> | null = null;

function saveSession(session: ApiSession) {
  setAccessToken(session.accessToken);
  useAppStore.getState().setOrgId(session.organizationId);
  useAuthStore.setState({
    isAuthenticated: true,
    isInitializing: false,
    user: { ...DEMO_USER, ...session.user },
  });
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: USE_DEMO_AUTH,
  isInitializing: !USE_DEMO_AUTH,
  user: DEMO_USER,
  login: (email, name) =>
    set({
      isAuthenticated: true,
      user: {
        ...DEMO_USER,
        email: email.trim().toLowerCase(),
        name: name?.trim() || DEMO_USER.name,
      },
    }),
  signIn: async (email, password) => {
    const response = await api.post<ApiEnvelope<ApiSession>>('/auth/login', { email, password });
    saveSession(response.data.data);
  },
  register: async (input) => {
    const response = await api.post<ApiEnvelope<ApiSession>>('/auth/register', input);
    saveSession(response.data.data);
  },
  initializeSession: () => {
    if (USE_DEMO_AUTH) {
      set({ isInitializing: false });
      return Promise.resolve();
    }

    if (!sessionInitialization) {
      sessionInitialization = (async () => {
        try {
          const response = await api.post<ApiEnvelope<ApiSession>>('/auth/refresh');
          saveSession(response.data.data);
        } catch (error) {
          setAccessToken(null);
          set({ isAuthenticated: false });
          if (normalizeApiError(error).status !== 401) throw error;
        } finally {
          set({ isInitializing: false });
        }
      })().finally(() => {
        sessionInitialization = null;
      });
    }
    return sessionInitialization;
  },
  logout: async () => {
    try {
      if (!USE_DEMO_AUTH) await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      set({ isAuthenticated: false });
    }
  },
  clearSession: () => {
    setAccessToken(null);
    set({ isAuthenticated: false, isInitializing: false });
  },
  updateProfile: (patch) => set((state) => ({ user: { ...state.user, ...patch } })),
}));

setSessionExpiredHandler(() => useAuthStore.getState().clearSession());
