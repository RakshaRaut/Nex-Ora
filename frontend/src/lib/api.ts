import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiErrorShape {
  status: number;
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

/**
 * Central Axios instance for the NestJS API. Authentication relies on an
 * HttpOnly refresh cookie (`withCredentials`), never on browser storage.
 * The in-memory access token is attached by the auth store when available.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1',
  withCredentials: true,
  timeout: 20_000,
  headers: { Accept: 'application/json' },
});

let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = api
      .post<ApiEnvelope<{ accessToken: string }>>('/auth/refresh', undefined, { _retried: true } as object)
      .then((response) => {
        accessToken = response.data.data.accessToken;
        return accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiEnvelope<unknown>>) => {
    const original = error.config as RetriableConfig | undefined;
    const isRefreshCall = original?.url?.includes('/auth/refresh');
    const isAuthCall = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/register');

    if (error.response?.status === 401 && original && !original._retried && !isRefreshCall && !isAuthCall) {
      original._retried = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers.set('Authorization', `Bearer ${token}`);
        return api(original);
      }
      accessToken = null;
      onSessionExpired?.();
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const response = error.response;
    const payload = response?.data as (ApiEnvelope<unknown> & { error?: string; code?: string }) | undefined;
    return {
      status: response?.status ?? 0,
      code: payload?.code ?? (error.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK_ERROR'),
      message:
        payload?.message ??
        (response ? `Request failed with status ${response.status}.` : 'Unable to reach the Nexora API. Check your connection and try again.'),
    };
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return { status: error.status, code: error.code, message: error.message };
  }
  if (error instanceof Error) return { status: 0, code: 'UNKNOWN', message: error.message };
  return { status: 0, code: 'UNKNOWN', message: 'Something unexpected happened.' };
}

/** True when the app is configured to use the local demo adapter. */
export const USE_DEMO_DATA = import.meta.env.VITE_USE_DEMO_DATA !== 'false';

/** True when login and registration should bypass the API for the demo session. */
export const USE_DEMO_AUTH = import.meta.env.VITE_USE_DEMO_AUTH !== 'false';

/** True when ERP screens should load their local fixtures instead of API-backed records. */
export const USE_DEMO_ERP_DATA = import.meta.env.VITE_USE_DEMO_ERP_DATA !== 'false';
