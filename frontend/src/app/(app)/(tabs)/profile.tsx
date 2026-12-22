import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Avatar, Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { rewardsApi } from '@/api/rewards';
import { shelfApi } from '@/api/shelf';
import { usersApi } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout, refreshUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [savingError, setSavingError] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    shelfCount: number;
    readingCount: number;
    finishedCount: number;
    todayReadingSeconds: number;
    coinBalance: number;
  } | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const [shelf, reward] = await Promise.all([shelfApi.list(), rewardsApi.summary()]);
      setStats({
        shelfCount: shelf.length,
        readingCount: shelf.filter((item) => item.status === 'READING').length,
        finishedCount: shelf.filter((item) => item.status === 'FINISHED').length,
        todayReadingSeconds: reward.todayReadingSeconds,
        coinBalance: reward.coinBalance,
      });
    } catch {
      // 统计信息加载失败不阻塞个人资料页。
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadStats();
    }, [loadStats]),
  );

  useEffect(() => {
    if (!editing) {
      setNickname(user?.nickname ?? '');
      setBio(user?.bio ?? '');
    }
  }, [user, editing]);

  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();
  const avatarUri = resolveAssetUrl(user?.avatarUrl);

  function formatReadingTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes > 0) {
      return `${minutes} 分`;
    }
    return `${seconds} 秒`;
  }

  async function handleChooseAvatar() {
    setUploading(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showMessage('需要相册权限', '请在系统设置中允许 BookHub 访问相册');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const form = new FormData();
      const fallbackName = `avatar-${Date.now()}.jpg`;
      if (Platform.OS === 'web') {
        if (asset.file) {
          form.append('file', asset.file, asset.fileName ?? fallbackName);
        } else {
          const response = await fetch(asset.uri);
          const blob = await response.blob();
          form.append('file', blob, asset.fileName ?? fallbackName);
        }
      } else {
        const contentType = asset.mimeType ?? 'image/jpeg';
        const extension = contentType.includes('png') ? 'png' : 'jpg';
        form.append(
          'file',
          {
            uri: asset.uri,
            name: asset.fileName ?? `avatar-${Date.now()}.${extension}`,
            type: contentType,
          } as unknown as Blob,
        );
      }

      await usersApi.uploadAvatar(form);
      await refreshUser();
      showMessage('头像已更新', '新的头像已经保存。');
    } catch (err) {
      showMessage('头像上传失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProfile() {
    setSaving(true);
    setSavingError(null);
    try {
      await usersApi.updateProfile({
        nickname: nickname.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      setEditing(false);
      showMessage('资料已保存', '你的昵称和简介已更新。');
    } catch (err) {
      setSavingError(getErrorMessage(err, '保存失败，请稍后重试'));
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    confirmAction('退出登录', '确定退出当前账号吗？', '退出', async () => {
      await logout();
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 32 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text variant="headlineSmall" style={styles.title}>
        我的
      </Text>

      <Card style={styles.card} mode="outlined">
        <Card.Content style={styles.profile}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" transition={200} />
          ) : (
            <Avatar.Text
              size={86}
              label={initial}
              style={styles.avatar}
              labelStyle={styles.avatarLabel}
            />
          )}
          <Text variant="titleLarge" style={styles.name}>
            {displayName}
          </Text>
          <Text variant="bodySmall" style={styles.email}>
            {user?.email}
          </Text>
          {!editing && user?.bio ? (
            <Text variant="bodySmall" style={styles.bio}>
              {user.bio}
            </Text>
          ) : null}
          <Button
            mode="outlined"
            icon="camera-outline"
            onPress={() => {
              void handleChooseAvatar();
            }}
            loading={uploading}
            disabled={uploading || saving}
            style={styles.avatarButton}
          >
            更换头像
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.shelfCount ?? 0}</Text>
              <Text style={styles.statLabel}>书架</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatReadingTime(stats?.todayReadingSeconds ?? 0)}</Text>
              <Text style={styles.statLabel}>今日阅读</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{(stats?.coinBalance ?? 0).toLocaleString()}</Text>
              <Text style={styles.statLabel}>金币</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          <Pressable onPress={() => router.push('/bookshelf')} style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: '#dbeafe' }]}>
              <MaterialCommunityIcons name="bookshelf" size={20} color="#2563eb" />
            </View>
            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>我的书架</Text>
              <Text style={styles.menuDescription}>
                共 {stats?.shelfCount ?? 0} 本 · 在读 {stats?.readingCount ?? 0} · 已读 {stats?.finishedCount ?? 0}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </Pressable>
          <View style={styles.menuDivider} />
          <Pressable onPress={() => router.push('/rewards')} style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: '#fef3c7' }]}>
              <MaterialCommunityIcons name="cash-multiple" size={20} color="#b45309" />
            </View>
            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>金币账户</Text>
              <Text style={styles.menuDescription}>余额 {stats?.coinBalance ?? 0} 金币</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </Pressable>
        </Card.Content>
      </Card>

      <Card style={styles.card} mode="outlined">
        <Card.Content>
          {editing ? (
            <>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                编辑资料
              </Text>
              <TextInput
                label="昵称"
                value={nickname}
                onChangeText={setNickname}
                mode="outlined"
                maxLength={50}
                style={styles.input}
                disabled={saving}
              />
              <TextInput
                label="简介"
                value={bio}
                onChangeText={setBio}
                mode="outlined"
                multiline
                numberOfLines={4}
                maxLength={500}
                style={[styles.input, styles.bioInput]}
                disabled={saving}
              />
              {savingError ? <Text style={styles.error}>{savingError}</Text> : null}
              <View style={styles.buttonRow}>
                <Button
                  mode="contained"
                  onPress={() => {
                    void handleSaveProfile();
                  }}
                  loading={saving}
                  disabled={saving}
                  style={styles.rowButton}
                >
                  保存
                </Button>
                <Button
                  mode="text"
                  onPress={() => {
                    setEditing(false);
                    setSavingError(null);
                    setNickname(user?.nickname ?? '');
                    setBio(user?.bio ?? '');
                  }}
                  disabled={saving}
                  style={styles.rowButton}
                >
                  取消
                </Button>
              </View>
            </>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  个人资料
                </Text>
                <Button
                  compact
                  mode="text"
                  onPress={() => setEditing(true)}
                  disabled={uploading}
                >
                  编辑
                </Button>
              </View>
              <Text variant="bodySmall" style={styles.infoRow}>
                昵称：{user?.nickname || '未设置'}
              </Text>
              <Text variant="bodySmall" style={styles.infoRow}>
                简介：{user?.bio || '还没有简介'}
              </Text>
            </>
          )}
        </Card.Content>
      </Card>

      <Button mode="outlined" onPress={handleLogout} icon="logout" style={styles.logout}>
        退出登录
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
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
    borderRadius: 16,
  },
  profile: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  avatar: {
    backgroundColor: '#dbeafe',
  },
  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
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
  bio: {
    marginTop: 10,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  avatarButton: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontWeight: '600',
    color: COLORS.text,
  },
  infoRow: {
    marginTop: 10,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitle: {
    color: COLORS.text,
    fontWeight: '600',
  },
  menuDescription: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
    marginLeft: 50,
  },
  input: {
    marginTop: 12,
    backgroundColor: '#ffffff',
  },
  bioInput: {
    minHeight: 100,
  },
  error: {
    marginTop: 8,
    color: COLORS.danger,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  rowButton: {
    flex: 1,
  },
  logout: {
    marginTop: 8,
  },
});
