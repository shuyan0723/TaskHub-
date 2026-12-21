import { del, get, patch, post } from './http';
import type { PageResponse } from '@/types/api';
import type { Task, TaskCreateInput, TaskListParams, TaskUpdateInput } from '@/types/task';

export const tasksApi = {
  list: (params: TaskListParams) => get<PageResponse<Task>>('/api/tasks', params),
  getById: (id: number) => get<Task>(`/api/tasks/${id}`),
  create: (input: TaskCreateInput) => post<Task>('/api/tasks', input),
  update: (id: number, input: TaskUpdateInput) => patch<Task>(`/api/tasks/${id}`, input),
  remove: (id: number) => del<null>(`/api/tasks/${id}`),
};
