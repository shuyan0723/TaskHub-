import React from 'react';
import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { ScreenLoader } from '@/components/ScreenLoader';

export default function Index() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return <ScreenLoader />;
  }

  return <Redirect href={user ? '/tasks' : '/login'} />;
}
