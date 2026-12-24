import { useColorMode } from '@/themeMode';

export interface RewardAccent {
  primary: string;
  onPrimary: string;
  link: string;
  soft: string;
  onSoft: string;
  gold: string;
  goldSoft: string;
  onGoldSoft: string;
}

export function useRewardAccent(): RewardAccent {
  const { isDark } = useColorMode();
  if (isDark) {
    return {
      primary: '#0f766e',
      onPrimary: '#ffffff',
      link: '#5eead4',
      soft: '#123a30',
      onSoft: '#5eead4',
      gold: '#fbbf24',
      goldSoft: '#3b2f12',
      onGoldSoft: '#fbbf24',
    };
  }
  return {
    primary: '#0f766e',
    onPrimary: '#ffffff',
    link: '#0f766e',
    soft: '#d1fae5',
    onSoft: '#065f46',
    gold: '#b45309',
    goldSoft: '#fef3c7',
    onGoldSoft: '#92400e',
  };
}
