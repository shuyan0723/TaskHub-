import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, FAB, IconButton, Searchbar, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tasksApi } from '@/api/tasks';
import { useAuth } from '@/auth/AuthContext';
import { FilterSheet, type FilterValue } from '@/components/FilterSheet';
import { TaskCard } from '@/components/TaskCard';
import { useTasks } from '@/hooks/useTasks';
import { COLORS } from '@/theme';
import type { Task } from '@/types/task';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function TaskListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const {
    items,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    error,
    keywordInput,
    setKeywordInput,
    status,
    priority,
    sortBy,
    sortDir,
    setStatus,
    setPriority,
    setSortBy,
    setSortDir,
    loadMore,
    refresh,
  } = useTasks();

  const [filterVisible, setFilterVisible] = useState(false);

  // 用 ref 保存最新的 refresh，避免 useFocusEffect 因依赖变化而重复触发
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refreshRef.current();
    }, []),
  );

  function handleLogout() {
    confirmAction('退出登录', '确定退出当前账号吗？', '退出', async () => {
      await logout();
    });
  }

  function handleDelete(task: Task) {
    confirmAction('删除任务', `确定删除「${task.title}」吗？`, '删除', async () => {
      try {
        await tasksApi.remove(task.id);
        await refreshRef.current();
      } catch (err) {
        showMessage('删除失败', getErrorMessage(err, '删除失败，请重试'));
      }
    });
  }

  function handleApplyFilter(value: FilterValue) {
    setStatus(value.status);
    setPriority(value.priority);
    setSortBy(value.sortBy);
    setSortDir(value.sortDir);
    setFilterVisible(false);
  }

  const hasActiveFilter = Boolean(status || priority);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerText}>
          <Text variant="titleLarge" style={styles.headerTitle}>
            我的任务
          </Text>
          <Text variant="bodySmall" style={styles.headerSubtitle}>
            {user?.nickname || user?.username}
          </Text>
        </View>
        <View style={styles.headerActions}>
          {user?.role === 'ADMIN' ? (
            <IconButton
              icon="shield-account-outline"
              onPress={() => router.push('/admin')}
              accessibilityLabel="管理后台"
            />
          ) : null}
          <IconButton icon="logout" onPress={handleLogout} accessibilityLabel="退出登录" />
        </View>
      </View>

      <View style={styles.toolbar}>
        <Searchbar
          placeholder="搜索标题或描述"
          value={keywordInput}
          onChangeText={setKeywordInput}
          style={styles.searchbar}
        />
        <View style={styles.toolbarRow}>
          <Button
            mode="outlined"
            compact
            icon="filter-variant"
            onPress={() => setFilterVisible(true)}
          >
            {hasActiveFilter ? '筛选/排序（已启用）' : '筛选/排序'}
          </Button>
          <Text variant="bodySmall" style={styles.countText}>
            共 {totalElements} 条
          </Text>
        </View>
      </View>

      {error && !loading ? (
        <View style={styles.errorRow}>
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
          <Button
            compact
            onPress={() => {
              void refreshRef.current();
            }}
          >
            重试
          </Button>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              onEdit={(task) => router.push(`/tasks/${task.id}`)}
              onDelete={handleDelete}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void refreshRef.current();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={() => {
            void loadMore();
          }}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text variant="titleMedium">还没有任务</Text>
              <Text variant="bodySmall" style={styles.emptyHint}>
                点击右下角按钮创建第一个任务
              </Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footerLoader} color={COLORS.primary} />
            ) : undefined
          }
        />
      )}

      <FAB
        icon="plus"
        label="新建任务"
        style={[styles.fab, { bottom: insets.bottom + 16 }]}
        onPress={() => router.push('/tasks/new')}
      />

      <FilterSheet
        visible={filterVisible}
        status={status}
        priority={priority}
        sortBy={sortBy}
        sortDir={sortDir}
        onDismiss={() => setFilterVisible(false)}
        onApply={handleApplyFilter}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingBottom: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolbar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  searchbar: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  countText: {
    color: COLORS.textMuted,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    marginRight: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 110,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 64,
  },
  emptyHint: {
    marginTop: 6,
    color: COLORS.textMuted,
  },
  footerLoader: {
    marginVertical: 16,
  },
  fab: {
    position: 'absolute',
    right: 20,
  },
});
