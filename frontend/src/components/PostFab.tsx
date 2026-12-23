import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColorMode } from '@/themeMode';

/**
 * 发帖悬浮按钮。固定在同一位置，供“我的”和“书架”页面共用。
 */
export function PostFab() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark } = useColorMode();

  return (
    <Pressable
      onPress={() => router.push('/post-create')}
      accessibilityRole="button"
      accessibilityLabel="发帖子"
      hitSlop={8}
      style={({ pressed }) => [
        styles.fab,
        { bottom: insets.bottom + 18 },
        pressed && styles.fabPressed,
      ]}
    >
      <LinearGradient
        colors={isDark ? ['#3b82f6', '#6366f1'] : ['#2563eb', '#4f46e5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <MaterialCommunityIcons name="pencil-plus" size={25} color="#ffffff" />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    zIndex: 20,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#2563eb',
    shadowColor: '#1d4ed8',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  fabPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
  },
});
