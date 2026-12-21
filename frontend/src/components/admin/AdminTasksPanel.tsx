import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { Button, Searchbar, Text, TextInput } from 'react-native-paper';

import { adminApi } from '@/api/admin';
import { FilterSheet, type FilterValue } from '@/components/FilterSheet';
import { TaskCard } from '@/components/TaskCard';
import { useAdminTasks } from '@/hooks/useAdminTasks';
import { COLORS } from '@/theme';
import type { Task } from '@/types/task';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export function AdminTasksPanel() {
  const {
    items,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    error,
    keywordInput,
    setKeywordInput,
    userIdInput,
    setUserIdInput,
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
  } = useAdminTasks();

  const [filterVisible, setFilterVisible] = useState(false);
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  function handleDelete(task: Task) {
    confirmAction('删除任务', `确定删除「${task.title}」吗？`, '删除', async () => {
      try {
        await adminApi.deleteTask(task.id);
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
      <View style={styles.toolbar}>
        <Searchbar
          placeholder="搜索任务标题或描述"
          value={keywordInput}
          onChangeText={setKeywordInput}
          style={styles.searchbar}
        />
        <TextInput
          label="用户 ID（可选）"
          value={userIdInput}
          onChangeText={setUserIdInput}
          mode="outlined"
          dense
          keyboardType="numeric"
          style={styles.userFilter}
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
          renderItem={({ item }) => (
            <TaskCard task={item} showOwner onDelete={handleDelete} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text variant="titleMedium">暂无任务</Text>
              <Text variant="bodySmall" style={styles.emptyHint}>
                可以调整筛选条件后重试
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
  userFilter: {
    marginTop: 10,
    backgroundColor: '#ffffff',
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
    paddingBottom: 24,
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
});
