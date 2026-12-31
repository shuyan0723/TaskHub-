import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Button, Card, Text, TextInput } from 'react-native-paper';

import { mallApi } from '@/api/mall';
import { getMallProductMedia } from '@/components/mallProductMedia';
import { useRewardAccent, type RewardAccent } from '@/components/rewardAccent';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { MallProduct } from '@/types/mall';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

interface RewardMallProps {
  coinBalance: number;
  onOrderCreated: () => void;
  active: boolean;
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

function splitIntoColumns(products: MallProduct[]): [MallProduct[], MallProduct[]] {
  const columns: [MallProduct[], MallProduct[]] = [[], []];
  const heights = [0, 0];
  for (const product of products) {
    const target = heights[0] <= heights[1] ? 0 : 1;
    columns[target].push(product);
    heights[target] += 1 / getMallProductMedia(product.icon).aspectRatio + 0.85;
  }
  return columns;
}

function MallProductCard({
  product,
  coinBalance,
  onOpen,
  styles,
  accent,
}: {
  product: MallProduct;
  coinBalance: number;
  onOpen: (product: MallProduct) => void;
  styles: typeof baseStyles;
  accent: RewardAccent;
}) {
  const media = getMallProductMedia(product.icon);
  const productMaxCoins = maxCoinsFor(product, coinBalance);

  return (
    <Card style={styles.productCard} mode="outlined">
      <Pressable
        onPress={() => onOpen(product)}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}，点击查看兑换`}
        style={({ pressed }) => [styles.productCardPressable, pressed && styles.productCardPressed]}
      >
        <Image
          source={media.source}
          style={[styles.productImage, { aspectRatio: media.aspectRatio }]}
          contentFit="cover"
          transition={180}
        />
        <View style={[styles.categoryPill, { backgroundColor: accent.primary }]}>
          <Text style={[styles.categoryPillText, { color: accent.onPrimary }]}>
            {product.category}
          </Text>
        </View>
        <View style={styles.productBody}>
          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.productDescription} numberOfLines={2}>
            {product.description ?? ''}
          </Text>
          <View style={styles.productMetaRow}>
            <Text style={styles.productPrice}>{formatYuan(product.priceCents)}</Text>
            <Text style={styles.productCoinHint} numberOfLines={1}>
              最高可用 {formatCoins(productMaxCoins)} 金币
            </Text>
          </View>
        </View>
      </Pressable>
    </Card>
  );
}

type MallView = 'list' | 'detail' | 'order' | 'cart';
type OrderOrigin = 'detail' | 'cart';

function MallProductDetailView({
  product,
  coinBalance,
  cartCount,
  onBack,
  onOpenCart,
  onAddToCart,
  onBuy,
  styles,
  accent,
}: {
  product: MallProduct;
  coinBalance: number;
  cartCount: number;
  onBack: () => void;
  onOpenCart: () => void;
  onAddToCart: () => void;
  onBuy: () => void;
  styles: typeof baseStyles;
  accent: RewardAccent;
}) {
  const media = getMallProductMedia(product.icon);
  const maxCoins = maxCoinsFor(product, coinBalance);

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.detailContent}>
        <View style={styles.detailTopRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="返回福利商城"
            style={[styles.backRow, styles.backRowCompact]}
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={accent.link} />
            <Text style={[styles.backText, { color: accent.link }]}>返回福利商城</Text>
          </Pressable>
          <Pressable
            onPress={onOpenCart}
            accessibilityRole="button"
            accessibilityLabel={`购物车${cartCount > 0 ? `，${cartCount} 件商品` : ''}`}
            hitSlop={8}
            style={[styles.cartShortcut, { backgroundColor: accent.soft }]}
          >
            <MaterialCommunityIcons name="cart-outline" size={20} color={accent.onSoft} />
            {cartCount > 0 ? (
              <View style={[styles.cartBadge, { backgroundColor: accent.primary }]}>
                <Text style={[styles.cartBadgeText, { color: accent.onPrimary }]}>
                  {cartCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <Card style={styles.checkoutCard} mode="outlined">
          <View style={styles.checkoutHero}>
            <Image
              source={media.source}
              style={styles.checkoutImage}
              contentFit="cover"
              transition={180}
            />
            <View
              style={[
                styles.categoryPill,
                styles.checkoutCategoryPill,
                { backgroundColor: accent.primary },
              ]}
            >
              <Text style={[styles.categoryPillText, { color: accent.onPrimary }]}>
                {product.category}
              </Text>
            </View>
          </View>
          <Card.Content>
            <Text variant="titleLarge" style={styles.checkoutName}>
              {product.name}
            </Text>
            <Text style={styles.checkoutDescription}>{product.description}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.muted}>商品价格</Text>
              <Text style={styles.priceValue}>{formatYuan(product.priceCents)}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.muted}>当前最多可用</Text>
              <Text style={[styles.balanceValue, { color: accent.link }]}>
                {formatCoins(maxCoins)} 金币
              </Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.muted}>我的金币</Text>
              <Text style={styles.priceValue}>{formatCoins(coinBalance)} 金币</Text>
            </View>

            <Text style={styles.detailHint}>确认购买后可选择金币抵扣并提交订单。</Text>
          </Card.Content>
        </Card>
      </ScrollView>

      <View style={styles.detailActionBar}>
        <Button
          mode="contained-tonal"
          icon="cart-plus"
          buttonColor={accent.soft}
          textColor={accent.onSoft}
          onPress={onAddToCart}
          style={styles.detailActionButton}
          contentStyle={styles.detailActionContent}
        >
          加入购物车
        </Button>
        <Button
          mode="contained"
          icon="cart-check"
          buttonColor={accent.primary}
          textColor={accent.onPrimary}
          onPress={onBuy}
          style={styles.detailActionButton}
          contentStyle={styles.detailActionContent}
        >
          确认购买
        </Button>
      </View>
    </View>
  );
}

function MallCartView({
  items,
  coinBalance,
  onBack,
  onRemove,
  onClear,
  onOrder,
  styles,
  accent,
}: {
  items: MallProduct[];
  coinBalance: number;
  onBack: () => void;
  onRemove: (productId: number) => void;
  onClear: () => void;
  onOrder: (product: MallProduct) => void;
  styles: typeof baseStyles;
  accent: RewardAccent;
}) {
  return (
    <View style={styles.screen}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.cartContent}>
        <View style={styles.cartTopRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="返回福利商城"
            style={[styles.backRow, styles.backRowCompact]}
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={accent.link} />
            <Text style={[styles.backText, { color: accent.link }]}>返回福利商城</Text>
          </Pressable>
          {items.length > 0 ? (
            <Button compact mode="text" textColor={accent.link} onPress={onClear}>
              清空
            </Button>
          ) : null}
        </View>
        <Text style={styles.cartTitle}>购物车</Text>

        {items.length === 0 ? (
          <View style={styles.stateBox}>
            <MaterialCommunityIcons
              name="cart-outline"
              size={46}
              color={COLORS.textMuted}
            />
            <Text style={styles.stateTitle}>购物车还是空的</Text>
            <Text style={styles.stateText}>去福利商城挑几件喜欢的商品吧。</Text>
            <Button
              mode="contained"
              buttonColor={accent.primary}
              textColor={accent.onPrimary}
              onPress={onBack}
            >
              去逛逛
            </Button>
          </View>
        ) : (
          items.map((item) => {
            const media = getMallProductMedia(item.icon);
            return (
              <Card key={item.id} style={styles.cartCard} mode="outlined">
                <View style={styles.cartItemRow}>
                  <Image
                    source={media.source}
                    style={styles.cartImage}
                    contentFit="cover"
                    transition={150}
                  />
                  <View style={styles.cartInfo}>
                    <Text style={styles.cartName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.cartMeta} numberOfLines={1}>
                      {item.category} · 最高可用 {formatCoins(maxCoinsFor(item, coinBalance))} 金币
                    </Text>
                    <Text style={styles.cartPrice}>{formatYuan(item.priceCents)}</Text>
                  </View>
                  <Pressable
                    onPress={() => onRemove(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`移除 ${item.name}`}
                    hitSlop={8}
                    style={styles.cartRemove}
                  >
                    <MaterialCommunityIcons name="close" size={18} color={COLORS.textMuted} />
                  </Pressable>
                </View>
                <View style={styles.cartActions}>
                  <Button
                    compact
                    mode="contained-tonal"
                    buttonColor={accent.soft}
                    textColor={accent.onSoft}
                    onPress={() => onOrder(item)}
                  >
                    去下单
                  </Button>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

export function RewardMall({ coinBalance, onOrderCreated, active }: RewardMallProps) {
  const styles = useThemedStyles(baseStyles);
  const accent = useRewardAccent();
  const [products, setProducts] = useState<MallProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MallProduct | null>(null);
  const [view, setView] = useState<MallView>('list');
  const [cart, setCart] = useState<MallProduct[]>([]);
  const [orderOrigin, setOrderOrigin] = useState<OrderOrigin>('detail');
  const [cartOrigin, setCartOrigin] = useState<'list' | 'detail'>('list');
  const [coinsInput, setCoinsInput] = useState('0');
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);
    try {
      setProducts(await mallApi.products());
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载商品失败'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!active || loadedOnce.current) {
      return;
    }
    void load('initial');
  }, [active, load]);

  const columns = useMemo(() => splitIntoColumns(products), [products]);

  function openProductDetail(product: MallProduct) {
    setSelected(product);
    setPurchaseError(null);
    setView('detail');
  }

  function closeDetail() {
    setSelected(null);
    setPurchaseError(null);
    setView('list');
  }

  function openOrder(product: MallProduct, origin: OrderOrigin) {
    setSelected(product);
    setCoinsInput(String(maxCoinsFor(product, coinBalance)));
    setPurchaseError(null);
    setOrderOrigin(origin);
    setView('order');
  }

  function closeOrder() {
    if (submitting) {
      return;
    }
    setPurchaseError(null);
    setView(orderOrigin === 'cart' ? 'cart' : 'detail');
  }

  function openCart(origin: 'list' | 'detail') {
    setCartOrigin(origin);
    setView('cart');
  }

  function closeCart() {
    if (cartOrigin === 'detail') {
      setView('detail');
      return;
    }
    setSelected(null);
    setView('list');
  }

  function addToCart(product: MallProduct) {
    if (cart.some((item) => item.id === product.id)) {
      showMessage('已在购物车', '同一商品只需添加一次');
      return;
    }
    setCart((current) => [...current, product]);
    showMessage('已加入购物车', '可点击右上角购物车查看');
  }

  function removeFromCart(productId: number) {
    setCart((current) => current.filter((item) => item.id !== productId));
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
      setCart((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
      setPurchaseError(null);
      setView('list');
      onOrderCreated();
    } catch (err) {
      const message = getErrorMessage(err, '下单失败，请稍后重试');
      setPurchaseError(message);
      showMessage('下单失败', message);
    } finally {
      setSubmitting(false);
    }
  }

  if (view === 'order' && selected) {
    const maxCoins = maxCoinsFor(selected, coinBalance);
    const media = getMallProductMedia(selected.icon);
    const backLabel = orderOrigin === 'cart' ? '返回购物车' : '返回商品详情';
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
          onPress={closeOrder}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          style={styles.backRow}
        >
          <MaterialCommunityIcons name="chevron-left" size={22} color={accent.link} />
          <Text style={[styles.backText, { color: accent.link }]}>{backLabel}</Text>
        </Pressable>

        <Text variant="titleLarge" style={styles.orderTitle}>
          确认订单
        </Text>

        <Card style={styles.checkoutCard} mode="outlined">
          <View style={styles.checkoutHero}>
            <Image
              source={media.source}
              style={styles.checkoutImage}
              contentFit="cover"
              transition={180}
            />
            <View
              style={[
                styles.categoryPill,
                styles.checkoutCategoryPill,
                { backgroundColor: accent.primary },
              ]}
            >
              <Text style={[styles.categoryPillText, { color: accent.onPrimary }]}>
                {selected.category}
              </Text>
            </View>
          </View>
          <Card.Content>
            <Text variant="titleLarge" style={styles.checkoutName}>
              {selected.name}
            </Text>
            <Text style={styles.checkoutDescription}>{selected.description}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.muted}>商品价格</Text>
              <Text style={styles.priceValue}>{formatYuan(selected.priceCents)}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.muted}>我的金币</Text>
              <Text style={[styles.balanceValue, { color: accent.link }]}>
                {formatCoins(coinBalance)} 金币
              </Text>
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
              activeOutlineColor={accent.link}
              right={<TextInput.Affix text="金币" />}
            />
            <View style={styles.quickRow}>
              <Button
                compact
                mode="text"
                disabled={submitting || maxCoins === 0}
                onPress={() => setCoinsInput(String(maxCoins))}
                textColor={accent.link}
              >
                最多抵扣
              </Button>
              <Button
                compact
                mode="text"
                disabled={submitting}
                onPress={() => setCoinsInput('0')}
                textColor={accent.link}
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
              buttonColor={accent.primary}
              textColor={accent.onPrimary}
              onPress={() => {
                void handleBuy();
              }}
              style={styles.buyButton}
            >
              提交订单 {formatYuan(cashCents)}
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
    );
  }

  if (view === 'detail' && selected) {
    return (
      <MallProductDetailView
        product={selected}
        coinBalance={coinBalance}
        cartCount={cart.length}
        onBack={closeDetail}
        onOpenCart={() => openCart('detail')}
        onAddToCart={() => addToCart(selected)}
        onBuy={() => openOrder(selected, 'detail')}
        styles={styles}
        accent={accent}
      />
    );
  }

  if (view === 'cart') {
    return (
      <MallCartView
        items={cart}
        coinBalance={coinBalance}
        onBack={closeCart}
        onRemove={removeFromCart}
        onClear={() => setCart([])}
        onOrder={(product) => openOrder(product, 'cart')}
        styles={styles}
        accent={accent}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, cart.length > 0 && styles.contentWithCart]}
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
      <View style={styles.walletCard}>
        <View style={styles.walletGlow} />
        <View style={styles.walletHeader}>
          <View style={styles.walletTitleGroup}>
            <View style={styles.walletIconBadge}>
              <MaterialCommunityIcons
                name="hand-coin-outline"
                size={18}
                color={accent.gold}
              />
            </View>
            <Text style={styles.walletLabel}>我的金币</Text>
          </View>
          <View style={styles.walletCashPill}>
            <Text style={styles.walletCash}>
              ≈ {formatYuan(Math.floor(coinBalance / 10))}
            </Text>
          </View>
        </View>
        <View style={styles.walletValueRow}>
          <Text style={styles.walletValue}>{formatCoins(coinBalance)}</Text>
          <Text style={styles.walletUnit}>金币</Text>
        </View>
        <Text style={styles.walletHint}>下单时可抵扣部分现金</Text>
      </View>
      <Text style={styles.tipText}>
        福利商城使用金币抵扣部分金额，剩余金额为演示支付。
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color={accent.link} style={styles.loader} />
      ) : error ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>商品加载失败</Text>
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
      ) : products.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>商城暂时没有商品</Text>
          <Text style={styles.stateText}>稍后再来看看吧。</Text>
        </View>
      ) : (
        <View style={styles.masonry}>
          {columns.map((column, columnIndex) => (
            <View key={columnIndex} style={styles.masonryColumn}>
              {column.map((product) => (
                <MallProductCard
                  key={product.id}
                  product={product}
                  coinBalance={coinBalance}
                  onOpen={openProductDetail}
                  styles={styles}
                  accent={accent}
                />
              ))}
            </View>
          ))}
        </View>
      )}
      </ScrollView>
      {cart.length > 0 ? (
        <Pressable
          onPress={() => openCart('list')}
          accessibilityRole="button"
          accessibilityLabel={`购物车，${cart.length} 件商品`}
          style={[styles.cartFab, { backgroundColor: accent.primary }]}
        >
          <MaterialCommunityIcons name="cart-outline" size={24} color={accent.onPrimary} />
          <View style={[styles.cartFabBadge, { backgroundColor: accent.goldSoft }]}>
            <Text style={[styles.cartFabBadgeText, { color: accent.onGoldSoft }]}>
              {cart.length}
            </Text>
          </View>
        </Pressable>
      ) : null}
    </View>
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
  contentWithCart: {
    paddingBottom: 96,
  },
  checkoutContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 30,
  },
  detailContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },
  detailTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cartShortcut: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  detailHint: {
    marginTop: 14,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  detailActionBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailActionButton: {
    flex: 1,
  },
  detailActionContent: {
    paddingHorizontal: 4,
  },
  orderTitle: {
    marginBottom: 12,
    color: COLORS.text,
    fontWeight: '700',
  },
  cartFab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  cartFabBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartFabBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cartContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 30,
  },
  cartTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartTitle: {
    marginTop: 2,
    marginBottom: 12,
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  cartCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  cartImage: {
    width: 76,
    height: 76,
    borderRadius: 14,
    backgroundColor: '#eadccf',
  },
  cartInfo: {
    flex: 1,
    minWidth: 0,
  },
  cartName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  cartMeta: {
    marginTop: 3,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  cartPrice: {
    marginTop: 5,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  cartRemove: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  walletCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    overflow: 'hidden',
  },
  walletGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#fef3c7',
    right: -70,
    top: -90,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletLabel: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  walletCashPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#fef3c7',
  },
  walletCash: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '700',
  },
  walletValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 10,
  },
  walletValue: {
    color: COLORS.text,
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  walletUnit: {
    marginLeft: 6,
    marginBottom: 7,
    color: COLORS.textMuted,
    fontSize: 13,
  },
  walletHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  tipText: {
    marginTop: 12,
    marginBottom: 12,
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
  masonry: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  masonryColumn: {
    flex: 1,
    gap: 12,
  },
  productCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  productCardPressable: {
    width: '100%',
  },
  productCardPressed: {
    opacity: 0.92,
  },
  productImage: {
    width: '100%',
    backgroundColor: '#eadccf',
  },
  categoryPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  productBody: {
    padding: 12,
  },
  productName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  productDescription: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  productMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 8,
  },
  productPrice: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  productCoinHint: {
    flexShrink: 1,
    color: '#b45309',
    fontSize: 10,
    fontWeight: '600',
  },
  checkoutHero: {
    height: 190,
    backgroundColor: '#eadccf',
  },
  checkoutImage: {
    width: '100%',
    height: '100%',
  },
  checkoutCategoryPill: {
    top: 12,
    left: 12,
  },
  checkoutCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  checkoutName: {
    marginTop: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  checkoutDescription: {
    marginTop: 8,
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
  backRowCompact: {
    marginBottom: 0,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
