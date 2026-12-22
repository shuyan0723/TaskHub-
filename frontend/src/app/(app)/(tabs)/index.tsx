import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { BookMasonry } from '@/components/BookMasonry';
import { BookSearchBar } from '@/components/BookSearchBar';
import { BOOK_CATEGORIES } from '@/constants/bookCategories';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useHomeBooks } from '@/hooks/useHomeBooks';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { Book } from '@/types/book';

export default function HomeScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  function handleBookPress(book: Book) {
    router.push(`/book/${book.id}`);
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <View style={styles.headerText}>
          <Text variant="headlineMedium" style={styles.brand}>
            BookHub
          </Text>
          <Text variant="bodySmall" style={styles.greeting}>
            你好，{displayName}。今天想读点什么？
          </Text>
        </View>
        <View style={styles.brandMark}>
          <MaterialCommunityIcons name="book-open-page-variant-outline" size={24} color={COLORS.primary} />
        </View>
      </View>

      <View style={styles.searchWrap}>
        <BookSearchBar
          value={searchText}
          onChangeText={setSearchText}
          placeholder={categoryKey === 'all' ? '搜索书名或作者' : `搜索${category.label}里的书`}
        />
      </View>

      <View style={styles.categoryBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContent}
        >
          {BOOK_CATEGORIES.map((item) => {
            const active = item.key === categoryKey;
            return (
              <Pressable
                key={item.key}
                onPress={() => setCategoryKey(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.categoryPill,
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
          })}
        </ScrollView>
      </View>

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
          contentContainerStyle={styles.content}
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
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  categoryContent: {
    paddingHorizontal: 14,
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
    paddingHorizontal: 10,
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
