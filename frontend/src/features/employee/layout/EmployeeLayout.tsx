import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { EmployeeSidebar } from './EmployeeSidebar';
import { EmployeeTopbar } from './EmployeeTopbar';
import { EmployeeFloatingAI } from '../ai/EmployeeFloatingAI';

export function EmployeeLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  if (isInitializing) {
    return <div role="status" className="p-8 text-center text-muted">Checking your session…</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <EmployeeSidebar />
      <div className={cn('flex min-h-dvh flex-col transition-[margin] duration-300 ease-out', sidebarCollapsed ? 'lg:ml-[80px]' : 'lg:ml-[264px]')}>
        <EmployeeTopbar />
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
      <EmployeeFloatingAI />
    </div>
  );
}
