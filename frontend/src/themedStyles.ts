import { useMemo } from 'react';

import { useColorMode } from '@/themeMode';

const BACKGROUND_MAP: Record<string, string> = {
  '#f3f6fb': '#0b1120',
  '#ffffff': '#111827',
  '#fff': '#111827',
  '#f8fafc': '#0f172a',
  '#f1f5f9': '#1e293b',
  '#eff6ff': '#172554',
  '#dbeafe': '#1e3a5f',
  '#e0e7ff': '#252a56',
  '#ede9fe': '#2e1f52',
  '#fce7f3': '#3a1c2d',
  '#cffafe': '#123a46',
  '#fef3c7': '#3b2f12',
  '#ffedd5': '#3a2415',
  '#d1fae5': '#123a30',
  '#fee2e2': '#3b1d22',
  '#fef2f2': '#3b1d22',
  '#fff1f2': '#3b1d22',
  '#ecfdf5': '#0f2f26',
  '#f0fdf4': '#0f2f26',
  '#f5f3ff': '#241c4a',
  '#fff7ed': '#3a2415',
  '#faf5ff': '#241c4a',
  '#fdf2f8': '#3a1c2d',
  '#ffe4e6': '#3a1c2d',
  '#f3e8ff': '#2e1f52',
  '#e2e8f0': '#1e293b',
  '#eef2ff': '#1e293b',
  '#fbf7ee': '#18181b',
  '#f3f4f6': '#1e293b',
  '#fafafa': '#111827',
};

const TEXT_MAP: Record<string, string> = {
  '#0f172a': '#f8fafc',
  '#1f2937': '#f1f5f9',
  '#111827': '#f8fafc',
  '#334155': '#cbd5e1',
  '#475569': '#cbd5e1',
  '#64748b': '#94a3b8',
  '#94a3b8': '#a8b3c4',
  '#2563eb': '#60a5fa',
  '#1d4ed8': '#93c5fd',
  '#4338ca': '#a5b4fc',
  '#7c3aed': '#a78bfa',
  '#6d28d9': '#c4b5fd',
  '#7e22ce': '#d8b4fe',
  '#0e7490': '#22d3ee',
  '#b45309': '#fbbf24',
  '#92400e': '#fbbf24',
  '#c2410c': '#fb923c',
  '#d97706': '#fbbf24',
  '#047857': '#34d399',
  '#059669': '#34d399',
  '#be185d': '#f472b6',
  '#be123c': '#fb7185',
  '#dc2626': '#f87171',
  '#000000': '#f8fafc',
  '#000': '#f8fafc',
  '#ffffff': '#ffffff',
  '#f8fafc': '#f8fafc',
};

const BORDER_MAP: Record<string, string> = {
  '#e2e8f0': '#334155',
  '#ffffff': '#334155',
  '#fff': '#334155',
  '#e5e7eb': '#374151',
  '#cbd5e1': '#475569',
  '#94a3b8': '#64748b',
  '#f1f5f9': '#1e293b',
  '#2563eb': '#60a5fa',
  '#bfdbfe': '#1e3a8a',
  '#fecdd3': '#7f1d1d',
  '#fde68a': '#4a3a14',
  '#f3e8ff': '#4c1d95',
  '#dbeafe': '#334155',
  '#e0e7ff': '#334155',
  '#cffafe': '#334155',
  '#fce7f3': '#334155',
  '#fef3c7': '#334155',
  '#d1fae5': '#334155',
  '#ffedd5': '#334155',
  '#ede9fe': '#334155',
  '#eef2ff': '#334155',
  '#f8fafc': '#334155',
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
