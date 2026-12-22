import type { Book } from './book';

export interface RecommendationItem {
  book: Book;
  reason: string;
}

export interface RecommendationResponse {
  items: RecommendationItem[];
  page: number;
  size: number;
  total: number;
  hasMore: boolean;
}
