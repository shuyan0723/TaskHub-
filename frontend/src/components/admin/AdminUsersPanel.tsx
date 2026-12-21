import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { Button, Card, Chip, Searchbar, Text } from 'react-native-paper';

import { adminApi } from '@/api/admin';
import { useAuth } from '@/auth/AuthContext';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { COLORS } from '@/theme';
import type { User, UserRole } from '@/types/user';
import { formatDateTime } from '@/utils/date';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export function AdminUsersPanel() {
  const { user: currentUser } = useAuth();
  const {
    items,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    error,
    keywordInput,
    setKeywordInput,
    loadMore,
    refresh,
  } = useAdminUsers();

  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  function handleToggleRole(target: User) {
    const nextRole: UserRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const actionLabel = nextRole === 'ADMIN' ? '设为管理员' : '设为普通用户';
    confirmAction(
      '修改用户角色',
      `确定把「${target.username}」${actionLabel}吗？`,
      actionLabel,
      async () => {
        try {
          await adminApi.updateUserRole(target.id, nextRole);
          await refreshRef.current();
        } catch (err) {
          showMessage('修改失败', getErrorMessage(err, '修改失败，请重试'));
        }
      },
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.toolbar}>
        <Searchbar
          placeholder="搜索用户名或邮箱"
          value={keywordInput}
          onChangeText={setKeywordInput}
          style={styles.searchbar}
        />
        <Text variant="bodySmall" style={styles.countText}>
          共 {totalElements} 个用户
        </Text>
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
          renderItem={({ item }) => {
            const isSelf = currentUser?.id === item.id;
            const isAdmin = item.role === 'ADMIN';
            return (
              <Card style={styles.card} mode="outlined">
                <Card.Content>
                  <View style={styles.userHeader}>
                    <View style={styles.userInfo}>
                      <Text variant="titleMedium" style={styles.username} numberOfLines={1}>
                        {item.username}
                      </Text>
                      <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>
                        {item.email}
                      </Text>
                    </View>
                    <Chip
                      compact
                      style={styles.roleChip}
                      textStyle={{ color: isAdmin ? COLORS.primary : COLORS.textMuted }}
                    >
                      {isAdmin ? '管理员' : '普通用户'}
                    </Chip>
                  </View>

                  {item.nickname ? (
                    <Text variant="bodySmall" style={styles.muted}>
                      昵称：{item.nickname}
                    </Text>
                  ) : null}
                  <Text variant="bodySmall" style={styles.muted}>
                    ID：{item.id} · 注册时间：{formatDateTime(item.createdAt)}
                  </Text>

                  <View style={styles.footerRow}>
                    {isSelf ? (
                      <Text variant="bodySmall" style={styles.selfLabel}>
                        当前登录账号
                      </Text>
                    ) : (
                      <Button mode="outlined" compact onPress={() => handleToggleRole(item)}>
                        {isAdmin ? '设为普通用户' : '设为管理员'}
                      </Button>
                    )}
                  </View>
                </Card.Content>
              </Card>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text variant="titleMedium">没有找到用户</Text>
              <Text variant="bodySmall" style={styles.emptyHint}>
                换个关键词试试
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
  countText: {
    marginTop: 8,
    color: COLORS.textMuted,
    textAlign: 'right',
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
    paddingTop: 10,
    paddingBottom: 24,
  },
  card: {
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: COLORS.border,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  userInfo: {
    flex: 1,
    marginRight: 8,
  },
  username: {
    fontWeight: '600',
    color: COLORS.text,
  },
  muted: {
    color: COLORS.textMuted,
    marginTop: 4,
  },
  roleChip: {
    backgroundColor: '#f1f5f9',
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  selfLabel: {
    color: COLORS.textMuted,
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
