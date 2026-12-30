import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { PaperProvider } from 'react-native-paper';

import {
  createPaperTheme,
  getColors,
  setActivePalette,
  type AppColors,
  type ThemeMode,
} from '@/theme';

const THEME_KEY = 'bookhub_theme_mode';

interface WebStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface ColorModeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppColors;
  toggleMode: () => void;
}

const ColorModeContext = createContext<ColorModeContextValue | undefined>(undefined);

function getWebStorage(): WebStorage | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  const globalObject = globalThis as unknown as { localStorage?: WebStorage };
  return globalObject.localStorage ?? null;
}

async function readThemeMode(): Promise<ThemeMode> {
  try {
    const webStorage = getWebStorage();
    const stored = webStorage
      ? webStorage.getItem(THEME_KEY)
      : await SecureStore.getItemAsync(THEME_KEY);
    return stored === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

async function writeThemeMode(mode: ThemeMode): Promise<void> {
  try {
    const webStorage = getWebStorage();
    if (webStorage) {
      webStorage.setItem(THEME_KEY, mode);
    } else {
      await SecureStore.setItemAsync(THEME_KEY, mode);
    }
  } catch {
    // 主题偏好保存失败不影响当前切换。
  }
}

function initialMode(): ThemeMode {
  const webStorage = getWebStorage();
  if (webStorage?.getItem(THEME_KEY) === 'dark') {
    setActivePalette('dark');
    return 'dark';
  }
  return 'light';
}

export function ColorModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    let active = true;
    void readThemeMode().then((stored) => {
      if (!active) {
        return;
      }
      setActivePalette(stored);
      setMode(stored);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  const toggleMode = useCallback(() => {
    const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
    setActivePalette(next);
    setMode(next);
    void writeThemeMode(next);
  }, [mode]);

  const paperTheme = useMemo(() => createPaperTheme(mode), [mode]);
  const value = useMemo<ColorModeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: getColors(mode),
      toggleMode,
    }),
    [mode, toggleMode],
  );

  return (
    <ColorModeContext.Provider value={value}>
      <PaperProvider theme={paperTheme}>
        {children}
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      </PaperProvider>
    </ColorModeContext.Provider>
  );
}

export function useColorMode(): ColorModeContextValue {
  const context = useContext(ColorModeContext);
  if (!context) {
    throw new Error('useColorMode 必须在 ColorModeProvider 内使用');
  }
  return context;
}
