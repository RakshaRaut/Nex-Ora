import { apiGet, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { PayrollOverview, Payslip } from '../types';

export function fetchPayrollOverview(): Promise<PayrollOverview> {
  return employeeRequest(
    () => demo.getPayrollOverview(),
    () => apiGet<PayrollOverview>('/hr/payroll/me'),
  );
}

export function fetchPayslips(): Promise<Payslip[]> {
  return employeeRequest(
    () => demo.getMyPayslips(),
    () => apiGet<Payslip[]>('/hr/payroll/me/payslips'),
  );
}

export function fetchPayslip(id: string): Promise<Payslip> {
  return employeeRequest(
    () => demo.getMyPayslip(id),
    () => apiGet<Payslip>(`/hr/payroll/me/payslips/${id}`),
  );
}
