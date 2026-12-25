import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Button, Card, Text } from 'react-native-paper';

import { mallApi } from '@/api/mall';
import { getMallProductMedia } from '@/components/mallProductMedia';
import { useRewardAccent } from '@/components/rewardAccent';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { MallOrder } from '@/types/mall';
import { getErrorMessage } from '@/utils/error';

interface RewardOrdersProps {
  active: boolean;
}

function formatYuan(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function RewardOrders({ active }: RewardOrdersProps) {
  const styles = useThemedStyles(baseStyles);
  const accent = useRewardAccent();
  const [orders, setOrders] = useState<MallOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    setError(null);
    try {
      setOrders(await mallApi.orders());
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载订单失败'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!active) {
      return;
    }
    void load(loadedOnce.current ? 'silent' : 'initial');
  }, [active, load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={accent.link} />
      </View>
    );
  }

  if (error && orders.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.stateTitle}>订单加载失败</Text>
        <Text style={styles.stateText}>{error}</Text>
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
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[styles.content, orders.length === 0 && styles.emptyContent]}
      data={orders}
      keyExtractor={(item) => String(item.id)}
      refreshing={refreshing}
      onRefresh={() => {
        void load('refresh');
      }}
      ListEmptyComponent={
        <View style={styles.center}>
          <MaterialCommunityIcons name="shopping-outline" size={46} color={COLORS.textMuted} />
          <Text style={styles.stateTitle}>还没有兑换订单</Text>
          <Text style={styles.stateText}>去福利商城看看，用金币抵扣一部分现金。</Text>
        </View>
      }
      renderItem={({ item }) => (
        <Card style={styles.orderCard} mode="outlined">
          <Card.Content>
            <View style={styles.orderTop}>
              <View style={styles.orderIcon}>
                <Image
                  source={getMallProductMedia(item.productIcon).source}
                  style={styles.orderImage}
                  contentFit="cover"
                  transition={150}
                />
              </View>
              <View style={styles.orderInfo}>
                <View style={styles.orderNameRow}>
                  <Text style={styles.orderName} numberOfLines={1}>
                    {item.productName}
                  </Text>
                  <Text style={styles.orderStatus}>
                    {item.status === 'PAID' ? '已支付（演示）' : item.status}
                  </Text>
                </View>
                <Text style={styles.orderMeta}>
                  {item.category} · {formatTime(item.createdAt)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />
            <View style={styles.orderRow}>
              <Text style={styles.orderLabel}>商品原价</Text>
              <Text style={styles.orderValue}>{formatYuan(item.priceCents)}</Text>
            </View>
            <View style={styles.orderRow}>
              <Text style={styles.orderLabel}>金币抵扣</Text>
              <Text style={styles.coinValue}>
                {item.coinsUsed > 0
                  ? `${item.coinsUsed.toLocaleString('zh-CN')} 金币（- ${formatYuan(item.coinsUsed / 10)}）`
                  : '未使用金币'}
              </Text>
            </View>
            <View style={styles.orderRow}>
              <Text style={styles.orderLabel}>现金支付</Text>
              <Text style={styles.cashValue}>{formatYuan(item.cashPaidCents)}</Text>
            </View>
          </Card.Content>
        </Card>
      )}
    />
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
  },
  emptyContent: {
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  stateTitle: {
    marginTop: 14,
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  stateText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  orderCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  orderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orderIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    overflow: 'hidden',
  },
  orderImage: {
    width: '100%',
    height: '100%',
  },
  orderInfo: {
    flex: 1,
  },
  orderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  orderStatus: {
    color: '#047857',
    fontSize: 11,
    fontWeight: '600',
  },
  orderMeta: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
    backgroundColor: COLORS.border,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 10,
  },
  orderLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  orderValue: {
    color: COLORS.text,
    fontSize: 13,
  },
  coinValue: {
    color: '#b45309',
    fontSize: 12,
  },
  cashValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
});
