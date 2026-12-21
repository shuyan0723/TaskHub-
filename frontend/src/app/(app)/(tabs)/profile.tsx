import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { confirmAction } from '@/utils/dialogs';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();

  function handleLogout() {
    confirmAction('退出登录', '确定退出当前账号吗？', '退出', async () => {
      await logout();
    });
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 28 }]}>
      <Text variant="headlineSmall" style={styles.title}>
        我的
      </Text>

      <Card style={styles.card} mode="outlined">
        <Card.Content style={styles.profile}>
          <Avatar.Text
            size={72}
            label={initial}
            style={styles.avatar}
            labelStyle={styles.avatarLabel}
          />
          <Text variant="titleLarge" style={styles.name}>
            {displayName}
          </Text>
          <Text variant="bodySmall" style={styles.email}>
            {user?.email}
          </Text>
        </Card.Content>
      </Card>

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          <Text variant="titleSmall" style={styles.sectionTitle}>
            阅读空间
          </Text>
          <Text variant="bodySmall" style={styles.hint}>
            头像上传、阅读统计和偏好设置会在后续阶段接入。
          </Text>
        </Card.Content>
      </Card>

      <Button mode="outlined" onPress={handleLogout} icon="logout" style={styles.logout}>
        退出登录
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 24,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 20,
  },
  card: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  profile: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatar: {
    backgroundColor: '#dbeafe',
  },
  avatarLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  name: {
    marginTop: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  email: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontWeight: '600',
    color: COLORS.text,
  },
  hint: {
    marginTop: 8,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  logout: {
    marginTop: 8,
  },
});
