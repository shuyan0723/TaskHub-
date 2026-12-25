import React, { useMemo } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, usePathname, useRouter } from 'expo-router';

import { useColorMode } from '@/themeMode';

const TAB_ROUTES = ['/', '/ai', '/rewards', '/bookshelf', '/profile'] as const;
const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 0.35;

function tabIndexFor(pathname: string): number {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return TAB_ROUTES.findIndex((route) => route === normalized);
}

function isHorizontalSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5;
}

export default function TabsLayout() {
  const { colors } = useColorMode();
  const pathname = usePathname();
  const router = useRouter();
  const tabIndex = tabIndexFor(pathname);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          isHorizontalSwipe(gesture.dx, gesture.dy),
        // Web 上 Pressable 的 click 可能在拖动结束后仍然触发。
        // 在非赚钱页捕获横向手势，避免滑动结束后误点卡片；
        // 赚钱页保留非捕获模式，让内部权益 pager 自行处理横向手势。
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          Platform.OS === 'web' &&
          pathname !== '/rewards' &&
          isHorizontalSwipe(gesture.dx, gesture.dy),
        onPanResponderRelease: (_event, gesture) => {
          if (tabIndex < 0) {
            return;
          }
          const swipeLeft =
            gesture.dx < -SWIPE_DISTANCE || gesture.vx < -SWIPE_VELOCITY;
          const swipeRight =
            gesture.dx > SWIPE_DISTANCE || gesture.vx > SWIPE_VELOCITY;
          if (swipeLeft && tabIndex < TAB_ROUTES.length - 1) {
            const target = TAB_ROUTES[tabIndex + 1];
            setTimeout(() => router.replace(target), 120);
          } else if (swipeRight && tabIndex > 0) {
            const target = TAB_ROUTES[tabIndex - 1];
            setTimeout(() => router.replace(target), 120);
          }
        },
      }),
    [pathname, router, tabIndex],
  );

  return (
    <View style={styles.root} {...panResponder.panHandlers}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
