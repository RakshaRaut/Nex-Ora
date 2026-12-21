import { apiGet, apiPost, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { LeaveApplicationInput, LeaveBalance, LeaveRequestItem } from '../types';

export function fetchLeaveBalances(): Promise<LeaveBalance[]> {
  return employeeRequest(
    () => demo.getLeaveBalances(),
    () => apiGet<LeaveBalance[]>('/hr/leaves/me/balance'),
  );
}

export function fetchLeaveRequests(): Promise<LeaveRequestItem[]> {
  return employeeRequest(
    () => demo.getLeaveRequests(),
    () => apiGet<LeaveRequestItem[]>('/hr/leaves/me/requests'),
  );
}

export function fetchLeaveRequest(id: string): Promise<LeaveRequestItem> {
  return employeeRequest(
    () => demo.getLeaveRequest(id),
    () => apiGet<LeaveRequestItem>(`/hr/leaves/${id}`),
  );
}

export function applyLeave(input: LeaveApplicationInput): Promise<LeaveRequestItem> {
  return employeeRequest(
    () => demo.applyLeave(input),
    () => apiPost<LeaveRequestItem>('/hr/leaves', input),
  );
}

export function cancelLeave(id: string): Promise<LeaveRequestItem> {
  return employeeRequest(
    () => demo.cancelLeave(id),
    () => apiPost<LeaveRequestItem>(`/hr/leaves/${id}/cancel`),
  );
}
