import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
    key: 'posts',
    label: '我的帖子',
    icon: 'post-outline',
    route: '/my-posts',
    color: '#047857',
    tint: '#d1fae5',
  },
  {
    key: 'game',
    label: '游戏中心',
    icon: 'gamepad-variant-outline',
    route: '/game',
    color: '#991b1b',
    tint: '#fee2e2',
  },
  {
    key: 'novels',
    label: '我的小说',
    icon: 'notebook-edit-outline',
    route: '/my-novels',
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
    readingCount: number;
    wantCount: number;
    finishedCount: number;
    todayReadingSeconds: number;
    coinBalance: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    const [shelf, reward] = await Promise.all([
      shelfApi.list().catch(() => null),
      rewardsApi.summary().catch(() => null),
    ]);
    if (!shelf && !reward) {
      // 统计信息加载失败不阻塞个人资料页。
      return;
    }
    setStats((prev) => ({
      shelfCount: shelf ? shelf.length : prev?.shelfCount ?? 0,
      readingCount: shelf
        ? shelf.filter((item) => item.status === 'READING').length
        : prev?.readingCount ?? 0,
      wantCount: shelf
        ? shelf.filter((item) => item.status === 'WANT_TO_READ').length
        : prev?.wantCount ?? 0,
      finishedCount: shelf
        ? shelf.filter((item) => item.status === 'FINISHED').length
        : prev?.finishedCount ?? 0,
      todayReadingSeconds: reward ? reward.todayReadingSeconds : prev?.todayReadingSeconds ?? 0,
      coinBalance: reward ? reward.coinBalance : prev?.coinBalance ?? 0,
    }));
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadStats();
    } finally {
      setRefreshing(false);
    }
  }, [loadStats]);

  useFocusEffect(
    useCallback(() => {
      void loadStats();
    }, [loadStats]),
  );

  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();
  const avatarUri = resolveAssetUrl(user?.avatarUrl);
  const shelfTotal = stats?.shelfCount ?? 0;
  const shelfLegend = [
    { label: '在读', count: stats?.readingCount ?? 0, color: colors.primary },
    { label: '想读', count: stats?.wantCount ?? 0, color: '#f59e0b' },
    { label: '已读', count: stats?.finishedCount ?? 0, color: '#10b981' },
  ];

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
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 88 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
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
            <View style={styles.editPill}>
              <MaterialCommunityIcons name="pencil-outline" size={13} color={colors.primary} />
              <Text style={styles.editPillText}>编辑资料</Text>
            </View>
          </Card.Content>
        </Pressable>
      </Card>

      <Pressable
        onPress={() => router.push('/reading-stats')}
        accessibilityRole="button"
        accessibilityLabel="查看阅读明细"
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <View style={styles.overviewHeader}>
              <Text variant="titleSmall" style={styles.cardTitle}>
                阅读概览
              </Text>
              <View style={styles.overviewMore}>
                <Text style={styles.overviewMoreText}>查看明细</Text>
                <MaterialCommunityIcons name="chevron-right" size={18} color={COLORS.textMuted} />
              </View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats ? stats.shelfCount : '—'}</Text>
                <Text style={styles.statLabel}>书架</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {stats ? formatReadingTime(stats.todayReadingSeconds) : '—'}
                </Text>
                <Text style={styles.statLabel}>今日阅读</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {stats ? stats.coinBalance.toLocaleString() : '—'}
                </Text>
                <Text style={styles.statLabel}>金币</Text>
              </View>
            </View>

            <View style={styles.shelfOverview}>
              {shelfTotal > 0 ? (
                <>
                  <View style={styles.shelfBar}>
                    {shelfLegend.map((item) =>
                      item.count > 0 ? (
                        <View
                          key={item.label}
                          style={[styles.shelfBarSegment, { flex: item.count, backgroundColor: item.color }]}
                        />
                      ) : null,
                    )}
                  </View>
                  <View style={styles.shelfLegendRow}>
                    {shelfLegend.map((item) => (
                      <View key={item.label} style={styles.shelfLegendItem}>
                        <View style={[styles.shelfLegendDot, { backgroundColor: item.color }]} />
                        <Text style={styles.shelfLegendText}>
                          {item.label} {item.count}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <View style={styles.emptyShelf}>
                  <Text style={styles.emptyShelfText}>
                    {stats ? '书架还空着，去挑一本喜欢的书吧' : '正在整理你的阅读足迹…'}
                  </Text>
                  {stats ? (
                    <MaterialCommunityIcons name="chevron-right" size={18} color={COLORS.textMuted} />
                  ) : null}
                </View>
              )}
            </View>
          </Card.Content>
        </Card>
      </Pressable>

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
        hitSlop={8}
        style={({ pressed }) => [
          styles.postFab,
          { bottom: insets.bottom + 16 },
          pressed && styles.postFabPressed,
        ]}
      >
        <LinearGradient
          colors={isDark ? ['#3b82f6', '#6366f1'] : ['#2563eb', '#4f46e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.postFabGradient}
        >
          <MaterialCommunityIcons name="pencil-plus" size={20} color="#ffffff" />
        </LinearGradient>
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
  postFab: {
    position: 'absolute',
    right: 16,
    zIndex: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    shadowColor: '#1d4ed8',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  postFabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  postFabPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.94 }],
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
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#eff6ff',
  },
  editPillText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  profileChevron: {
    position: 'absolute',
    right: 4,
    top: 18,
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
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  overviewMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  overviewMoreText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  cardTitle: {
    color: COLORS.text,
    fontWeight: '700',
  },
  shelfOverview: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  shelfBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
  },
  shelfBarSegment: {
    height: '100%',
  },
  shelfLegendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 10,
  },
  shelfLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shelfLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  shelfLegendText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  emptyShelf: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyShelfText: {
    flex: 1,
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
});
