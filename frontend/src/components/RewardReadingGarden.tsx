import React, { ComponentProps, useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Card, Text } from 'react-native-paper';

import { useRewardAccent } from '@/components/rewardAccent';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { useColorMode } from '@/themeMode';
import type { RewardSummary, RewardTask } from '@/types/reward';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

interface RewardReadingGardenProps {
  summary: RewardSummary;
  checking: boolean;
  onRead: () => void;
  onCheckin: () => void;
}

interface GardenPlot {
  task: RewardTask;
  progress: number;
}

interface PlantAppearance {
  icon: IconName;
  color: string;
  size: number;
}

const MAX_PLOTS = 4;

const FINAL_PLANTS: { icon: IconName; light: string; dark: string; size: number }[] = [
  { icon: 'flower-poppy', light: '#ec4899', dark: '#f9a8d4', size: 38 },
  { icon: 'flower-tulip', light: '#f59e0b', dark: '#fcd34d', size: 44 },
  { icon: 'tree', light: '#16a34a', dark: '#4ade80', size: 58 },
  { icon: 'pine-tree', light: '#d97706', dark: '#fbbf24', size: 58 },
];

const OUTLINE_PLANTS: { icon: IconName; size: number }[] = [
  { icon: 'flower-outline', size: 34 },
  { icon: 'flower-tulip-outline', size: 38 },
  { icon: 'tree-outline', size: 50 },
  { icon: 'pine-tree', size: 50 },
];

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

function getPlantAppearance(index: number, progress: number, isDark: boolean): PlantAppearance {
  const slot = index % FINAL_PLANTS.length;
  const finalPlant = FINAL_PLANTS[slot];
  if (progress >= 1) {
    return {
      icon: finalPlant.icon,
      color: isDark ? finalPlant.dark : finalPlant.light,
      size: finalPlant.size,
    };
  }
  if (progress <= 0) {
    return { icon: 'seed-outline', color: isDark ? '#b59b86' : '#8a6a55', size: 22 };
  }
  if (progress < 0.4) {
    return { icon: 'sprout', color: isDark ? '#86efac' : '#22c55e', size: 30 };
  }
  if (progress < 0.75) {
    return { icon: 'leaf', color: isDark ? '#4ade80' : '#16a34a', size: 34 };
  }
  const outline = OUTLINE_PLANTS[slot];
  return {
    icon: outline.icon,
    color: isDark ? '#86efac' : '#34d399',
    size: outline.size,
  };
}

function buildPlots(summary: RewardSummary): GardenPlot[] {
  const fallback: RewardTask = {
    code: 'DAILY_GOAL',
    title: '今日阅读',
    requiredSeconds: Math.max(60, summary.dailyReadingMinutes * 60),
    rewardCoins: summary.dailyCoinLimit,
    completed: summary.todayReadingSeconds >= summary.dailyReadingMinutes * 60,
    claimed: false,
  };
  const tasks = summary.tasks.length > 0 ? [...summary.tasks] : [fallback];
  return tasks
    .sort((a, b) => a.requiredSeconds - b.requiredSeconds)
    .slice(0, MAX_PLOTS)
    .map((task) => {
      const required = Math.max(1, task.requiredSeconds);
      const progress = task.completed
        ? 1
        : Math.max(0, Math.min(1, summary.todayReadingSeconds / required));
      return { task, progress };
    });
}

function GardenPlant({
  plot,
  index,
  isDark,
  styles,
}: {
  plot: GardenPlot;
  index: number;
  isDark: boolean;
  styles: typeof baseStyles;
}) {
  const scale = useRef(new Animated.Value(0.55)).current;
  const targetScale = 0.75 + 0.25 * plot.progress;

  useEffect(() => {
    const animation = Animated.spring(scale, {
      toValue: targetScale,
      useNativeDriver: true,
      tension: 70,
      friction: 9,
    });
    animation.start();
    return () => animation.stop();
  }, [scale, targetScale]);

  const plant = getPlantAppearance(index, plot.progress, isDark);

  return (
    <View style={styles.plot}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <MaterialCommunityIcons
          name={plant.icon}
          size={plant.size}
          color={plant.color}
        />
      </Animated.View>
    </View>
  );
}

export function RewardReadingGarden({
  summary,
  checking,
  onRead,
  onCheckin,
}: RewardReadingGardenProps) {
  const styles = useThemedStyles(baseStyles);
  const { isDark } = useColorMode();
  const accent = useRewardAccent();
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [float]);

  const plots = buildPlots(summary);
  const completedCount = plots.filter((plot) => plot.progress >= 1).length;
  const nextPlotIndex = plots.findIndex((plot) => plot.progress < 1);
  const nextPlot = nextPlotIndex >= 0 ? plots[nextPlotIndex] : null;
  const remainingSeconds = nextPlot
    ? Math.max(1, nextPlot.task.requiredSeconds - summary.todayReadingSeconds)
    : 0;
  const hint = nextPlot
    ? `再读 ${formatDuration(remainingSeconds)}，${nextPlotIndex === 0 ? '第一棵植物' : '下一棵植物'}就长大了`
    : '今日花园已全部盛开，明天再来种新的';
  const coinProgress = summary.dailyCoinLimit > 0
    ? Math.min(1, summary.todayCoins / summary.dailyCoinLimit)
    : 0;

  const sceneColors = isDark
    ? (['#2f2218', '#2f2618', '#2b1d16'] as const)
    : (['#fff3e2', '#ffe9ce', '#fde0bb'] as const);
  const progressColors = isDark
    ? (['#fbbf24', '#fb923c'] as const)
    : (['#f59e0b', '#d97706'] as const);

  const butterflyStyle = {
    transform: [
      {
        translateY: float.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -7],
        }),
      },
      {
        rotate: float.interpolate({
          inputRange: [0, 1],
          outputRange: ['-6deg', '6deg'],
        }),
      },
    ],
  };

  return (
    <Card style={styles.card} mode="outlined">
      <Card.Content>
        <View style={styles.header}>
          <View style={styles.titleGroup}>
            <View style={styles.iconBadge}>
              <MaterialCommunityIcons
                name="book-open-page-variant-outline"
                size={17}
                color={isDark ? '#fbbf24' : '#d97706'}
              />
            </View>
            <Text variant="titleMedium" style={styles.title}>
              今日阅读
            </Text>
          </View>
          <View style={styles.timePill}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={13}
              color={isDark ? '#fbbf24' : '#b45309'}
            />
            <Text style={styles.timeText}>{formatDuration(summary.todayReadingSeconds)}</Text>
          </View>
        </View>

        <View style={styles.hintRow}>
          <MaterialCommunityIcons
            name="sprout"
            size={15}
            color={isDark ? '#fbbf24' : '#d97706'}
          />
          <Text style={styles.hintText}>{hint}</Text>
        </View>

        <LinearGradient
          colors={sceneColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.scene}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`今日阅读 ${formatDuration(summary.todayReadingSeconds)}，已点亮 ${completedCount} / ${plots.length} 个阅读里程碑`}
        >
          <View
            style={[
              styles.sun,
              {
                backgroundColor: isDark ? 'rgba(251,191,36,0.16)' : '#fef3c7',
              },
            ]}
          >
            <MaterialCommunityIcons
              name="weather-sunny"
              size={22}
              color={isDark ? '#fbbf24' : '#f59e0b'}
            />
          </View>
          <MaterialCommunityIcons
            name="cloud"
            size={34}
            color={isDark ? '#4d3a2c' : '#ffffff'}
            style={styles.cloud}
          />
          <View
            style={[
              styles.hillBack,
              { backgroundColor: isDark ? 'rgba(120,83,45,0.85)' : '#d9b382' },
            ]}
          />
          <View
            style={[
              styles.hillFront,
              { backgroundColor: isDark ? 'rgba(146,98,54,0.85)' : '#c79a63' },
            ]}
          />
          <View style={styles.plantRow}>
            {plots.map((plot, index) => (
              <GardenPlant
                key={plot.task.code}
                plot={plot}
                index={index}
                isDark={isDark}
                styles={styles}
              />
            ))}
          </View>
          <Animated.View style={[styles.butterfly, butterflyStyle]}>
            <MaterialCommunityIcons
              name="butterfly"
              size={20}
              color={isDark ? '#fda4af' : '#fb7185'}
            />
          </Animated.View>
        </LinearGradient>

        <View style={styles.metaRow}>
          <View style={styles.metaGroup}>
            <MaterialCommunityIcons
              name="hand-coin-outline"
              size={14}
              color={isDark ? '#fbbf24' : '#d97706'}
            />
            <Text style={styles.metaLabel}>今日金币</Text>
            <Text style={styles.metaValue}>
              {summary.todayCoins} / {summary.dailyCoinLimit}
            </Text>
          </View>
          <View style={styles.metaGroup}>
            <MaterialCommunityIcons
              name="star-four-points"
              size={12}
              color={isDark ? '#fbbf24' : '#f59e0b'}
            />
            <Text style={styles.metaValue}>
              已点亮 {completedCount}/{plots.length}
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <LinearGradient
            colors={progressColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${coinProgress * 100}%` }]}
          />
        </View>

        <View style={styles.actionRow}>
          <Button
            mode="contained"
            icon="book-open-page-variant-outline"
            onPress={onRead}
            buttonColor={accent.primary}
            textColor={accent.onPrimary}
            style={styles.actionButton}
          >
            去读书
          </Button>
          <Button
            mode="contained-tonal"
            icon={summary.checkedInToday ? 'check-circle-outline' : 'calendar-check'}
            onPress={onCheckin}
            loading={checking}
            disabled={summary.checkedInToday || checking}
            buttonColor={accent.goldSoft}
            textColor={accent.onGoldSoft}
            style={styles.actionButton}
          >
            {summary.checkedInToday ? '今日已签到' : `签到 +${summary.checkinReward}`}
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

const baseStyles = StyleSheet.create({
  card: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#fff4e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#ffedd5',
  },
  timeText: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '700',
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  hintText: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  scene: {
    height: 150,
    marginTop: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f3d5b0',
    overflow: 'hidden',
  },
  sun: {
    position: 'absolute',
    top: 12,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#f59e0b',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  cloud: {
    position: 'absolute',
    top: 24,
    left: 16,
    opacity: 0.9,
  },
  hillBack: {
    position: 'absolute',
    left: -60,
    bottom: -70,
    width: 230,
    height: 130,
    borderRadius: 130,
  },
  hillFront: {
    position: 'absolute',
    right: -80,
    bottom: -78,
    width: 260,
    height: 140,
    borderRadius: 140,
  },
  plantRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 13,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  plot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  butterfly: {
    position: 'absolute',
    top: 38,
    left: '44%',
    zIndex: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  metaValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: '#eadccf',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actionButton: {
    flex: 1,
  },
});
