import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, Card, Text, TextInput } from 'react-native-paper';

import { mallApi } from '@/api/mall';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { MallProduct } from '@/types/mall';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

interface RewardMallProps {
  coinBalance: number;
  onOrderCreated: () => void;
}

function formatYuan(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

function maxCoinsFor(product: MallProduct, coinBalance: number): number {
  const raw = Math.min(product.maxCoins, coinBalance, product.priceCents * 10);
  return Math.floor(Math.max(0, raw) / 10) * 10;
}

function formatCoins(value: number): string {
  return value.toLocaleString('zh-CN');
}

export function RewardMall({ coinBalance, onOrderCreated }: RewardMallProps) {
  const styles = useThemedStyles(baseStyles);
  const [products, setProducts] = useState<MallProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MallProduct | null>(null);
  const [coinsInput, setCoinsInput] = useState('0');
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);
    try {
      setProducts(await mallApi.products());
    } catch (err) {
      setError(getErrorMessage(err, '加载商品失败'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load('initial');
  }, [load]);

  function openCheckout(product: MallProduct) {
    setSelected(product);
    setCoinsInput(String(maxCoinsFor(product, coinBalance)));
    setPurchaseError(null);
  }

  function closeCheckout() {
    if (submitting) {
      return;
    }
    setSelected(null);
    setPurchaseError(null);
  }

  async function handleBuy() {
    if (!selected) {
      return;
    }
    const coins = Number(coinsInput || '0');
    const maxCoins = maxCoinsFor(selected, coinBalance);
    if (!Number.isInteger(coins) || coins < 0) {
      setPurchaseError('请输入有效的金币数量');
      return;
    }
    if (coins % 10 !== 0) {
      setPurchaseError('金币抵扣数量需为 10 的整数倍');
      return;
    }
    if (coins > maxCoins) {
      setPurchaseError(`最多可使用 ${maxCoins} 金币抵扣`);
      return;
    }
    setSubmitting(true);
    setPurchaseError(null);
    try {
      await mallApi.createOrder(selected.id, coins);
      onOrderCreated();
    } catch (err) {
      const message = getErrorMessage(err, '下单失败，请稍后重试');
      setPurchaseError(message);
      showMessage('下单失败', message);
    } finally {
      setSubmitting(false);
    }
  }

  if (selected) {
    const maxCoins = maxCoinsFor(selected, coinBalance);
    const parsedCoins = Number(coinsInput || '0');
    const validCoins = Number.isFinite(parsedCoins) ? Math.max(0, parsedCoins) : 0;
    const discountCents = Math.min(
      selected.priceCents,
      Math.floor(validCoins / 10),
    );
    const cashCents = selected.priceCents - discountCents;

    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.checkoutContent}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={closeCheckout}
          accessibilityRole="button"
          accessibilityLabel="返回福利商城"
          style={styles.backRow}
        >
          <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.primary} />
          <Text style={styles.backText}>返回福利商城</Text>
        </Pressable>

        <Card style={styles.checkoutCard} mode="outlined">
          <Card.Content>
            <View style={styles.productTop}>
              <View style={[styles.productIcon, { backgroundColor: `${selected.color}1F` }]}>
                <MaterialCommunityIcons
                  name={selected.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
                  size={30}
                  color={selected.color}
                />
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productCategory}>{selected.category}</Text>
                <Text variant="titleLarge" style={styles.checkoutName}>
                  {selected.name}
                </Text>
              </View>
            </View>
            <Text style={styles.checkoutDescription}>{selected.description}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.muted}>商品价格</Text>
              <Text style={styles.priceValue}>{formatYuan(selected.priceCents)}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.muted}>我的金币</Text>
              <Text style={styles.balanceValue}>{formatCoins(coinBalance)} 金币</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.muted}>本商品最高抵扣</Text>
              <Text style={styles.muted}>{formatCoins(selected.maxCoins)} 金币</Text>
            </View>

            <Text variant="titleMedium" style={styles.checkoutLabel}>
              使用金币抵扣
            </Text>
            <Text style={styles.checkoutHint}>
              当前最多可使用 {formatCoins(maxCoins)} 金币（每 10 金币抵扣 ¥0.01）
            </Text>
            <TextInput
              mode="outlined"
              dense
              value={coinsInput}
              onChangeText={(value) => setCoinsInput(value.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              maxLength={9}
              disabled={submitting}
              style={styles.coinInput}
              outlineColor={COLORS.border}
              activeOutlineColor={COLORS.primary}
              right={<TextInput.Affix text="金币" />}
            />
            <View style={styles.quickRow}>
              <Button
                compact
                mode="text"
                disabled={submitting || maxCoins === 0}
                onPress={() => setCoinsInput(String(maxCoins))}
              >
                最多抵扣
              </Button>
              <Button
                compact
                mode="text"
                disabled={submitting}
                onPress={() => setCoinsInput('0')}
              >
                不使用金币
              </Button>
            </View>

            <View style={styles.totalCard}>
              <View style={styles.priceRow}>
                <Text style={styles.muted}>金币抵扣</Text>
                <Text style={styles.discountValue}>- {formatYuan(discountCents)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.totalLabel}>需支付现金</Text>
                <Text style={styles.totalValue}>{formatYuan(cashCents)}</Text>
              </View>
            </View>

            <Text style={styles.demoHint}>
              演示支付：不会真实扣款；使用金币后会真实扣除金币并生成兑换订单。
            </Text>
            {purchaseError ? <Text style={styles.purchaseError}>{purchaseError}</Text> : null}
            <Button
              mode="contained"
              loading={submitting}
              disabled={submitting}
              onPress={() => {
                void handleBuy();
              }}
              style={styles.buyButton}
            >
              确认购买 {formatYuan(cashCents)}
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load('refresh');
          }}
          tintColor={COLORS.primary}
        />
      }
    >
      <View style={styles.walletBanner}>
        <View>
          <Text style={styles.walletLabel}>我的金币</Text>
          <Text style={styles.walletValue}>{formatCoins(coinBalance)}</Text>
          <Text style={styles.walletHint}>
            约 {formatYuan(Math.floor(coinBalance / 10))} · 购买时可抵扣部分现金
          </Text>
        </View>
        <MaterialCommunityIcons name="hand-coin-outline" size={36} color="#fde68a" />
      </View>
      <Text style={styles.tipText}>
        福利商城使用金币抵扣部分金额，剩余金额为演示支付。
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : error ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>商品加载失败</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Button
            mode="contained"
            onPress={() => {
              void load('initial');
            }}
          >
            重试
          </Button>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>商城暂时没有商品</Text>
          <Text style={styles.stateText}>稍后再来看看吧。</Text>
        </View>
      ) : (
        products.map((product) => {
          const productMaxCoins = Math.min(product.maxCoins, coinBalance);
          return (
            <Card key={product.id} style={styles.productCard} mode="outlined">
              <Card.Content style={styles.productRow}>
                <View style={[styles.productIcon, { backgroundColor: `${product.color}1F` }]}>
                  <MaterialCommunityIcons
                    name={product.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
                    size={28}
                    color={product.color}
                  />
                </View>
                <View style={styles.productInfo}>
                  <View style={styles.productTopLine}>
                    <Text style={styles.productCategory}>{product.category}</Text>
                    <Text style={styles.productPrice}>{formatYuan(product.priceCents)}</Text>
                  </View>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productDescription} numberOfLines={2}>
                    {product.description}
                  </Text>
                  <View style={styles.productBottomLine}>
                    <Text style={styles.coinHint} numberOfLines={1}>
                      最高可用 {formatCoins(productMaxCoins)} 金币
                    </Text>
                    <Button
                      compact
                      mode="contained-tonal"
                      onPress={() => openCheckout(product)}
                    >
                      购买
                    </Button>
                  </View>
                </View>
              </Card.Content>
            </Card>
          );
        })
      )}
    </ScrollView>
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
  checkoutContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 30,
  },
  walletBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#1d4ed8',
  },
  walletLabel: {
    color: '#dbeafe',
    fontSize: 13,
  },
  walletValue: {
    marginTop: 4,
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 38,
  },
  walletHint: {
    marginTop: 4,
    color: '#dbeafe',
    fontSize: 12,
  },
  tipText: {
    marginTop: 12,
    marginBottom: 8,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  loader: {
    marginTop: 70,
  },
  stateBox: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 70,
  },
  stateTitle: {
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
  productCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  productRow: {
    flexDirection: 'row',
    gap: 12,
  },
  productIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  productCategory: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  productPrice: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  productName: {
    marginTop: 4,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  productDescription: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  productBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  coinHint: {
    flex: 1,
    color: '#b45309',
    fontSize: 11,
  },
  productTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkoutCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
  },
  checkoutName: {
    fontWeight: '700',
    color: COLORS.text,
  },
  checkoutDescription: {
    marginTop: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  priceValue: {
    color: COLORS.text,
    fontWeight: '700',
  },
  balanceValue: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  checkoutLabel: {
    marginTop: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  checkoutHint: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  coinInput: {
    marginTop: 10,
    backgroundColor: COLORS.surface,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  totalCard: {
    marginTop: 14,
    paddingTop: 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  discountValue: {
    color: '#047857',
    fontWeight: '700',
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  totalValue: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  demoHint: {
    marginTop: 12,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  purchaseError: {
    marginTop: 10,
    color: COLORS.danger,
    fontSize: 12,
  },
  buyButton: {
    marginTop: 14,
    borderRadius: 12,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  backText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
