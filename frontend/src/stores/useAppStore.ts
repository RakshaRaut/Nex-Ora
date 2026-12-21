import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_ORGS, NOTIFICATIONS } from '@/data/demo';
import type { NotificationCategory, NotificationItem } from '@/types';

type Theme = 'light' | 'dark';

interface AppState {
  theme: Theme;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandOpen: boolean;
  aiPanelOpen: boolean;
  orgId: string;
  notifications: NotificationItem[];
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setMobileNav: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setAiPanelOpen: (open: boolean) => void;
  setOrgId: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  markCategoryRead: (category: NotificationCategory) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      commandOpen: false,
      aiPanelOpen: false,
      orgId: DEMO_ORGS[0].id,
      notifications: NOTIFICATIONS,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'light' ? 'dark' : 'light' }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileNav: (mobileNavOpen) => set({ mobileNavOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setAiPanelOpen: (aiPanelOpen) => set({ aiPanelOpen }),
      setOrgId: (orgId) => set({ orgId }),
      markNotificationRead: (id) =>
        set({ notifications: get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }),
      markAllNotificationsRead: () =>
        set({ notifications: get().notifications.map((n) => ({ ...n, read: true })) }),
      markCategoryRead: (category) =>
        set({
          notifications: get().notifications.map((n) => (n.category === category ? { ...n, read: true } : n)),
        }),
    }),
    {
      name: 'nexora-preferences',
      // Only non-sensitive UI preferences are persisted. No tokens or credentials.
      partialize: (state) => ({ theme: state.theme, sidebarCollapsed: state.sidebarCollapsed, orgId: state.orgId }),
    },
  ),
);

export function useCurrentOrg() {
  const orgId = useAppStore((s) => s.orgId);
  return DEMO_ORGS.find((org) => org.id === orgId) ?? DEMO_ORGS[0];
}
