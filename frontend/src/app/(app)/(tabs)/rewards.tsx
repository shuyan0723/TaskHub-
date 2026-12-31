import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rewardsApi } from '@/api/rewards';
import { RewardMall } from '@/components/RewardMall';
import { RewardOrders } from '@/components/RewardOrders';
import { RewardReadingGarden } from '@/components/RewardReadingGarden';
import { useRewardAccent } from '@/components/rewardAccent';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { useResponsive } from '@/responsive';
import { useColorMode } from '@/themeMode';
import type { RewardSummary, RewardTransaction } from '@/types/reward';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0 && seconds > 0) {
    return `${minutes} 分 ${seconds} 秒`;
  }
  if (minutes > 0) {
    return `${minutes} 分钟`;
  }
  return `${seconds} 秒`;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function transactionIcon(transaction: RewardTransaction) {
  if (transaction.type === 'MALL_ORDER') {
    return 'shopping-outline';
  }
  return transaction.type === 'CHECKIN' ? 'calendar-check' : 'book-open-page-variant-outline';
}

type RewardTab = 'center' | 'mall' | 'orders';

const REWARD_TABS: { key: RewardTab; label: string }[] = [
  { key: 'center', label: '福利中心' },
  { key: 'mall', label: '福利商城' },
  { key: 'orders', label: '我的订单' },
];

export default function RewardsScreen() {
  const styles = useThemedStyles(baseStyles);
  const { isDark } = useColorMode();
  const accent = useRewardAccent();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: viewportWidth } = useWindowDimensions();
  const { showSidebar, sidebarWidth } = useResponsive();
  const availableWidth = viewportWidth - (showSidebar ? sidebarWidth : 0);
  const pageWidth = Math.min(availableWidth, 1080);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [claimingTask, setClaimingTask] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);
  const pagerRef = useRef<ScrollViewInstance>(null);
  const scrollEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pagerHeight, setPagerHeight] = useState(0);
  const [activeTab, setActiveTab] = useState<RewardTab>('center');

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const data = await rewardsApi.summary();
      setSummary(data);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载金币信息失败'));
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
      const data = await rewardsApi.checkin();
      setSummary(data);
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
      const data = await rewardsApi.claimTask(code);
      setSummary(data);
    } catch (err) {
      showMessage('领取失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setClaimingTask(null);
    }
  }

  function selectTab(tab: RewardTab) {
    if (scrollEndTimer.current) {
      clearTimeout(scrollEndTimer.current);
      scrollEndTimer.current = null;
    }
    const index = Math.max(0, REWARD_TABS.findIndex((item) => item.key === tab));
    setActiveTab(tab);
    pagerRef.current?.scrollTo({ x: index * pageWidth, animated: true });
  }

  function handleOrderCreated() {
    selectTab('orders');
    void load('silent');
  }

  const handlePagerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    setPagerHeight((current) => (Math.abs(current - nextHeight) < 0.5 ? current : nextHeight));
  }, []);

  const handlePagerScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (scrollEndTimer.current) {
        clearTimeout(scrollEndTimer.current);
      }
      const offsetX = event.nativeEvent.contentOffset.x;
      scrollEndTimer.current = setTimeout(() => {
        scrollEndTimer.current = null;
        const index = Math.min(
          REWARD_TABS.length - 1,
          Math.max(0, Math.round(offsetX / Math.max(1, pageWidth))),
        );
        setActiveTab(REWARD_TABS[index].key);
      }, 160);
    },
    [pageWidth],
  );

  const hasSummary = summary !== null;

  useEffect(() => {
    if (!hasSummary || pagerHeight <= 0) {
      return;
    }
    const index = Math.max(0, REWARD_TABS.findIndex((tab) => tab.key === activeTab));
    pagerRef.current?.scrollTo({ x: index * pageWidth, animated: false });
    // 只在首次出现或尺寸变化时定位到当前 tab；点击/滑动由对应处理函数维护位置。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSummary, pagerHeight, pageWidth]);

  useEffect(() => {
    return () => {
      if (scrollEndTimer.current) {
        clearTimeout(scrollEndTimer.current);
      }
    };
  }, []);

  const pageTitle = activeTab === 'center'
    ? '福利中心'
    : activeTab === 'mall'
      ? '福利商城'
      : '我的订单';
  const pageIcon = activeTab === 'center'
    ? 'cash-multiple'
    : activeTab === 'mall'
      ? 'storefront-outline'
      : 'receipt-text-outline';

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <View>
          <Text variant="headlineMedium" style={styles.title}>
            {pageTitle}
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <MaterialCommunityIcons name={pageIcon} size={24} color="#b45309" />
        </View>
      </View>

      <View style={styles.tabBar}>
        {REWARD_TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => selectTab(tab.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              hitSlop={8}
              style={styles.tabButton}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !summary ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accent.link} />
          <Text variant="bodySmall" style={styles.loadingText}>
            正在查看金币账户…
          </Text>
        </View>
      ) : error && !summary ? (
        <View style={styles.center}>
          <Text variant="titleMedium">金币信息加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error}
          </Text>
          <Button
            mode="contained"
            buttonColor={accent.primary}
            textColor={accent.onPrimary}
            onPress={() => {
              void load('initial');
            }}
          >
            重试
          </Button>
        </View>
      ) : summary ? (
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={handlePagerScroll}
          onLayout={handlePagerLayout}
          style={styles.pager}
        >
        <View style={{ width: pageWidth, height: pagerHeight || undefined }}>
            <ScrollView
              style={styles.pageScroll}
              contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    void load('refresh');
                  }}
                  colors={[accent.link]}
                  tintColor={accent.link}
                />
              }
            >
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => router.push('/earn')}
            accessibilityRole="button"
            accessibilityLabel="查看签到和其他赚钱方法"
            style={({ pressed }) => [styles.balanceCard, pressed && styles.balancePressed]}
          >
            <View style={styles.balanceGlow} />
            <View style={styles.balanceHeader}>
              <View style={styles.balanceTitleGroup}>
                <View style={styles.balanceIconWrap}>
                  <MaterialCommunityIcons
                    name="hand-coin-outline"
                    size={18}
                    color={isDark ? '#fbbf24' : '#b45309'}
                  />
                </View>
                <Text style={styles.balanceLabel}>金币余额</Text>
              </View>
              <View style={styles.balanceCashPill}>
                <Text style={styles.balanceCash}>≈ ¥{summary.estimatedCashYuan.toFixed(2)}</Text>
              </View>
            </View>
            <View style={styles.balanceValueRow}>
              <Text style={styles.balanceValue}>{summary.coinBalance.toLocaleString()}</Text>
              <Text style={styles.balanceUnit}>金币</Text>
            </View>
            <View style={styles.balanceFooter}>
              <Text style={styles.balanceToday}>
                今日已赚 {summary.todayCoins} 金币
              </Text>
              <View style={styles.balanceMoreRow}>
                <Text style={[styles.balanceMore, { color: accent.link }]}>查看赚钱方法</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={accent.link} />
              </View>
            </View>
          </Pressable>

          <RewardReadingGarden
            summary={summary}
            checking={checking}
            onRead={() => router.push('/')}
            onCheckin={() => {
              void handleCheckin();
            }}
          />

          <Pressable
            onPress={() => router.push('/game')}
            accessibilityRole="button"
            accessibilityLabel="去玩游戏，玩游戏也能赚金币"
            style={({ pressed }) => [styles.gameEntry, pressed && styles.gameEntryPressed]}
          >
            <LinearGradient
              colors={isDark
                ? (['#2e2b18', '#2b1d16'] as const)
                : (['#fff3df', '#fff9f2', '#ffffff'] as const)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gameEntryGradient}
            >
              <View style={styles.gameGlow} />
              <View style={styles.gameIconBadge}>
                <MaterialCommunityIcons
                  name="gamepad-variant-outline"
                  size={26}
                  color={isDark ? '#fbbf24' : '#b45309'}
                />
              </View>
              <View style={styles.gameInfo}>
                <Text style={styles.gameTitle}>玩游戏也能赚金币</Text>
                <Text style={styles.gameHint} numberOfLines={2}>
                  去游戏中心体验剧情，边玩边赚
                </Text>
              </View>
              <View style={[styles.gameCta, { backgroundColor: accent.primary }]}>
                <Text style={[styles.gameCtaText, { color: accent.onPrimary }]}>去玩游戏</Text>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={15}
                  color={accent.onPrimary}
                />
              </View>
            </LinearGradient>
          </Pressable>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                今日任务
              </Text>
              {summary.tasks.map((task) => (
                <View key={task.code} style={styles.taskRow}>
                  <View style={styles.taskText}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.taskHint}>
                      已完成 {formatDuration(Math.min(summary.todayReadingSeconds, task.requiredSeconds))}
                      {task.completed && !task.claimed ? ' · 可领取' : ''}
                    </Text>
                  </View>
                  <Button
                    compact
                    mode={task.claimed ? 'text' : 'contained-tonal'}
                    disabled={!task.completed || task.claimed || claimingTask !== null}
                    loading={claimingTask === task.code}
                    buttonColor={task.claimed ? undefined : accent.soft}
                    textColor={task.claimed ? accent.link : accent.onSoft}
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
              <View style={styles.ruleRow}>
                <MaterialCommunityIcons name="book-open-page-variant-outline" size={18} color={accent.link} />
                <Text style={styles.ruleText}>
                  阅读 1 分钟 +{summary.coinsPerMinute} 金币
                </Text>
              </View>
              <View style={styles.ruleRow}>
                <MaterialCommunityIcons name="clock-outline" size={18} color="#b45309" />
                <Text style={styles.ruleText}>
                  每日最多 {summary.dailyCoinLimit} 金币（约 {summary.dailyReadingMinutes} 分钟）
                </Text>
              </View>
              <View style={styles.ruleRow}>
                <MaterialCommunityIcons name="calendar-check" size={18} color="#d97706" />
                <Text style={styles.ruleText}>
                  每日签到 +{summary.checkinReward} 金币
                </Text>
              </View>
              <View style={styles.ruleRow}>
                <MaterialCommunityIcons name="cash-multiple" size={18} color="#b45309" />
                <Text style={styles.ruleText}>
                  {summary.coinsPerYuan} 金币 ≈ ¥1.00，可在福利商城抵扣
                </Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                金币明细
              </Text>
              {summary.recentTransactions.length === 0 ? (
                <Text variant="bodySmall" style={styles.emptyText}>
                  还没有金币记录，去读一会儿书吧。
                </Text>
              ) : (
                summary.recentTransactions.map((transaction) => (
                  <View key={transaction.id} style={styles.transactionRow}>
                    <View style={styles.transactionIcon}>
                      <MaterialCommunityIcons
                        name={transactionIcon(transaction)}
                        size={18}
                        color={accent.onSoft}
                      />
                    </View>
                    <View style={styles.transactionText}>
                      <Text style={styles.transactionTitle}>
                        {transaction.description || transaction.type}
                      </Text>
                      <Text style={styles.transactionTime}>{formatTime(transaction.createdAt)}</Text>
                    </View>
                    <Text style={styles.transactionAmount}>
                      {transaction.amount >= 0 ? `+${transaction.amount}` : transaction.amount}
                    </Text>
                  </View>
                ))
              )}
            </Card.Content>
          </Card>
            </ScrollView>
          </View>
          <View style={{ width: pageWidth, height: pagerHeight || undefined }}>
            <RewardMall
              active={activeTab === 'mall'}
              coinBalance={summary.coinBalance}
              onOrderCreated={handleOrderCreated}
            />
          </View>
          <View style={{ width: pageWidth, height: pagerHeight || undefined }}>
            <RewardOrders active={activeTab === 'orders'} />
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  title: {
    fontWeight: '800',
    color: COLORS.text,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabButton: {
    paddingVertical: 4,
  },
  tabLabel: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.text,
    fontWeight: '800',
  },
  pager: {
    flex: 1,
  },
  pageScroll: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textMuted,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 14,
  },
  errorBanner: {
    marginBottom: 10,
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
  balanceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  balancePressed: {
    opacity: 0.85,
  },
  balanceGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#fef3c7',
    right: -70,
    top: -90,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  balanceCashPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#fef3c7',
  },
  balanceCash: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '700',
  },
  balanceValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 10,
  },
  balanceValue: {
    color: COLORS.text,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  balanceUnit: {
    marginLeft: 6,
    marginBottom: 7,
    color: COLORS.textMuted,
    fontSize: 13,
  },
  balanceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  balanceToday: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  balanceMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  balanceMore: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  gameEntry: {
    marginBottom: 14,
    borderRadius: 18,
    overflow: 'hidden',
  },
  gameEntryPressed: {
    opacity: 0.88,
  },
  gameEntryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#f3d5b0',
    overflow: 'hidden',
  },
  gameGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fef3c7',
    opacity: 0.55,
    right: -40,
    top: -55,
  },
  gameIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    flex: 1,
    minWidth: 0,
  },
  gameTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  gameHint: {
    marginTop: 3,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  gameCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  gameCtaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },
  taskText: {
    flex: 1,
  },
  taskTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  taskHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  ruleText: {
    flex: 1,
    color: '#6b5140',
    fontSize: 13,
  },
  emptyText: {
    color: COLORS.textMuted,
    marginTop: 4,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },
  transactionIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionText: {
    flex: 1,
  },
  transactionTitle: {
    color: COLORS.text,
    fontSize: 14,
  },
  transactionTime: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  transactionAmount: {
    color: '#d97706',
    fontWeight: '700',
  },
});
