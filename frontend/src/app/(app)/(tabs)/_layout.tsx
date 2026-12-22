import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { COLORS } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home-variant-outline" color={typeof color === 'string' ? color : COLORS.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="booklists"
        options={{
          title: '书单',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="book-multiple-outline" color={typeof color === 'string' ? color : COLORS.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: 'AI 助手',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="robot-outline" color={typeof color === 'string' ? color : COLORS.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookshelf"
        options={{
          title: '书架',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="bookshelf" color={typeof color === 'string' ? color : COLORS.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-outline" color={typeof color === 'string' ? color : COLORS.textMuted} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
