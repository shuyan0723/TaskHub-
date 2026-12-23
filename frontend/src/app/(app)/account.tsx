import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { confirmAction } from '@/utils/dialogs';

export default function AccountScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const displayName = user?.nickname || user?.username || '读者';

  function handleLogout() {
    confirmAction('退出登录', '确定退出当前账号吗？', '退出', async () => {
      await logout();
      router.replace('/login');
    });
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '切换账号',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
      >
        <Card style={styles.userCard} mode="outlined">
          <Card.Content style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{displayName.slice(0, 1).toUpperCase()}</Text>
            </View>
            <Text variant="titleLarge" style={styles.name}>
              {displayName}
            </Text>
            <Text variant="bodySmall" style={styles.account}>
              账号：{user?.username ?? ''}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.menuCard} mode="outlined">
          <Card.Content style={styles.menuContent}>
            <Pressable
              onPress={() => router.push('/my-posts')}
              accessibilityRole="button"
              accessibilityLabel="我的帖子"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons name="post-outline" size={22} color="#2563eb" />
              </View>
              <Text style={styles.rowTitle}>我的帖子</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              onPress={() => router.push('/change-password')}
              accessibilityRole="button"
              accessibilityLabel="修改密码"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons name="lock-reset" size={22} color="#b45309" />
              </View>
              <Text style={styles.rowTitle}>修改密码</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              onPress={handleLogout}
              accessibilityRole="button"
              accessibilityLabel="退出登录"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, styles.logoutIcon]}>
                <MaterialCommunityIcons name="logout" size={22} color={COLORS.danger} />
              </View>
              <Text style={[styles.rowTitle, styles.logoutText]}>退出登录</Text>
            </Pressable>
          </Card.Content>
        </Card>
      </ScrollView>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  userCard: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  userInfo: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
  },
  avatarText: {
    color: '#2563eb',
    fontSize: 26,
    fontWeight: '700',
  },
  name: {
    marginTop: 10,
    fontWeight: '700',
    color: COLORS.text,
  },
  account: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  menuContent: {
    paddingHorizontal: 0,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  logoutIcon: {
    backgroundColor: '#fff1f2',
  },
  rowTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  logoutText: {
    color: COLORS.danger,
  },
  divider: {
    height: 1,
    marginLeft: 64,
    backgroundColor: COLORS.border,
  },
  pressed: {
    opacity: 0.7,
  },
});
