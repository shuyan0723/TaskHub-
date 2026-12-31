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
      primary: '#b45309',
      onPrimary: '#ffffff',
      link: '#fbbf24',
      soft: '#3a2415',
      onSoft: '#fdba74',
      gold: '#fbbf24',
      goldSoft: '#3b2f12',
      onGoldSoft: '#fbbf24',
    };
  }
  return {
    primary: '#b45309',
    onPrimary: '#ffffff',
    link: '#b45309',
    soft: '#ffedd5',
    onSoft: '#7c2d12',
    gold: '#b45309',
    goldSoft: '#fef3c7',
    onGoldSoft: '#92400e',
  };
}
