import { apiGet, apiPost, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { AttendanceRecord, AttendanceSummary, TodayAttendance } from '../types';

export function fetchTodayAttendance(): Promise<TodayAttendance> {
  return employeeRequest(
    () => demo.getTodayAttendance(),
    () => apiGet<TodayAttendance>('/hr/attendance/me/today'),
  );
}

export function fetchAttendanceHistory(params?: { from?: string; to?: string; status?: string; month?: string }): Promise<AttendanceRecord[]> {
  return employeeRequest(
    () => demo.getAttendanceHistory(),
    () => apiGet<AttendanceRecord[]>('/hr/attendance/me', params),
  );
}

export function fetchAttendanceSummary(): Promise<AttendanceSummary> {
  return employeeRequest(
    () => demo.getAttendanceSummary('month'),
    () => apiGet<AttendanceSummary>('/hr/attendance/me/summary'),
  );
}

export function checkIn(): Promise<TodayAttendance> {
  return employeeRequest(
    () => demo.checkIn(),
    () => apiPost<TodayAttendance>('/hr/attendance/check-in'),
  );
}

export function checkOut(): Promise<TodayAttendance> {
  return employeeRequest(
    () => demo.checkOut(),
    () => apiPost<TodayAttendance>('/hr/attendance/check-out'),
  );
}
