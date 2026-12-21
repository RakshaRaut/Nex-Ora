import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette } from './CommandPalette';
import { FloatingAI } from '@/features/ai/FloatingAI';

export function AppShell() {
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <Sidebar />
      <div className={cn('flex min-h-dvh flex-col transition-[margin] duration-300 ease-out', sidebarCollapsed ? 'lg:ml-[80px]' : 'lg:ml-[264px]')}>
        <Topbar />
        <main className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] overflow-hidden" aria-hidden="true">
            <div className="paper-grid absolute inset-0 opacity-60" />
            <div className="absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-accent/[0.06] blur-3xl" />
          </div>
          <div className="relative mx-auto w-full max-w-[1560px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pt-7">
            <Outlet />
          </div>
        </main>
      </div>
      <FloatingAI />
      <CommandPalette />
    </div>
  );
}
