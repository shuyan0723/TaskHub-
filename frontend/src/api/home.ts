import { get } from './http';
import type { HomeData } from '@/types/book';

export const homeApi = {
  get: (page: number, size: number) => get<HomeData>('/api/home', { page, size }),
};
