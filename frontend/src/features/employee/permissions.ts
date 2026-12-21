import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  CalendarDays,
  CalendarRange,
  CircleHelp,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Megaphone,
  ReceiptText,
  Settings2,
  Sparkles,
  Timer,
  UserRound,
} from 'lucide-react';

export interface EmployeePermissions {
  viewPayroll: boolean;
  editProfile: boolean;
  checkIn: boolean;
  checkOut: boolean;
  applyLeave: boolean;
  cancelLeave: boolean;
  uploadDocuments: boolean;
  deleteDocuments: boolean;
  requestAttendanceCorrection: boolean;
  useAssistant: boolean;
  switchWorkspace: boolean;
  viewAdminModules: boolean;
}

/**
 * Presentation-only capability flags. The NestJS API enforces every permission
 * again on the server; these flags only control what the UI offers.
 */
export const DEFAULT_EMPLOYEE_PERMISSIONS: EmployeePermissions = {
  viewPayroll: true,
  editProfile: true,
  checkIn: true,
  checkOut: true,
  applyLeave: true,
  cancelLeave: true,
  uploadDocuments: true,
  deleteDocuments: true,
  requestAttendanceCorrection: false,
  useAssistant: true,
  switchWorkspace: true,
  viewAdminModules: false,
};

export type EmployeeNavKey =
  | 'dashboard'
  | 'profile'
  | 'attendance'
  | 'leaves'
  | 'payroll'
  | 'tasks'
  | 'documents'
  | 'announcements'
  | 'calendar'
  | 'notifications'
  | 'support'
  | 'settings'
  | 'assistant';

export interface EmployeeNavItem {
  key: EmployeeNavKey;
  label: string;
  to: string;
  icon: LucideIcon;
  permission?: keyof EmployeePermissions;
  section: 'Work' | 'Personal' | 'Company' | 'Help';
}

export const EMPLOYEE_NAV: EmployeeNavItem[] = [
  { key: 'dashboard', label: 'Dashboard', to: '/employee/dashboard', icon: LayoutDashboard, section: 'Work' },
  { key: 'tasks', label: 'My Tasks', to: '/employee/tasks', icon: ClipboardList, section: 'Work' },
  { key: 'attendance', label: 'Attendance', to: '/employee/attendance', icon: Timer, section: 'Work' },
  { key: 'leaves', label: 'Leave Management', to: '/employee/leaves', icon: CalendarRange, section: 'Work' },
  { key: 'payroll', label: 'My Payroll', to: '/employee/payroll', icon: ReceiptText, permission: 'viewPayroll', section: 'Personal' },
  { key: 'documents', label: 'My Documents', to: '/employee/documents', icon: FileText, section: 'Personal' },
  { key: 'profile', label: 'My Profile', to: '/employee/profile', icon: UserRound, section: 'Personal' },
  { key: 'announcements', label: 'Company Announcements', to: '/employee/announcements', icon: Megaphone, section: 'Company' },
  { key: 'calendar', label: 'Calendar', to: '/employee/calendar', icon: CalendarDays, section: 'Company' },
  { key: 'notifications', label: 'Notifications', to: '/employee/notifications', icon: Bell, section: 'Company' },
  { key: 'support', label: 'Help and Support', to: '/employee/support', icon: CircleHelp, section: 'Help' },
  { key: 'settings', label: 'Settings', to: '/employee/settings', icon: Settings2, section: 'Help' },
];

export const EMPLOYEE_AI_NAV: EmployeeNavItem = {
  key: 'assistant',
  label: 'AI Assistant',
  to: '/employee/assistant',
  icon: Sparkles,
  permission: 'useAssistant',
  section: 'Work',
};

export function canAccess(item: EmployeeNavItem, permissions: EmployeePermissions): boolean {
  if (!item.permission) return true;
  return permissions[item.permission];
}

export const EMPLOYEE_ROUTE_TITLES: Record<string, string> = {
  '/employee/dashboard': 'Dashboard',
  '/employee/profile': 'My Profile',
  '/employee/attendance': 'Attendance',
  '/employee/leaves': 'Leave Management',
  '/employee/payroll': 'My Payroll',
  '/employee/tasks': 'My Tasks',
  '/employee/documents': 'My Documents',
  '/employee/announcements': 'Company Announcements',
  '/employee/calendar': 'Calendar',
  '/employee/notifications': 'Notifications',
  '/employee/support': 'Help and Support',
  '/employee/settings': 'Settings',
  '/employee/assistant': 'AI Assistant',
};
