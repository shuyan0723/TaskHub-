import { del, get, put } from './http';
import type { ReadingHistoryItem, ReadingProgress, ShelfItem, ShelfStatus } from '@/types/shelf';

export const shelfApi = {
  list: (status?: ShelfStatus) =>
    get<ShelfItem[]>('/api/shelf', status ? { status } : undefined),
  getItem: (bookId: number) => get<ShelfItem | null>(`/api/shelf/${bookId}`),
  setStatus: (bookId: number, status: ShelfStatus) =>
    put<ShelfItem>(`/api/shelf/${bookId}`, { status }),
  remove: (bookId: number) => del<void>(`/api/shelf/${bookId}`),
  getProgress: (bookId: number) => get<ReadingProgress | null>(`/api/books/${bookId}/progress`),
  saveProgress: (bookId: number, chapterId: number, pageIndex = 0) =>
    put<ReadingProgress>(`/api/books/${bookId}/progress`, { chapterId, pageIndex }),
  history: () => get<ReadingHistoryItem[]>('/api/reading-history'),
};
