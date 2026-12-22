export interface RewardTransaction {
  id: number;
  amount: number;
  type: 'READING' | 'CHECKIN' | string;
  description: string | null;
  createdAt: string;
}

export interface RewardTask {
  code: string;
  title: string;
  requiredSeconds: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface CheckinDay {
  date: string;
  label: string;
  reward: number;
  checked: boolean;
  today: boolean;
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
  tasks: RewardTask[];
  checkinCalendar: CheckinDay[];
}
