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
  background: '#fbf6ee',
  surface: '#ffffff',
  primary: '#b45309',
  header: '#b45309',
  danger: '#dc2626',
  text: '#2b1d16',
  textMuted: '#8a6a55',
  border: '#eadccf',
};

export const darkColors: AppColors = {
  background: '#17110e',
  surface: '#221a15',
  primary: '#fbbf24',
  header: '#7c2d12',
  danger: '#f87171',
  text: '#fbf1e6',
  textMuted: '#c6ab97',
  border: '#3e3027',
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
      onPrimary: mode === 'dark' ? '#2b1d16' : '#ffffff',
      primaryContainer: mode === 'dark' ? '#4a2a18' : '#ffedd5',
      onPrimaryContainer: mode === 'dark' ? '#fed7aa' : '#7c2d12',
      secondary: mode === 'dark' ? '#fbbf24' : '#c2410c',
      onSecondary: mode === 'dark' ? '#2b1d16' : '#ffffff',
      background: palette.background,
      onBackground: palette.text,
      surface: palette.surface,
      onSurface: palette.text,
      surfaceVariant: mode === 'dark' ? '#33261e' : '#f6ebdd',
      onSurfaceVariant: palette.textMuted,
      outline: palette.border,
      outlineVariant: palette.border,
      error: palette.danger,
      onError: '#ffffff',
    },
  };
}

export const appTheme: MD3Theme = createPaperTheme('light');
