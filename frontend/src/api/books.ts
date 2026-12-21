import { get } from './http';
import type { PageResponse } from '@/types/api';
import type { Book, BookListParams, ChapterContent, ChapterSummary } from '@/types/book';

export const booksApi = {
  list: (params: BookListParams) => get<PageResponse<Book>>('/api/books', params),
  getById: (id: number) => get<Book>(`/api/books/${id}`),
  chapters: (id: number) => get<ChapterSummary[]>(`/api/books/${id}/chapters`),
  chapter: (bookId: number, chapterId: number) =>
    get<ChapterContent>(`/api/books/${bookId}/chapters/${chapterId}`),
};
