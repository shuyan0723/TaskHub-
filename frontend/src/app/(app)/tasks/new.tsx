import React from 'react';
import { Stack, useRouter } from 'expo-router';

import { TaskForm } from '@/components/TaskForm';
import { COLORS } from '@/theme';

export default function NewTaskScreen() {
  const router = useRouter();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '新建任务',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#ffffff',
        }}
      />
      <TaskForm onSaved={() => router.back()} />
    </>
  );
}
