import { useMemo } from 'react';

import { useColorMode } from '@/themeMode';

const BACKGROUND_MAP: Record<string, string> = {
  '#fbf6ee': '#17110e',
  '#fbf6ef': '#1b140f',
  '#fbf7ee': '#1b140f',
  '#f7f0e6': '#1e1712',
  '#f8f1e9': '#241b15',
  '#fff7ed': '#2a1d14',
  '#fff4e8': '#2e2117',
  '#ffedd5': '#3a2415',
  '#ffe5d2': '#3a2415',
  '#ffe8d2': '#3a2415',
  '#fde7d0': '#3a2415',
  '#ede9fe': '#3a2415',
  '#f3e8ff': '#331f15',
  '#f5f3ff': '#2d1d14',
  '#faf5ff': '#2d1d14',
  '#f8efe3': '#2b1e15',
  '#f7efe5': '#2b1e15',
  '#fffbf5': '#1d1510',
  '#fffaf4': '#1d1510',
  '#fdfaf5': '#1b140f',
  '#f6ebdd': '#2d2119',
  '#fff4e2': '#3a2415',
  '#ffffff': '#221a15',
  '#fff': '#221a15',
  '#f8fafc': '#17110e',
  '#f1f5f9': '#2a211a',
  '#eff6ff': '#2a1d14',
  '#dbeafe': '#3a2415',
  '#e0e7ff': '#3a2415',
  '#fce7f3': '#3a1c2d',
  '#cffafe': '#3b2f12',
  '#fef3c7': '#3b2f12',
  '#d1fae5': '#2e2b18',
  '#fee2e2': '#3b1d22',
  '#fef2f2': '#3b1d22',
  '#fff1f2': '#3b1d22',
  '#fff1eb': '#3b1d22',
  '#fde8e8': '#3b1d22',
  '#ffe4e6': '#3b1d22',
  '#ecfdf5': '#242314',
  '#f0fdf4': '#242314',
  '#fdf2f8': '#3a1c2d',
  '#e2e8f0': '#3e3027',
  '#e5e7eb': '#3e3027',
  '#eef2ff': '#2b1e15',
  '#eef2f8': '#1e1712',
  '#f3f6fb': '#17110e',
  '#f3f4f6': '#241b15',
  '#fafafa': '#1b140f',
  '#eadccf': '#33261e',
  '#eadfd3': '#33261e',
};

const TEXT_MAP: Record<string, string> = {
  '#2b1d16': '#fbf1e6',
  '#3b2a1e': '#f1e2d5',
  '#4d3a2c': '#e4cdbb',
  '#6b5140': '#d8beaa',
  '#8a6a55': '#c6ab97',
  '#b59b86': '#d8beaa',
  '#0f172a': '#fbf1e6',
  '#1f2937': '#f1e2d5',
  '#111827': '#fbf1e6',
  '#334155': '#e4cdbb',
  '#475569': '#d8beaa',
  '#64748b': '#c6ab97',
  '#94a3b8': '#b8a08b',
  '#2563eb': '#fb923c',
  '#1d4ed8': '#fdba74',
  '#4338ca': '#fbbf24',
  '#7c3aed': '#fbbf24',
  '#6d28d9': '#fdba74',
  '#7e22ce': '#fdba74',
  '#0e7490': '#fbbf24',
  '#60a5fa': '#fbbf24',
  '#93c5fd': '#f6c9a0',
  '#a5b4fc': '#f6cfa5',
  '#a78bfa': '#fbbf24',
  '#0f766e': '#fbbf24',
  '#9a3412': '#fdba74',
  '#c2410c': '#fb923c',
  '#92400e': '#fbbf24',
  '#d97706': '#fbbf24',
  '#a16207': '#fbbf24',
  '#7c2d12': '#fdba74',
  '#fbbf24': '#fbbf24',
  '#047857': '#34d399',
  '#059669': '#34d399',
  '#be185d': '#f472b6',
  '#be123c': '#fb7185',
  '#dc2626': '#f87171',
  '#000000': '#f8fafc',
  '#000': '#f8fafc',
  '#ffffff': '#ffffff',
  '#f8fafc': '#f8fafc',
  '#fbf6ef': '#fbf1e6',
  '#fff7ed': '#fdf3e6',
};

const BORDER_MAP: Record<string, string> = {
  '#eadccf': '#3e3027',
  '#eadfd3': '#3e3027',
  '#e2e8f0': '#3e3027',
  '#e5e7eb': '#3e3027',
  '#ffffff': '#3e3027',
  '#fff': '#3e3027',
  '#cbd5e1': '#5a4636',
  '#d8c4b2': '#5a4636',
  '#94a3b8': '#7f6553',
  '#f1f5f9': '#33261e',
  '#f7efe5': '#33261e',
  '#fbf6ef': '#33261e',
  '#f6ebdd': '#33261e',
  '#f3d5b0': '#4a3422',
  '#2563eb': '#fb923c',
  '#bfdbfe': '#5a3a22',
  '#fecdd3': '#7f1d1d',
  '#fde68a': '#4a3a14',
  '#f3e8ff': '#4a3a14',
  '#dbeafe': '#4a3a14',
  '#e0e7ff': '#4a3a14',
  '#cffafe': '#4a3a14',
  '#fce7f3': '#4a3a14',
  '#fef3c7': '#4a3a14',
  '#d1fae5': '#4a3a14',
  '#ffedd5': '#4a3a14',
  '#ede9fe': '#4a3a14',
  '#eef2ff': '#4a3a14',
  '#f8fafc': '#4a3a14',
  '#dc2626': '#f87171',
};

const COLOR_PROPERTIES = new Set([
  'color',
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderRightColor',
  'tintColor',
  'outlineColor',
  'textDecorationColor',
]);

function darkColor(property: string, value: string): string {
  const key = value.trim().toLowerCase();
  if (property === 'backgroundColor') {
    return BACKGROUND_MAP[key] ?? value;
  }
  if (property === 'color') {
    return TEXT_MAP[key] ?? value;
  }
  return BORDER_MAP[key] ?? value;
}

function transformStyle(style: object): object {
  const source = style as Record<string, unknown>;
  const next: Record<string, unknown> = { ...source };
  for (const property of COLOR_PROPERTIES) {
    const value = next[property];
    if (typeof value === 'string') {
      next[property] = darkColor(property, value);
    }
  }
  return next;
}

/**
 * StyleSheet.create 在模块加载时固化了颜色。深色模式时对样式对象做一次颜色映射，
 * 避免把所有页面改写成动态 StyleSheet。
 */
export function useThemedStyles<T extends Record<string, object>>(styles: T): T {
  const { isDark } = useColorMode();
  return useMemo(() => {
    if (!isDark) {
      return styles;
    }
    const result: Record<string, object> = {};
    for (const [name, style] of Object.entries(styles)) {
      result[name] = transformStyle(style);
    }
    return result as T;
  }, [isDark, styles]);
}
