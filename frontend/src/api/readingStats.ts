import { get } from './http';
import type { ReadingStatsSummary } from '@/types/readingStats';

export const readingStatsApi = {
  summary: () => get<ReadingStatsSummary>('/api/reading-stats'),
};
