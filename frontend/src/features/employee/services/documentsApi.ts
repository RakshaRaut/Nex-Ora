import { apiDelete, apiGet, apiPost, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { DocumentUploadInput, EmployeeDocument } from '../types';

export function fetchMyDocuments(): Promise<EmployeeDocument[]> {
  return employeeRequest(
    () => demo.getMyDocuments(),
    () => apiGet<EmployeeDocument[]>('/hr/employees/me/documents'),
  );
}

export function uploadMyDocument(input: DocumentUploadInput): Promise<EmployeeDocument> {
  return employeeRequest(
    () => demo.uploadDocument(input),
    () => apiPost<EmployeeDocument>('/hr/employees/me/documents', input),
  );
}

export function deleteMyDocument(id: string): Promise<{ id: string }> {
  return employeeRequest(
    () => demo.deleteDocument(id),
    () => apiDelete<{ id: string }>(`/hr/employees/me/documents/${id}`),
  );
}
