import { apiGet, apiPatch, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { EmployeeNotification } from '../types';

export function fetchNotifications(): Promise<EmployeeNotification[]> {
  return employeeRequest(
    () => demo.getNotifications(),
    () => apiGet<EmployeeNotification[]>('/notifications'),
  );
}

export function markNotificationRead(id: string): Promise<EmployeeNotification> {
  return employeeRequest(
    () => demo.markNotificationRead(id),
    () => apiPatch<EmployeeNotification>(`/notifications/${id}/read`),
  );
}

export function markAllNotificationsRead(): Promise<{ updated: number }> {
  return employeeRequest(
    () => demo.markAllNotificationsRead(),
    () => apiPatch<{ updated: number }>('/notifications/read-all'),
  );
}
