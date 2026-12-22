import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { Avatar, Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { usersApi } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function ProfileEditScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [savingError, setSavingError] = useState<string | null>(null);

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
      showMessage('头像已更新', '新的头像已经保存。');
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
      showMessage('资料已保存', '你的昵称和简介已更新。');
      router.back();
    } catch (err) {
      setSavingError(getErrorMessage(err, '保存失败，请稍后重试'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '编辑资料',
          headerStyle: { backgroundColor: COLORS.primary },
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
              onPress={() => {
                void handleChooseAvatar();
              }}
              loading={uploading}
              disabled={uploading || saving}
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
            <View style={styles.emailRow}>
              <Text variant="bodySmall" style={styles.emailLabel}>
                邮箱
              </Text>
              <Text variant="bodySmall" style={styles.emailValue}>
                {user?.email || '未绑定邮箱'}
              </Text>
            </View>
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
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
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
  emailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  emailLabel: {
    color: COLORS.textMuted,
  },
  emailValue: {
    color: COLORS.text,
  },
  error: {
    marginTop: 10,
    color: COLORS.danger,
  },
  saveButton: {
    marginTop: 18,
  },
});
