import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Avatar, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { rewardsApi } from '@/api/rewards';
import { shelfApi } from '@/api/shelf';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { useColorMode } from '@/themeMode';
import { useThemedStyles } from '@/themedStyles';

const GRID_ITEMS = [
  {
    key: 'shelf',
    label: '我的书架',
    icon: 'bookshelf',
    route: '/bookshelf',
    color: '#2563eb',
    tint: '#dbeafe',
  },
  {
    key: 'coins',
    label: '金币账户',
    icon: 'cash-multiple',
    route: '/rewards',
    color: '#b45309',
    tint: '#fef3c7',
  },
  {
    key: 'checkin',
    label: '每日签到',
    icon: 'calendar-check',
    route: '/earn',
    color: '#047857',
    tint: '#d1fae5',
  },
  {
    key: 'tasks',
    label: '阅读任务',
    icon: 'clipboard-check-outline',
    route: '/earn',
    color: '#c2410c',
    tint: '#ffedd5',
  },
  {
    key: 'ai',
    label: 'AI 助手',
    icon: 'robot-outline',
    route: '/ai',
    color: '#7c3aed',
    tint: '#ede9fe',
  },
  {
    key: 'home',
    label: '发现好书',
    icon: 'book-open-page-variant-outline',
    route: '/',
    color: '#0e7490',
    tint: '#cffafe',
  },
  {
    key: 'history',
    label: '历史记录',
    icon: 'history',
    route: '/history',
    color: '#be185d',
    tint: '#fce7f3',
  },
  {
    key: 'help',
    label: '帮助中心',
    icon: 'help-circle-outline',
    route: '/help',
    color: '#475569',
    tint: '#e2e8f0',
  },
  {
    key: 'about',
    label: '关于 BookHub',
    icon: 'information-outline',
    route: '/about',
    color: '#4338ca',
    tint: '#e0e7ff',
  },
] as const;

export default function ProfileScreen() {
  const styles = useThemedStyles(baseStyles);
  const { isDark, colors, toggleMode } = useColorMode();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [stats, setStats] = useState<{
    shelfCount: number;
    todayReadingSeconds: number;
    coinBalance: number;
  } | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const [shelf, reward] = await Promise.all([shelfApi.list(), rewardsApi.summary()]);
      setStats({
        shelfCount: shelf.length,
        todayReadingSeconds: reward.todayReadingSeconds,
        coinBalance: reward.coinBalance,
      });
    } catch {
      // 统计信息加载失败不阻塞个人资料页。
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadStats();
    }, [loadStats]),
  );

  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();
  const avatarUri = resolveAssetUrl(user?.avatarUrl);

  function formatReadingTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes > 0) {
      return `${minutes} 分`;
    }
    return `${seconds} 秒`;
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 32 }]}
      >
      <View style={styles.titleRow}>
        <Text variant="headlineSmall" style={styles.title}>
          我的
        </Text>
        <Pressable
          onPress={toggleMode}
          accessibilityRole="button"
          accessibilityLabel={isDark ? '切换到日间模式' : '切换到夜间模式'}
          style={({ pressed }) => [styles.modeButton, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons
            name={isDark ? 'white-balance-sunny' : 'weather-night'}
            size={22}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <Card style={styles.card} mode="outlined">
        <Pressable
          onPress={() => router.push('/profile-edit')}
          accessibilityRole="button"
          accessibilityLabel="编辑个人资料和头像"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <Card.Content style={styles.profile}>
            <MaterialCommunityIcons
              name="chevron-right"
              size={26}
              color={COLORS.textMuted}
              style={styles.profileChevron}
            />
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" transition={200} />
            ) : (
              <Avatar.Text
                size={86}
                label={initial}
                style={styles.avatar}
                labelStyle={styles.avatarLabel}
              />
            )}
            <Text variant="titleLarge" style={styles.name}>
              {displayName}
            </Text>
            <Text variant="bodySmall" style={styles.account}>
              账号：{user?.username ?? ''}
            </Text>
            {user?.bio ? (
              <Text variant="bodySmall" style={styles.bio}>
                {user.bio}
              </Text>
            ) : null}
          </Card.Content>
        </Pressable>
        <View style={styles.accountDivider} />
        <Pressable
          onPress={() => router.push('/account')}
          accessibilityRole="button"
          accessibilityLabel="切换账号"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <View style={styles.accountSwitchRow}>
            <View style={styles.accountSwitchIcon}>
              <MaterialCommunityIcons name="account-switch-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.accountSwitchText}>
              <Text style={styles.accountSwitchTitle}>切换账号</Text>
              <Text style={styles.accountSwitchHint}>修改密码、退出登录</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </View>
        </Pressable>
      </Card>

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.shelfCount ?? 0}</Text>
              <Text style={styles.statLabel}>书架</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatReadingTime(stats?.todayReadingSeconds ?? 0)}</Text>
              <Text style={styles.statLabel}>今日阅读</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{(stats?.coinBalance ?? 0).toLocaleString()}</Text>
              <Text style={styles.statLabel}>金币</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Text variant="titleMedium" style={styles.sectionTitle}>
        常用功能
      </Text>
      <Card style={styles.gridCard} mode="outlined">
        <Card.Content style={styles.gridContent}>
          <View style={styles.grid}>
            {GRID_ITEMS.map((item, index) => {
              const col = index % 3;
              const row = Math.floor(index / 3);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => router.push(item.route)}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  style={({ pressed }) => [
                    styles.gridItem,
                    col !== 2 && styles.gridItemRightBorder,
                    row < 2 && styles.gridItemBottomBorder,
                    pressed && styles.gridItemPressed,
                  ]}
                >
                  <View
                    style={[
                      styles.gridIcon,
                      { backgroundColor: isDark ? `${item.color}33` : item.tint },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={25}
                      color={isDark ? item.tint : item.color}
                    />
                  </View>
                  <Text style={styles.gridLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card.Content>
      </Card>

      </ScrollView>
      <Pressable
        onPress={() => router.push('/post-create')}
        accessibilityRole="button"
        accessibilityLabel="发帖子"
        style={({ pressed }) => [
          styles.postFab,
          { bottom: Math.max(insets.bottom, 8) + 66 },
          pressed && styles.postFabPressed,
        ]}
      >
        <MaterialCommunityIcons name="post-outline" size={22} color="#ffffff" />
      </Pressable>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  pressed: {
    opacity: 0.85,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  card: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  profile: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  profileChevron: {
    position: 'absolute',
    right: 4,
    top: 18,
  },
  accountDivider: {
    height: 1,
    marginHorizontal: 18,
    backgroundColor: COLORS.border,
  },
  accountSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  accountSwitchIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  accountSwitchText: {
    flex: 1,
  },
  accountSwitchTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  accountSwitchHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  avatar: {
    backgroundColor: '#dbeafe',
  },
  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#dbeafe',
  },
  avatarLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  name: {
    marginTop: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  account: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  bio: {
    marginTop: 10,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sectionTitle: {
    marginBottom: 10,
    color: COLORS.text,
    fontWeight: '700',
  },
  gridCard: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  gridContent: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '33.3333%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 4,
  },
  gridItemRightBorder: {
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  gridItemBottomBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  gridItemPressed: {
    backgroundColor: '#f8fafc',
  },
  gridIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridLabel: {
    marginTop: 8,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  postFab: {
    position: 'absolute',
    right: 18,
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  postFabPressed: {
    opacity: 0.82,
  },
});
