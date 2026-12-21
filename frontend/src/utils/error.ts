import { ApiError } from '@/api/http';

export function getErrorMessage(error: unknown, fallback = '操作失败，请重试'): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return fallback;
}
