import React from 'react';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth/AuthContext';
import { ToastHost } from '@/components/ToastHost';
import { ColorModeProvider } from '@/themeMode';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ColorModeProvider>
        <AuthProvider>
          <ThemeProvider value={DefaultTheme}>
            <Stack screenOptions={{ headerShown: false }} />
            <ToastHost />
          </ThemeProvider>
        </AuthProvider>
      </ColorModeProvider>
    </SafeAreaProvider>
  );
}
