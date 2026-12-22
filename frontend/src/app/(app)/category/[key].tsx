import React, { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookMasonry } from '@/components/BookMasonry';
import { BookSearchBar } from '@/components/BookSearchBar';
import { findCategory } from '@/constants/bookCategories';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useHomeBooks } from '@/hooks/useHomeBooks';
import { COLORS } from '@/theme';
import type { Book } from '@/types/book';

export default function CategoryScreen() {
  const params = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const category = findCategory(String(params.key));
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText.trim(), 350);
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
    tag: category?.tag,
    language: category?.language,
    keyword: debouncedSearch || undefined,
  });

  function handleBookPress(book: Book) {
    router.push(`/book/${book.id}`);
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: category?.label ?? '分类',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#ffffff',
        }}
      />

      <View style={styles.searchWrap}>
        <BookSearchBar
          value={searchText}
          onChangeText={setSearchText}
          placeholder={category ? `搜索${category.label}里的书` : '搜索书名或作者'}
        />
      </View>

      {!category ? (
        <View style={styles.center}>
          <Text variant="titleMedium">分类不存在</Text>
          <Button mode="contained" onPress={() => router.back()} style={styles.retryButton}>
            返回
          </Button>
        </View>
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书单加载失败</Text>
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
      ) : (
        <ScrollView
          style={styles.screen}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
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
          <View style={styles.intro}>
            <View style={[styles.iconBox, { backgroundColor: category.tint }]}>
              <MaterialCommunityIcons name={category.icon} size={22} color={category.color} />
            </View>
            <View style={styles.introText}>
              <Text variant="titleMedium" style={styles.introTitle}>
                {category.label}
              </Text>
              <Text variant="bodySmall" style={styles.introDescription}>
                {category.description} · 共 {totalElements} 本
              </Text>
            </View>
          </View>

          {items.length === 0 ? (
            <View style={styles.empty}>
              <Text variant="bodySmall" style={styles.errorText}>
                {searching ? '没有找到相关书籍。' : '这个分类下暂时没有书。'}
              </Text>
              {searching ? (
                <Button mode="outlined" onPress={() => setSearchText('')}>
                  清空搜索
                </Button>
              ) : null}
            </View>
          ) : (
            <BookMasonry books={items} onPress={handleBookPress} />
          )}

          {loadingMore ? (
            <ActivityIndicator style={styles.footerLoader} color={COLORS.primary} />
          ) : !hasMore && items.length > 0 ? (
            <Text variant="bodySmall" style={styles.endText}>
              已经到底了，共 {totalElements} 本
            </Text>
          ) : null}
        </ScrollView>
      )}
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
  retryButton: {
    marginTop: 4,
  },
  content: {
    paddingHorizontal: 10,
    paddingTop: 12,
  },
  searchWrap: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 2,
    backgroundColor: COLORS.background,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
  },
  introTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  introDescription: {
    marginTop: 2,
    color: COLORS.textMuted,
  },
  empty: {
    paddingTop: 40,
    alignItems: 'center',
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
