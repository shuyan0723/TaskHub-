import React from 'react';
import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { ScreenLoader } from '@/components/ScreenLoader';

export default function AuthLayout() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return <ScreenLoader />;
  }
  if (user) {
    return <Redirect href="/tasks" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
