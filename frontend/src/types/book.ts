import type { PageResponse } from './api';

export interface Book {
  id: number;
  title: string;
  description: string | null;
  coverUrl: string | null;
  language: string | null;
  wordCount: number | null;
  authors: string[];
  tags: string[];
  chapterCount: number;
  source: string | null;
  sourceId: string | null;
  sourceUrl: string | null;
  license: string | null;
  createdAt: string;
}

export interface BookListParams {
  page?: number;
  size?: number;
  keyword?: string;
  tag?: string;
  language?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface ChapterSummary {
  id: number;
  chapterIndex: number;
  title: string;
  wordCount: number | null;
}

export interface ChapterContent {
  chapterId: number;
  chapterIndex: number;
  title: string;
  content: string;
}

export interface HomeData {
  continueReading: Book[];
  recommendations: PageResponse<Book>;
}
