import axios, { AxiosError } from 'axios';
import i18n from '../i18n';

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000/api';

export const api = axios.create({ baseURL: API_BASE_URL, timeout: 60_000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  },
);

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function getData<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const response = await api.get<Envelope<T>>(url, { params });
  if (!response.data.success || response.data.data === undefined) {
    throw new Error(response.data.error ?? 'Request failed');
  }
  return response.data.data;
}

export async function postData<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.post<Envelope<T>>(url, body ?? {});
  if (!response.data.success || response.data.data === undefined) {
    throw new Error(response.data.error ?? 'Request failed');
  }
  return response.data.data;
}

export async function patchData<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.patch<Envelope<T>>(url, body ?? {});
  if (!response.data.success || response.data.data === undefined) {
    throw new Error(response.data.error ?? 'Request failed');
  }
  return response.data.data;
}

export async function deleteData<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.delete<Envelope<T>>(url, body === undefined ? undefined : { data: body });
  if (!response.data.success || response.data.data === undefined) {
    throw new Error(response.data.error ?? 'Request failed');
  }
  return response.data.data;
}

export function apiErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<{ error?: string }>;
  const status = axiosError?.response?.status;
  // A 5xx is our fault, not the learner's, and its text may be a raw internal
  // message. Show something a person can act on instead.
  if (status && status >= 500) return i18n.t('errors.startingUp');
  const serverMessage = axiosError?.response?.data?.error;
  if (serverMessage) return serverMessage;
  if (axiosError?.code === 'ERR_NETWORK') return i18n.t('errors.network');
  if (error instanceof Error && error.message) return error.message;
  return i18n.t('errors.generic');
}
