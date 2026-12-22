export interface RewardTransaction {
  id: number;
  amount: number;
  type: 'READING' | 'CHECKIN' | string;
  description: string | null;
  createdAt: string;
}

export interface RewardSummary {
  coinBalance: number;
  totalEarned: number;
  todayReadingSeconds: number;
  todayCoins: number;
  dailyCoinLimit: number;
  coinsPerMinute: number;
  dailyReadingMinutes: number;
  checkinReward: number;
  coinsPerYuan: number;
  estimatedCashYuan: number;
  checkedInToday: boolean;
  recentTransactions: RewardTransaction[];
}
