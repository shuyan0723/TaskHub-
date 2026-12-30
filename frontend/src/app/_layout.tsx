import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth/AuthContext';
import { GlobalWebStyles } from '@/components/GlobalWebStyles';
import { ScreenLoader } from '@/components/ScreenLoader';
import { ToastHost } from '@/components/ToastHost';
import { ColorModeProvider } from '@/themeMode';

export default function RootLayout() {
  const [iconFontLoaded, iconFontError] =
    useFonts(MaterialCommunityIcons.font);

  return (
    <SafeAreaProvider>
      <GlobalWebStyles />
      <ColorModeProvider>
        {!iconFontLoaded && !iconFontError ? (
          <ScreenLoader />
        ) : (
          <AuthProvider>
            <ThemeProvider value={DefaultTheme}>
              <Stack screenOptions={{ headerShown: false }} />
              <ToastHost />
            </ThemeProvider>
          </AuthProvider>
        )}
      </ColorModeProvider>
    </SafeAreaProvider>
  );
}
