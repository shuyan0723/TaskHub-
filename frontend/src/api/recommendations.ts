import { get } from './http';
import type { RecommendationResponse } from '@/types/recommendation';

export const recommendationsApi = {
  books: (page: number, size: number) =>
    get<RecommendationResponse>('/api/recommendations/books', { page, size }),
};
