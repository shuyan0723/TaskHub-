import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export type ThemeMode = 'light' | 'dark';

export interface AppColors {
  background: string;
  surface: string;
  primary: string;
  header: string;
  danger: string;
  text: string;
  textMuted: string;
  border: string;
}

export const lightColors: AppColors = {
  background: '#f3f6fb',
  surface: '#ffffff',
  primary: '#2563eb',
  header: '#2563eb',
  danger: '#dc2626',
  text: '#0f172a',
  textMuted: '#64748b',
  border: '#e2e8f0',
};

export const darkColors: AppColors = {
  background: '#0b1120',
  surface: '#111827',
  primary: '#60a5fa',
  header: '#1e293b',
  danger: '#f87171',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  border: '#334155',
};

let activeMode: ThemeMode = 'light';

export function setActivePalette(mode: ThemeMode): void {
  activeMode = mode;
}

export function getColorMode(): ThemeMode {
  return activeMode;
}

export function getColors(mode: ThemeMode = activeMode): AppColors {
  return mode === 'dark' ? darkColors : lightColors;
}

/**
 * 保持原来的 COLORS.xxx 写法不变；普通组件里通过 getter 读取当前模式。
 * 静态 StyleSheet 中的颜色值会在 useThemedStyles 里做深色转换。
 */
export const COLORS: AppColors = {
  get background() {
    return getColors().background;
  },
  get surface() {
    return getColors().surface;
  },
  get primary() {
    return getColors().primary;
  },
  get header() {
    return getColors().header;
  },
  get danger() {
    return getColors().danger;
  },
  get text() {
    return getColors().text;
  },
  get textMuted() {
    return getColors().textMuted;
  },
  get border() {
    return getColors().border;
  },
};

export function createPaperTheme(mode: ThemeMode): MD3Theme {
  const palette = getColors(mode);
  const base = mode === 'dark' ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    roundness: 12,
    dark: mode === 'dark',
    colors: {
      ...base.colors,
      primary: palette.primary,
      onPrimary: '#ffffff',
      primaryContainer: mode === 'dark' ? '#1e3a8a' : '#dbeafe',
      onPrimaryContainer: mode === 'dark' ? '#dbeafe' : '#1e3a8a',
      secondary: mode === 'dark' ? '#a78bfa' : '#7c3aed',
      onSecondary: '#ffffff',
      background: palette.background,
      onBackground: palette.text,
      surface: palette.surface,
      onSurface: palette.text,
      surfaceVariant: mode === 'dark' ? '#1e293b' : '#eef2ff',
      onSurfaceVariant: palette.textMuted,
      outline: palette.border,
      outlineVariant: palette.border,
      error: palette.danger,
      onError: '#ffffff',
    },
  };
}

export const appTheme: MD3Theme = createPaperTheme('light');
