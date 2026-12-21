import type { TaskPriority, TaskStatus } from '@/types/task';

export const STATUS_OPTIONS: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export const PRIORITY_OPTIONS: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: '待办',
  IN_PROGRESS: '进行中',
  DONE: '已完成',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: '低',
  MEDIUM: '中',
  HIGH: '高',
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
  TODO: '#64748b',
  IN_PROGRESS: '#2563eb',
  DONE: '#16a34a',
};

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  LOW: '#64748b',
  MEDIUM: '#d97706',
  HIGH: '#dc2626',
};

export const SORT_OPTIONS = [
  { value: 'createdAt', label: '创建时间' },
  { value: 'updatedAt', label: '更新时间' },
  { value: 'dueDate', label: '截止时间' },
  { value: 'title', label: '标题' },
  { value: 'priority', label: '优先级' },
] as const;

export type SortBy = (typeof SORT_OPTIONS)[number]['value'];

export type SortDir = 'asc' | 'desc';

export const SORT_DIR_OPTIONS: { value: SortDir; label: string }[] = [
  { value: 'desc', label: '降序' },
  { value: 'asc', label: '升序' },
];
