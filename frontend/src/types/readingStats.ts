import type { Book } from './book';

export interface ReadingBookItem {
  book: Book;
  readingSeconds: number;
  coinsEarned: number;
  lastReadAt: string | null;
}

export interface ReadingStatsSummary {
  totalReadingSeconds: number;
  totalCoinsEarned: number;
  todayReadingSeconds: number;
  bookCount: number;
  books: ReadingBookItem[];
}
