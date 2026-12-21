import { api, USE_DEMO_DATA } from '@/lib/api';

/** Runs the local demo backend in demo mode, otherwise calls the NestJS API. */
export async function employeeRequest<T>(demo: () => T | Promise<T>, request: () => Promise<T>): Promise<T> {
  if (USE_DEMO_DATA) return demo();
  return request();
}

/** Unwraps either `{ data: T }` envelopes or raw payloads from the API. */
export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const response = await api.get<{ data?: T } | T>(url, { params });
  return unwrap<T>(response.data);
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.post<{ data?: T } | T>(url, body);
  return unwrap<T>(response.data);
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.patch<{ data?: T } | T>(url, body);
  return unwrap<T>(response.data);
}

export async function apiDelete<T>(url: string): Promise<T> {
  const response = await api.delete<{ data?: T } | T>(url);
  return unwrap<T>(response.data);
}

function unwrap<T>(body: { data?: T } | T): T {
  if (body && typeof body === 'object' && 'data' in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}
