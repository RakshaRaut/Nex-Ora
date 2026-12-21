import { apiGet, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { EmployeeCalendarEvent } from '../types';

export function fetchCalendarEvents(): Promise<EmployeeCalendarEvent[]> {
  return employeeRequest(
    () => demo.getCalendarEvents(),
    () => apiGet<EmployeeCalendarEvent[]>('/hr/employees/me/calendar'),
  );
}
