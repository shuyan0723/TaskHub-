import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

import { clearToken, getToken, notifyUnauthorized } from '@/auth/tokenStore';
import type { ApiResponse } from '@/types/api';

export class ApiError extends Error {
  readonly code?: number;
  readonly status?: number;

  constructor(message: string, code?: number, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
export const API_BASE_URL = (configuredBaseUrl ?? 'http://localhost:8082').replace(/\/+$/, '');

export function resolveAssetUrl(path: string | null | undefined): string | undefined {
  if (!path) {
    return undefined;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

if (!configuredBaseUrl) {
  console.warn(
    '未配置 EXPO_PUBLIC_API_BASE_URL，使用 http://localhost:8082。真机调试请在 frontend/.env 中配置电脑的局域网 IP。',
  );
}

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

http.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const status = error.response?.status;
    const body = error.response?.data;

    if (status === 401) {
      await clearToken();
      notifyUnauthorized();
    }

    if (body && typeof body === 'object') {
      return Promise.reject(new ApiError(body.message || '请求失败', body.code, status));
    }

    const message =
      error.code === 'ECONNABORTED'
        ? '请求超时，请检查网络'
        : '网络错误，请检查后端地址和网络连接';
    return Promise.reject(new ApiError(message, undefined, status));
  },
);

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await http.request<ApiResponse<T>>(config);
  const body = response.data;
  if (!body || body.code !== 0) {
    throw new ApiError(body?.message ?? '请求失败', body?.code, response.status);
  }
  return body.data;
}

export function get<T>(url: string, params?: object): Promise<T> {
  return request<T>({ method: 'GET', url, params });
}

export function post<T>(url: string, data?: unknown): Promise<T> {
  return request<T>({ method: 'POST', url, data });
}

export function patch<T>(url: string, data?: unknown): Promise<T> {
  return request<T>({ method: 'PATCH', url, data });
}

export function put<T>(url: string, data?: unknown): Promise<T> {
  return request<T>({ method: 'PUT', url, data });
}

export function del<T>(url: string): Promise<T> {
  return request<T>({ method: 'DELETE', url });
}
