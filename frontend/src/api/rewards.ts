import { get, post } from './http';
import type { RewardSummary } from '@/types/reward';

export const rewardsApi = {
  summary: () => get<RewardSummary>('/api/rewards/summary'),
  recordReading: (seconds: number) => post<RewardSummary>('/api/rewards/reading', { seconds }),
  checkin: () => post<RewardSummary>('/api/rewards/checkin'),
  claimTask: (code: string) => post<RewardSummary>(`/api/rewards/tasks/${code}/claim`, {}),
};
