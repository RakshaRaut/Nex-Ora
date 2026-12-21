import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as dashboardApi from '../services/dashboardApi';
import * as attendanceApi from '../services/attendanceApi';
import * as leavesApi from '../services/leavesApi';
import * as payrollApi from '../services/payrollApi';
import * as tasksApi from '../services/tasksApi';
import * as documentsApi from '../services/documentsApi';
import * as announcementsApi from '../services/announcementsApi';
import * as calendarApi from '../services/calendarApi';
import * as notificationsApi from '../services/notificationsApi';
import * as supportApi from '../services/supportApi';
import type {
  DocumentUploadInput,
  LeaveApplicationInput,
  ProfileUpdate,
  SupportTicketInput,
  TaskStatus,
} from '../types';

export const employeeKeys = {
  all: ['employee'] as const,
  profile: ['employee', 'profile'] as const,
  dashboard: ['employee', 'dashboard'] as const,
  attendance: (scope: string) => ['employee', 'attendance', scope] as const,
  attendanceToday: ['employee', 'attendance', 'today'] as const,
  attendanceHistory: ['employee', 'attendance', 'history'] as const,
  attendanceSummary: ['employee', 'attendance', 'summary'] as const,
  leaves: ['employee', 'leaves'] as const,
  leaveBalances: ['employee', 'leaves', 'balances'] as const,
  leaveRequests: ['employee', 'leaves', 'requests'] as const,
  leaveRequest: (id: string) => ['employee', 'leaves', 'request', id] as const,
  payroll: ['employee', 'payroll'] as const,
  payrollOverview: ['employee', 'payroll', 'overview'] as const,
  payslips: ['employee', 'payroll', 'payslips'] as const,
  payslip: (id: string) => ['employee', 'payroll', 'payslip', id] as const,
  tasks: ['employee', 'tasks'] as const,
  task: (id: string) => ['employee', 'tasks', id] as const,
  documents: ['employee', 'documents'] as const,
  announcements: ['employee', 'announcements'] as const,
  calendar: ['employee', 'calendar'] as const,
  notifications: ['employee', 'notifications'] as const,
  support: ['employee', 'support'] as const,
};

/* --------------------------------- Queries ---------------------------------- */

export function useProfile() {
  return useQuery({ queryKey: employeeKeys.profile, queryFn: dashboardApi.fetchProfile });
}

export function useDashboard() {
  return useQuery({ queryKey: employeeKeys.dashboard, queryFn: dashboardApi.fetchDashboard });
}

export function useTodayAttendance() {
  return useQuery({ queryKey: employeeKeys.attendanceToday, queryFn: attendanceApi.fetchTodayAttendance });
}

export function useAttendanceHistory() {
  return useQuery({ queryKey: employeeKeys.attendanceHistory, queryFn: () => attendanceApi.fetchAttendanceHistory() });
}

export function useAttendanceSummary() {
  return useQuery({ queryKey: employeeKeys.attendanceSummary, queryFn: attendanceApi.fetchAttendanceSummary });
}

export function useLeaveBalances() {
  return useQuery({ queryKey: employeeKeys.leaveBalances, queryFn: leavesApi.fetchLeaveBalances });
}

export function useLeaveRequests() {
  return useQuery({ queryKey: employeeKeys.leaveRequests, queryFn: leavesApi.fetchLeaveRequests });
}

export function useLeaveRequest(id: string | null) {
  return useQuery({
    queryKey: employeeKeys.leaveRequest(id ?? ''),
    queryFn: () => leavesApi.fetchLeaveRequest(id as string),
    enabled: Boolean(id),
  });
}

export function usePayrollOverview() {
  return useQuery({ queryKey: employeeKeys.payrollOverview, queryFn: payrollApi.fetchPayrollOverview });
}

export function usePayslips() {
  return useQuery({ queryKey: employeeKeys.payslips, queryFn: payrollApi.fetchPayslips });
}

export function usePayslip(id: string | null) {
  return useQuery({
    queryKey: employeeKeys.payslip(id ?? ''),
    queryFn: () => payrollApi.fetchPayslip(id as string),
    enabled: Boolean(id),
  });
}

export function useTasks() {
  return useQuery({ queryKey: employeeKeys.tasks, queryFn: tasksApi.fetchMyTasks });
}

export function useDocuments() {
  return useQuery({ queryKey: employeeKeys.documents, queryFn: documentsApi.fetchMyDocuments });
}

export function useAnnouncements() {
  return useQuery({ queryKey: employeeKeys.announcements, queryFn: announcementsApi.fetchAnnouncements });
}

export function useCalendarEvents() {
  return useQuery({ queryKey: employeeKeys.calendar, queryFn: calendarApi.fetchCalendarEvents });
}

export function useEmployeeNotifications() {
  return useQuery({ queryKey: employeeKeys.notifications, queryFn: notificationsApi.fetchNotifications });
}

export function useSupportTickets() {
  return useQuery({ queryKey: employeeKeys.support, queryFn: supportApi.fetchSupportTickets });
}

/* -------------------------------- Mutations --------------------------------- */

function useInvalidateEmployee() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: employeeKeys.all });
}

export function useUpdateProfile() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (patch: ProfileUpdate) => dashboardApi.updateProfile(patch),
    onSuccess: invalidate,
  });
}

export function useCheckIn() {
  const invalidate = useInvalidateEmployee();
  return useMutation({ mutationFn: attendanceApi.checkIn, onSuccess: invalidate });
}

export function useCheckOut() {
  const invalidate = useInvalidateEmployee();
  return useMutation({ mutationFn: attendanceApi.checkOut, onSuccess: invalidate });
}

export function useApplyLeave() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (input: LeaveApplicationInput) => leavesApi.applyLeave(input),
    onSuccess: invalidate,
  });
}

export function useCancelLeave() {
  const invalidate = useInvalidateEmployee();
  return useMutation({ mutationFn: (id: string) => leavesApi.cancelLeave(id), onSuccess: invalidate });
}

export function useUpdateTaskStatus() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => tasksApi.updateTaskStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useUpdateTaskProgress() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) => tasksApi.updateTaskProgress(id, progress),
    onSuccess: invalidate,
  });
}

export function useAddTaskComment() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) => tasksApi.addTaskComment(id, message),
    onSuccess: invalidate,
  });
}

export function useAddTaskAttachment() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => tasksApi.addTaskAttachment(id, name),
    onSuccess: invalidate,
  });
}

export function useUploadDocument() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (input: DocumentUploadInput) => documentsApi.uploadMyDocument(input),
    onSuccess: invalidate,
  });
}

export function useDeleteDocument() {
  const invalidate = useInvalidateEmployee();
  return useMutation({ mutationFn: (id: string) => documentsApi.deleteMyDocument(id), onSuccess: invalidate });
}

export function useMarkAnnouncementRead() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (id: string) => announcementsApi.markAnnouncementRead(id),
    onSuccess: invalidate,
  });
}

export function useMarkNotificationRead() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markNotificationRead(id),
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsRead() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: () => notificationsApi.markAllNotificationsRead(),
    onSuccess: invalidate,
  });
}

export function useCreateSupportTicket() {
  const invalidate = useInvalidateEmployee();
  return useMutation({
    mutationFn: (input: SupportTicketInput) => supportApi.createSupportTicket(input),
    onSuccess: invalidate,
  });
}
