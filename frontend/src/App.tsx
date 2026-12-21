import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { normalizeApiError, USE_DEMO_AUTH } from '@/lib/api';
import { AppShell } from '@/components/layout/AppShell';
import { AIAssistantPage } from '@/features/ai/AIAssistantPage';
import { EmployeeRoutes } from '@/features/employee/EmployeeRoutes';
import { AuthPage } from '@/pages/AuthPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { HRPage } from '@/pages/HRPage';
import { CRMPage } from '@/pages/CRMPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { WarehousesPage } from '@/pages/WarehousesPage';
import { ProcurementPage } from '@/pages/ProcurementPage';
import { SalesPage } from '@/pages/SalesPage';
import { FinancePage } from '@/pages/FinancePage';
import { ManufacturingPage } from '@/pages/ManufacturingPage';
import { AssetsPage } from '@/pages/AssetsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const location = useLocation();
  if (isInitializing) return <div role="status" className="p-8 text-center text-muted">Checking your session…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <AppShell />;
}

export default function App() {
  const theme = useAppStore((s) => s.theme);
  const initializeSession = useAuthStore((s) => s.initializeSession);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
  }, [theme]);

  useEffect(() => {
    if (!USE_DEMO_AUTH) {
      void initializeSession().catch((error: unknown) => toast.error(normalizeApiError(error).message));
    }
  }, [initializeSession]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/employee/*" element={<EmployeeRoutes />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="ai" element={<AIAssistantPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="hr" element={<HRPage />} />
          <Route path="crm" element={<CRMPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="warehouses" element={<WarehousesPage />} />
          <Route path="procurement" element={<ProcurementPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="manufacturing" element={<ManufacturingPage />} />
          <Route path="assets" element={<AssetsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Toaster
        position="top-right"
        theme={theme}
        closeButton
        toastOptions={{
          style: {
            borderRadius: '16px',
            border: '1px solid var(--line)',
            background: 'var(--surface)',
            color: 'var(--ink)',
          },
        }}
      />
    </>
  );
}
