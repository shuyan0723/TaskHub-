import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { BookMasonry } from '@/components/BookMasonry';
import { BookSearchBar } from '@/components/BookSearchBar';
import { BOOK_CATEGORIES } from '@/constants/bookCategories';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useHomeBooks } from '@/hooks/useHomeBooks';
import { useResponsive } from '@/responsive';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { Book } from '@/types/book';

export default function HomeScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop, isMobile, pageGutter } = useResponsive();
  const { user } = useAuth();
  const [categoryKey, setCategoryKey] = useState('all');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText.trim(), 350);
  const category = BOOK_CATEGORIES.find((item) => item.key === categoryKey) ?? BOOK_CATEGORIES[0];
  const searching = debouncedSearch.length > 0;

  const {
    items,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  } = useHomeBooks({
    tag: category.tag,
    language: category.language,
    keyword: debouncedSearch || undefined,
  });

  const displayName = user?.nickname || user?.username || '读者';
  const bookCountLabel = totalElements > 0 ? totalElements.toLocaleString() : '1,484';

  function handleBookPress(book: Book) {
    router.push(`/book/${book.id}`);
  }

  const categoryButtons = (vertical: boolean) =>
    BOOK_CATEGORIES.map((item) => {
      const active = item.key === categoryKey;
      return (
        <Pressable
          key={item.key}
          onPress={() => setCategoryKey(item.key)}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          style={[
            styles.categoryPill,
            vertical && styles.categoryPillVertical,
            active && { backgroundColor: item.tint, borderColor: item.color },
          ]}
        >
          <MaterialCommunityIcons
            name={item.icon}
            size={14}
            color={active ? item.color : COLORS.textMuted}
          />
          <Text
            style={[
              styles.categoryLabel,
              active && { color: item.color, fontWeight: '700' },
            ]}
          >
            {item.label}
          </Text>
        </Pressable>
      );
    });

  const results = (
    <>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text variant="bodySmall" style={styles.loadingText}>
            正在翻找{categoryKey === 'all' ? '书架' : category.label}里的书…
          </Text>
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书籍加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error}
          </Text>
          <Button
            mode="contained"
            onPress={() => {
              void refresh();
            }}
          >
            重试
          </Button>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">{searching ? '没有找到相关书籍' : '这个分类下还没有书'}</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {searching ? '换个关键词，或者清空搜索试试。' : '换一个分类，或者下拉刷新试试。'}
          </Text>
          <Button
            mode="outlined"
            onPress={() => {
              if (searching) {
                setSearchText('');
              } else {
                setCategoryKey('all');
              }
            }}
          >
            {searching ? '清空搜索' : '回到全部'}
          </Button>
        </View>
      ) : (
        <ScrollView
          style={styles.resultsScroll}
          contentContainerStyle={[styles.content, { paddingHorizontal: isDesktop ? 0 : pageGutter }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void refresh();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          onScroll={({ nativeEvent }) => {
            const nearEnd =
              nativeEvent.contentOffset.y + nativeEvent.layoutMeasurement.height
              >= nativeEvent.contentSize.height - 500;
            if (nearEnd) {
              void loadMore();
            }
          }}
          scrollEventThrottle={250}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText} numberOfLines={2}>
                {error}
              </Text>
              <Button
                compact
                onPress={() => {
                  void refresh();
                }}
              >
                重试
              </Button>
            </View>
          ) : null}

          <View style={styles.sectionHeader}>
            <View>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                {searching ? `搜索“${debouncedSearch}”` : (categoryKey === 'all' ? '为你推荐' : category.label)}
              </Text>
              <Text variant="bodySmall" style={styles.sectionSubtitle}>
                {categoryKey === 'all' ? '公版书' : category.description} · 共 {totalElements} 本
              </Text>
            </View>
            <MaterialCommunityIcons name={category.icon} size={20} color={category.color} />
          </View>

          <BookMasonry books={items} onPress={handleBookPress} />

          {loadingMore ? (
            <ActivityIndicator style={styles.footerLoader} color={COLORS.primary} />
          ) : !hasMore ? (
            <Text variant="bodySmall" style={styles.endText}>
              已经到底了，共 {totalElements} 本
            </Text>
          ) : null}
        </ScrollView>
      )}
    </>
  );

  return (
    <View style={styles.screen}>
      <View
        style={[
          styles.heroWrap,
          {
            paddingTop: Math.max(insets.top + (isMobile ? 10 : 14), isMobile ? 16 : 20),
            paddingHorizontal: pageGutter,
          },
        ]}
      >
        <LinearGradient
          colors={['#2563eb', '#4338ca', '#5b4bd6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.hero,
            isMobile && styles.heroMobile,
            isDesktop && styles.heroDesktop,
          ]}
        >
          <View pointerEvents="none" style={styles.heroGlowOne} />
          <View pointerEvents="none" style={styles.heroGlowTwo} />
          <View style={styles.heroCopy}>
            <View style={styles.heroBrandRow}>
              <View style={styles.heroBrandMark}>
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={15}
                  color="#ffffff"
                />
              </View>
              <Text style={styles.heroEyebrow}>BOOKHUB · 发现好书</Text>
            </View>
            <Text
              style={[
                styles.heroTitle,
                isDesktop && styles.heroTitleDesktop,
                isMobile && styles.heroTitleMobile,
              ]}
              numberOfLines={isDesktop ? 1 : 2}
            >
              {isDesktop ? '在书页之间，遇见另一种生活' : '今天想读点什么？'}
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {isMobile
                ? `你好，${displayName}。挑一本此刻想读的书。`
                : `你好，${displayName}。从 ${bookCountLabel} 本公版书中，挑一本此刻想读的书。`}
            </Text>
          </View>
          {!isMobile ? (
            <View style={styles.heroArt}>
              <MaterialCommunityIcons name="book-open-variant" size={40} color="rgba(255,255,255,0.88)" />
            </View>
          ) : null}
        </LinearGradient>
      </View>

      <View style={[styles.searchWrap, { paddingHorizontal: pageGutter }]}>
        <View style={styles.searchInner}>
          <BookSearchBar
            value={searchText}
            onChangeText={setSearchText}
            placeholder={categoryKey === 'all' ? '搜索书名或作者' : `搜索${category.label}里的书`}
          />
        </View>
      </View>

      {isDesktop ? (
        <View style={[styles.browseRow, { paddingHorizontal: pageGutter }]}>
          <View style={styles.filterSidebar}>
            <Text style={styles.filterTitle}>分类筛选</Text>
            <Text style={styles.filterSubtitle}>按题材浏览</Text>
            <View style={styles.filterList}>{categoryButtons(true)}</View>
          </View>
          <View style={styles.resultsColumn}>
            {results}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.categoryBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.categoryContent, { paddingHorizontal: pageGutter }]}
            >
              {categoryButtons(false)}
            </ScrollView>
          </View>
          {results}
        </>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: 1600,
    alignSelf: 'center',
    backgroundColor: COLORS.background,
  },
  heroWrap: {
    paddingBottom: 10,
  },
  hero: {
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 10px 28px rgba(37, 99, 235, 0.14)',
      },
      default: {
        shadowColor: '#1d4ed8',
        shadowOpacity: 0.18,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
        elevation: 3,
      },
    }),
  },
  heroMobile: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  heroDesktop: {
    paddingHorizontal: 26,
    paddingVertical: 18,
  },
  heroGlowOne: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.10)',
    right: -56,
    top: -100,
  },
  heroGlowTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
    right: 128,
    bottom: -92,
  },
  heroCopy: {
    flex: 1,
    zIndex: 1,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  heroBrandMark: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroTitleDesktop: {
    fontSize: 28,
    lineHeight: 36,
  },
  heroTitleMobile: {
    fontSize: 22,
    lineHeight: 29,
  },
  heroSubtitle: {
    marginTop: 4,
    maxWidth: 520,
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12.5,
    lineHeight: 18,
  },
  heroArt: {
    width: 68,
    height: 68,
    marginLeft: 18,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    zIndex: 1,
  },
  browseRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 16,
    minHeight: 0,
    paddingBottom: 8,
  },
  filterSidebar: {
    width: 184,
    flexShrink: 0,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    ...Platform.select({
      web: {
        boxShadow: '0 10px 28px rgba(15, 23, 42, 0.05)',
      },
      default: {
        shadowColor: '#0f172a',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      },
    }),
  },
  filterTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  filterSubtitle: {
    marginTop: 3,
    marginBottom: 10,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  filterList: {
    gap: 3,
  },
  resultsColumn: {
    flex: 1,
    minWidth: 0,
  },
  resultsScroll: {
    flex: 1,
  },
  categoryPillVertical: {
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  brand: {
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  greeting: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryBar: {
    paddingBottom: 10,
  },
  searchWrap: {
    paddingBottom: 9,
  },
  searchInner: {
    width: '100%',
    maxWidth: 680,
  },
  categoryContent: {
    gap: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  categoryLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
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
    paddingBottom: 24,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
    paddingLeft: 12,
    borderRadius: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorBannerText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionSubtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
  },
  footerLoader: {
    marginVertical: 12,
  },
  endText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    marginTop: 6,
    marginBottom: 8,
  },
});
