import { apiGet, apiPatch, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { EmployeeDashboardData, EmployeeProfile, ProfileUpdate } from '../types';

/* --------------------------------- Profile ---------------------------------- */

export function fetchProfile(): Promise<EmployeeProfile> {
  return employeeRequest(
    () => demo.getProfile(),
    () => apiGet<EmployeeProfile>('/hr/employees/me'),
  );
}

export function updateProfile(patch: ProfileUpdate): Promise<EmployeeProfile> {
  return employeeRequest(
    () => demo.updateProfile(patch),
    () => apiPatch<EmployeeProfile>('/hr/employees/me', patch),
  );
}

/* -------------------------------- Dashboard --------------------------------- */

export function fetchDashboard(): Promise<EmployeeDashboardData> {
  return employeeRequest(
    () => demo.getDashboardData(),
    () => apiGet<EmployeeDashboardData>('/hr/employees/me/dashboard'),
  );
}
