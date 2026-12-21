import { Navigate, Route, Routes } from 'react-router-dom';
import { EmployeeLayout } from './layout/EmployeeLayout';
import { EmployeeDashboardPage } from './dashboard/EmployeeDashboardPage';
import { EmployeeProfilePage } from './profile/EmployeeProfilePage';
import { EmployeeAttendancePage } from './attendance/EmployeeAttendancePage';
import { EmployeeLeavesPage } from './leaves/EmployeeLeavesPage';
import { EmployeePayrollPage } from './payroll/EmployeePayrollPage';
import { EmployeeTasksPage } from './tasks/EmployeeTasksPage';
import { EmployeeDocumentsPage } from './documents/EmployeeDocumentsPage';
import { EmployeeAnnouncementsPage } from './announcements/EmployeeAnnouncementsPage';
import { EmployeeCalendarPage } from './calendar/EmployeeCalendarPage';
import { EmployeeNotificationsPage } from './notifications/EmployeeNotificationsPage';
import { EmployeeSupportPage } from './support/EmployeeSupportPage';
import { EmployeeSettingsPage } from './settings/EmployeeSettingsPage';
import { EmployeeAIAssistantPage } from './ai/EmployeeAIAssistantPage';

/** Descendant routes for the `/employee/*` route in App.tsx. */
export function EmployeeRoutes() {
  return (
    <Routes>
      <Route element={<EmployeeLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<EmployeeDashboardPage />} />
        <Route path="profile" element={<EmployeeProfilePage />} />
        <Route path="attendance" element={<EmployeeAttendancePage />} />
        <Route path="leaves" element={<EmployeeLeavesPage />} />
        <Route path="payroll" element={<EmployeePayrollPage />} />
        <Route path="tasks" element={<EmployeeTasksPage />} />
        <Route path="documents" element={<EmployeeDocumentsPage />} />
        <Route path="announcements" element={<EmployeeAnnouncementsPage />} />
        <Route path="calendar" element={<EmployeeCalendarPage />} />
        <Route path="notifications" element={<EmployeeNotificationsPage />} />
        <Route path="support" element={<EmployeeSupportPage />} />
        <Route path="settings" element={<EmployeeSettingsPage />} />
        <Route path="assistant" element={<EmployeeAIAssistantPage />} />
        <Route path="*" element={<Navigate to="/employee/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
