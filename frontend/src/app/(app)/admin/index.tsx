import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { Button } from 'react-native-paper';

import { useAuth } from '@/auth/AuthContext';
import { AdminTasksPanel } from '@/components/admin/AdminTasksPanel';
import { AdminUsersPanel } from '@/components/admin/AdminUsersPanel';
import { COLORS } from '@/theme';

export default function AdminScreen() {
  const { user } = useAuth();

  if (user?.role !== 'ADMIN') {
    return <Redirect href="/tasks" />;
  }

  return <AdminContent />;
}

function AdminContent() {
  const [tab, setTab] = useState<'users' | 'tasks'>('users');

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '管理后台',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        <View style={styles.tabs}>
          <Button
            mode={tab === 'users' ? 'contained' : 'outlined'}
            onPress={() => setTab('users')}
            style={styles.tabButton}
          >
            用户管理
          </Button>
          <Button
            mode={tab === 'tasks' ? 'contained' : 'outlined'}
            onPress={() => setTab('tasks')}
            style={styles.tabButton}
          >
            任务管理
          </Button>
        </View>
        <View style={styles.panel}>
          {tab === 'users' ? <AdminUsersPanel /> : <AdminTasksPanel />}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabs: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  tabButton: {
    flex: 1,
  },
  panel: {
    flex: 1,
  },
});
