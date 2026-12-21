import { del, get, patch } from './http';
import type { PageResponse } from '@/types/api';
import type { Task, TaskListParams } from '@/types/task';
import type { User, UserRole } from '@/types/user';

export interface AdminUserListParams {
  page?: number;
  size?: number;
  keyword?: string;
}

export interface AdminTaskListParams extends TaskListParams {
  userId?: number;
}

export const adminApi = {
  listUsers: (params: AdminUserListParams) =>
    get<PageResponse<User>>('/api/admin/users', params),
  updateUserRole: (id: number, role: UserRole) =>
    patch<User>(`/api/admin/users/${id}/role`, { role }),
  listTasks: (params: AdminTaskListParams) =>
    get<PageResponse<Task>>('/api/admin/tasks', params),
  deleteTask: (id: number) => del<null>(`/api/admin/tasks/${id}`),
};
