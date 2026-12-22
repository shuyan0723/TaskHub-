import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rewardsApi } from '@/api/rewards';
import { COLORS } from '@/theme';
import type { RewardSummary } from '@/types/reward';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function EarnCenterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [claimingTask, setClaimingTask] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const result = await rewardsApi.summary();
      setSummary(result);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载赚钱中心失败'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(loadedOnce.current ? 'silent' : 'initial');
    }, [load]),
  );

  async function handleCheckin() {
    if (checking || summary?.checkedInToday) {
      return;
    }
    setChecking(true);
    try {
      const result = await rewardsApi.checkin();
      setSummary(result);
      showMessage('签到成功', `已领取 ${result.checkinReward} 金币`);
    } catch (err) {
      showMessage('签到失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setChecking(false);
    }
  }

  async function handleClaimTask(code: string) {
    if (claimingTask) {
      return;
    }
    setClaimingTask(code);
    try {
      const result = await rewardsApi.claimTask(code);
      setSummary(result);
      showMessage('任务奖励已领取', '金币已经存入你的账户');
    } catch (err) {
      showMessage('领取失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setClaimingTask(null);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '赚钱中心',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#ffffff',
        }}
      />

      {loading && !summary ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error && !summary ? (
        <View style={styles.center}>
          <Text variant="titleMedium">赚钱中心加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>{error}</Text>
          <Button
            mode="contained"
            onPress={() => {
              void load('initial');
            }}
          >
            重试
          </Button>
        </View>
      ) : summary ? (
        <ScrollView
          style={styles.screen}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void load('refresh');
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>金币余额</Text>
              <MaterialCommunityIcons name="hand-coin-outline" size={24} color="#fde68a" />
            </View>
            <Text style={styles.balanceValue}>{summary.coinBalance.toLocaleString()}</Text>
            <Text style={styles.balanceCash}>约 ¥{summary.estimatedCashYuan.toFixed(2)}</Text>
          </View>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                每日签到
              </Text>
              <Text variant="bodySmall" style={styles.sectionHint}>
                每天签到都能领取金币
              </Text>
              <View style={styles.calendarRow}>
                {summary.checkinCalendar.map((day) => (
                  <View
                    key={day.date}
                    style={[styles.dayBox, day.today && styles.dayBoxToday]}
                  >
                    <Text style={styles.dayLabel}>{day.label}</Text>
                    <MaterialCommunityIcons
                      name={day.checked ? 'check-circle' : 'circle-outline'}
                      size={20}
                      color={day.checked ? '#059669' : '#cbd5e1'}
                    />
                    <Text style={styles.dayReward}>+{day.reward}</Text>
                  </View>
                ))}
              </View>
              <Button
                mode="contained"
                icon={summary.checkedInToday ? 'check-circle-outline' : 'calendar-check'}
                onPress={() => {
                  void handleCheckin();
                }}
                loading={checking}
                disabled={summary.checkedInToday || checking}
                style={styles.checkinButton}
              >
                {summary.checkedInToday ? '今日已签到' : `立即签到 +${summary.checkinReward} 金币`}
              </Button>
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                其他赚钱方法
              </Text>
              <View style={styles.methodRow}>
                <View style={[styles.methodIcon, { backgroundColor: '#dbeafe' }]}>
                  <MaterialCommunityIcons name="book-open-page-variant-outline" size={20} color="#2563eb" />
                </View>
                <View style={styles.methodText}>
                  <Text style={styles.methodTitle}>阅读赚金币</Text>
                  <Text style={styles.methodHint}>
                    每阅读 1 分钟 +{summary.coinsPerMinute} 金币，每天最多 {summary.dailyCoinLimit} 金币
                  </Text>
                </View>
                <Button
                  compact
                  mode="text"
                  onPress={() => router.push('/')}
                >
                  去阅读
                </Button>
              </View>
              {summary.tasks.map((task) => (
                <View key={task.code} style={styles.methodRow}>
                  <View style={[styles.methodIcon, { backgroundColor: '#fef3c7' }]}>
                    <MaterialCommunityIcons name="gift-outline" size={20} color="#b45309" />
                  </View>
                  <View style={styles.methodText}>
                    <Text style={styles.methodTitle}>{task.title}</Text>
                    <Text style={styles.methodHint}>
                      {task.claimed ? '今日已领取' : task.completed ? '已完成，可领取' : '完成阅读时长后领取'}
                    </Text>
                  </View>
                  <Button
                    compact
                    mode={task.claimed ? 'text' : 'contained-tonal'}
                    disabled={!task.completed || task.claimed || claimingTask !== null}
                    loading={claimingTask === task.code}
                    onPress={() => {
                      void handleClaimTask(task.code);
                    }}
                  >
                    {task.claimed ? '已领取' : `+${task.rewardCoins}`}
                  </Button>
                </View>
              ))}
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                金币规则
              </Text>
              <Text style={styles.ruleText}>阅读 1 分钟 +{summary.coinsPerMinute} 金币</Text>
              <Text style={styles.ruleText}>
                每日阅读最多 {summary.dailyCoinLimit} 金币（约 {summary.dailyReadingMinutes} 分钟）
              </Text>
              <Text style={styles.ruleText}>每日签到 +{summary.checkinReward} 金币</Text>
              <Text style={styles.ruleText}>{summary.coinsPerYuan} 金币 ≈ ¥1.00</Text>
            </Card.Content>
          </Card>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: COLORS.background,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  balanceCard: {
    backgroundColor: '#1d4ed8',
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
    overflow: 'hidden',
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    color: '#dbeafe',
    fontSize: 14,
  },
  balanceValue: {
    marginTop: 8,
    color: '#ffffff',
    fontSize: 38,
    fontWeight: '800',
  },
  balanceCash: {
    marginTop: 2,
    color: '#fde68a',
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionHint: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  calendarRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 14,
  },
  dayBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dayBoxToday: {
    borderColor: '#93c5fd',
    backgroundColor: '#eff6ff',
  },
  dayLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  dayReward: {
    marginTop: 4,
    color: '#b45309',
    fontSize: 11,
    fontWeight: '600',
  },
  checkinButton: {
    marginTop: 16,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  methodIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodText: {
    flex: 1,
  },
  methodTitle: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 14,
  },
  methodHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  ruleText: {
    marginTop: 8,
    color: '#475569',
    fontSize: 13,
  },
  errorBanner: {
    marginTop: 4,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorBannerText: {
    color: COLORS.danger,
    fontSize: 12,
  },
});
