import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useColorMode } from '@/themeMode';

export default function TabsLayout() {
  const { colors } = useColorMode();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home-variant-outline" color={typeof color === 'string' ? color : colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: 'AI 助手',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="robot-outline" color={typeof color === 'string' ? color : colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: '赚钱',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cash-multiple" color={typeof color === 'string' ? color : colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookshelf"
        options={{
          title: '书架',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="bookshelf" color={typeof color === 'string' ? color : colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-outline" color={typeof color === 'string' ? color : colors.textMuted} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
