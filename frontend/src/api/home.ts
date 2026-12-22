import { get } from './http';
import type { HomeData } from '@/types/book';

export interface HomeFilters {
  tag?: string;
  language?: string;
  keyword?: string;
}

export const homeApi = {
  get: (page: number, size: number, filters: HomeFilters = {}) =>
    get<HomeData>('/api/home', { page, size, ...filters }),
};
