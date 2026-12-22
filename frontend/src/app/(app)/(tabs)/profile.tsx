import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Avatar, Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { rewardsApi } from '@/api/rewards';
import { shelfApi } from '@/api/shelf';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { confirmAction } from '@/utils/dialogs';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<{
    shelfCount: number;
    readingCount: number;
    finishedCount: number;
    todayReadingSeconds: number;
    coinBalance: number;
  } | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const [shelf, reward] = await Promise.all([shelfApi.list(), rewardsApi.summary()]);
      setStats({
        shelfCount: shelf.length,
        readingCount: shelf.filter((item) => item.status === 'READING').length,
        finishedCount: shelf.filter((item) => item.status === 'FINISHED').length,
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

  function handleLogout() {
    confirmAction('退出登录', '确定退出当前账号吗？', '退出', async () => {
      await logout();
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 32 }]}
    >
      <Text variant="headlineSmall" style={styles.title}>
        我的
      </Text>

      <Pressable
        onPress={() => router.push('/profile-edit')}
        accessibilityRole="button"
        accessibilityLabel="编辑个人资料和头像"
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <Card style={styles.card} mode="outlined">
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
            <Text variant="bodySmall" style={styles.email}>
              {user?.email}
            </Text>
            {user?.bio ? (
              <Text variant="bodySmall" style={styles.bio}>
                {user.bio}
              </Text>
            ) : null}
          </Card.Content>
        </Card>
      </Pressable>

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

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          <Pressable onPress={() => router.push('/bookshelf')} style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: '#dbeafe' }]}>
              <MaterialCommunityIcons name="bookshelf" size={20} color="#2563eb" />
            </View>
            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>我的书架</Text>
              <Text style={styles.menuDescription}>
                共 {stats?.shelfCount ?? 0} 本 · 在读 {stats?.readingCount ?? 0} · 已读 {stats?.finishedCount ?? 0}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </Pressable>
          <View style={styles.menuDivider} />
          <Pressable onPress={() => router.push('/rewards')} style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: '#fef3c7' }]}>
              <MaterialCommunityIcons name="cash-multiple" size={20} color="#b45309" />
            </View>
            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>金币账户</Text>
              <Text style={styles.menuDescription}>余额 {stats?.coinBalance ?? 0} 金币</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </Pressable>
        </Card.Content>
      </Card>

      <Button mode="outlined" onPress={handleLogout} icon="logout" style={styles.logout}>
        退出登录
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    marginBottom: 20,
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
  email: {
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
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitle: {
    color: COLORS.text,
    fontWeight: '600',
  },
  menuDescription: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
    marginLeft: 50,
  },
  logout: {
    marginTop: 8,
  },
});
