import { apiGet, apiPost, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { SupportTicket, SupportTicketInput } from '../types';

export function fetchSupportTickets(): Promise<SupportTicket[]> {
  return employeeRequest(
    () => demo.getSupportTickets(),
    () => apiGet<SupportTicket[]>('/hr/support/tickets/me'),
  );
}

export function createSupportTicket(input: SupportTicketInput): Promise<SupportTicket> {
  return employeeRequest(
    () => demo.createSupportTicket(input),
    () => apiPost<SupportTicket>('/hr/support/tickets', input),
  );
}
