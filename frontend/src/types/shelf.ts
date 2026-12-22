import type { Book } from './book';

export type ShelfStatus = 'WANT_TO_READ' | 'READING' | 'FINISHED';

export interface ShelfItem {
  book: Book;
  status: ShelfStatus;
  chapterIndex: number | null;
  chapterTitle: string | null;
  updatedAt: string;
}

export interface ReadingProgress {
  bookId: number;
  chapterId: number;
  chapterIndex: number;
  pageIndex: number;
  chapterTitle: string | null;
  updatedAt: string;
}

export interface ReadingHistoryItem {
  book: Book;
  chapterId: number;
  chapterIndex: number;
  pageIndex: number;
  chapterTitle: string | null;
  updatedAt: string;
}

export const SHELF_STATUS_LABELS: Record<ShelfStatus, string> = {
  READING: '在读',
  WANT_TO_READ: '想读',
  FINISHED: '已读',
};
