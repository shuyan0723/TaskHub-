import { post } from './http';
import type { BookTestAnswers, BookTestResult } from '@/types/bookTest';

export const bookTestApi = {
  recommend: (answers: BookTestAnswers) =>
    post<BookTestResult>('/api/book-test/recommend', answers),
};
