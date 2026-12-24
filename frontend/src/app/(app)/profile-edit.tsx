import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { Avatar, Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { usersApi } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function ProfileEditScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [savingError, setSavingError] = useState<string | null>(null);
  const [avatarMenuVisible, setAvatarMenuVisible] = useState(false);
  const [generatingAvatar, setGeneratingAvatar] = useState(false);

  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();
  const avatarUri = resolveAssetUrl(user?.avatarUrl);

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
    } catch (err) {
      showMessage('头像上传失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSavingError(null);
    try {
      await usersApi.updateProfile({
        nickname: nickname.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      router.back();
    } catch (err) {
      setSavingError(getErrorMessage(err, '保存失败，请稍后重试'));
    } finally {
      setSaving(false);
    }
  }

  function closeAvatarMenu() {
    if (generatingAvatar) {
      return;
    }
    setAvatarMenuVisible(false);
  }

  async function handleGenerateAvatar() {
    if (generatingAvatar) {
      return;
    }
    setGeneratingAvatar(true);
    try {
      await usersApi.generateAvatar();
      await refreshUser();
      setAvatarMenuVisible(false);
      showMessage('头像已生成', '已根据你的阅读喜好更新头像');
    } catch (err) {
      showMessage('AI 头像生成失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setGeneratingAvatar(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '编辑资料',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card} mode="outlined">
          <Card.Content style={styles.avatarSection}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" transition={200} />
            ) : (
              <Avatar.Text
                size={96}
                label={initial}
                style={styles.avatar}
                labelStyle={styles.avatarLabel}
              />
            )}
            <Text variant="bodySmall" style={styles.avatarHint}>
              设置一个头像，让书架更有你的样子
            </Text>
            <Button
              mode="outlined"
              icon="camera-outline"
              onPress={() => setAvatarMenuVisible(true)}
              loading={uploading}
              disabled={uploading || saving || generatingAvatar}
            >
              更换头像
            </Button>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              个人信息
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
            <Button
              mode="contained"
              onPress={() => {
                void handleSave();
              }}
              loading={saving}
              disabled={saving || uploading}
              style={styles.saveButton}
            >
              保存资料
            </Button>
          </Card.Content>
        </Card>

        <Pressable
          onPress={() => router.push('/account')}
          accessibilityRole="button"
          accessibilityLabel="切换账号"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <Card style={styles.card} mode="outlined">
            <Card.Content style={styles.switchRow}>
              <View style={styles.switchIcon}>
                <MaterialCommunityIcons name="account-switch-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.switchText}>
                <Text style={styles.switchTitle}>切换账号</Text>
                <Text style={styles.switchHint}>修改密码、退出登录</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
            </Card.Content>
          </Card>
        </Pressable>
      </ScrollView>

      <Modal
        visible={avatarMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={closeAvatarMenu}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeAvatarMenu}
            accessibilityLabel="关闭更换头像选项"
          />
          <Card style={styles.avatarMenuCard} mode="elevated">
            <Card.Content>
              <View style={styles.avatarMenuHeader}>
                <View style={styles.avatarMenuHeaderText}>
                  <Text variant="titleLarge" style={styles.avatarMenuTitle}>
                    更换头像
                  </Text>
                  <Text style={styles.avatarMenuHint}>
                    上传一张喜欢的照片，或让 AI 根据你的阅读喜好创作头像
                  </Text>
                </View>
                <Pressable
                  onPress={closeAvatarMenu}
                  accessibilityRole="button"
                  accessibilityLabel="关闭更换头像选项"
                  disabled={generatingAvatar}
                  style={styles.avatarMenuClose}
                >
                  <MaterialCommunityIcons name="close" size={22} color={COLORS.textMuted} />
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  setAvatarMenuVisible(false);
                  void handleChooseAvatar();
                }}
                disabled={uploading || generatingAvatar}
                accessibilityRole="button"
                accessibilityLabel="上传头像"
                style={({ pressed }) => [
                  styles.avatarOption,
                  pressed && styles.pressed,
                  (uploading || generatingAvatar) && styles.avatarOptionDisabled,
                ]}
              >
                <View style={styles.avatarOptionIcon}>
                  <MaterialCommunityIcons name="image-outline" size={22} color="#2563eb" />
                </View>
                <View style={styles.avatarOptionText}>
                  <Text style={styles.avatarOptionTitle}>上传头像</Text>
                  <Text style={styles.avatarOptionHint}>从相册选择一张照片</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
              </Pressable>

              <View style={styles.avatarOptionDivider} />

              <Pressable
                onPress={() => {
                  void handleGenerateAvatar();
                }}
                disabled={generatingAvatar}
                accessibilityRole="button"
                accessibilityLabel="AI 生成头像"
                style={({ pressed }) => [
                  styles.avatarOption,
                  pressed && styles.pressed,
                  generatingAvatar && styles.avatarOptionDisabled,
                ]}
              >
                <View style={[styles.avatarOptionIcon, styles.avatarAiIcon]}>
                  <MaterialCommunityIcons name="creation" size={22} color="#7c3aed" />
                </View>
                <View style={styles.avatarOptionText}>
                  <Text style={styles.avatarOptionTitle}>AI 生成头像</Text>
                  <Text style={styles.avatarOptionHint}>根据你书架上喜欢的书自动创作</Text>
                </View>
                {generatingAvatar ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
                )}
              </Pressable>

              {generatingAvatar ? (
                <View style={styles.avatarGenerating}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.avatarGeneratingText}>
                    正在根据你的阅读喜好创作头像，请稍候…
                  </Text>
                </View>
              ) : null}
            </Card.Content>
          </Card>
        </View>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  card: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#dbeafe',
  },
  avatar: {
    backgroundColor: '#dbeafe',
  },
  avatarLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  avatarHint: {
    marginTop: 12,
    marginBottom: 14,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  input: {
    marginTop: 12,
    backgroundColor: '#ffffff',
  },
  bioInput: {
    minHeight: 110,
  },
  error: {
    marginTop: 10,
    color: COLORS.danger,
  },
  saveButton: {
    marginTop: 18,
  },
  pressed: {
    opacity: 0.85,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  avatarMenuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  avatarMenuHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  avatarMenuHeaderText: {
    flex: 1,
    paddingRight: 8,
  },
  avatarMenuTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  avatarMenuHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  avatarMenuClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarOptionDisabled: {
    opacity: 0.6,
  },
  avatarOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  avatarAiIcon: {
    backgroundColor: '#f5f3ff',
  },
  avatarOptionText: {
    flex: 1,
  },
  avatarOptionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  avatarOptionHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  avatarOptionDivider: {
    height: 1,
    marginLeft: 52,
    backgroundColor: COLORS.border,
  },
  avatarGenerating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  avatarGeneratingText: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  switchText: {
    flex: 1,
  },
  switchTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  switchHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
});
