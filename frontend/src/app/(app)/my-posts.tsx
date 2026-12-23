import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { postsApi } from '@/api/posts';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { Post } from '@/types/post';
import { getErrorMessage } from '@/utils/error';

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function MyPostsScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<Post[]>([]);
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
      setPosts(await postsApi.myPosts());
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载帖子失败'));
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

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error && posts.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.stateTitle}>帖子加载失败</Text>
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
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '我的帖子',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
          headerRight: () => (
            <IconButton
              icon="plus"
              iconColor="#ffffff"
              accessibilityLabel="发帖子"
              onPress={() => router.push('/post-create')}
            />
          ),
        }}
      />
      <FlatList
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 30 },
          posts.length === 0 && styles.emptyContent,
        ]}
        data={posts}
        keyExtractor={(item) => String(item.id)}
        refreshing={refreshing}
        onRefresh={() => {
          void load('refresh');
        }}
        ListEmptyComponent={
          <View style={styles.center}>
            <MaterialCommunityIcons name="post-outline" size={46} color={COLORS.textMuted} />
            <Text style={styles.stateTitle}>还没有发过帖子</Text>
            <Text style={styles.stateText}>点右上角的加号，写下你的第一篇读书帖子。</Text>
            <Button
              mode="contained"
              icon="plus"
              onPress={() => router.push('/post-create')}
            >
              发帖子
            </Button>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.title}>
                {item.title}
              </Text>
              <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
              <Text style={styles.body}>{item.content}</Text>
            </Card.Content>
          </Card>
        )}
      />
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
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
  card: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  title: {
    color: COLORS.text,
    fontWeight: '700',
    lineHeight: 24,
  },
  time: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  body: {
    marginTop: 12,
    color: '#475569',
    lineHeight: 23,
  },
});
