import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const COLORS = {
  background: '#f3f6fb',
  surface: '#ffffff',
  primary: '#2563eb',
  danger: '#dc2626',
  text: '#0f172a',
  textMuted: '#64748b',
  border: '#e2e8f0',
} as const;

export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 12,
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    surface: COLORS.surface,
    error: COLORS.danger,
  },
};
