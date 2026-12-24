import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { novelsApi } from '@/api/novels';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import {
  NOVEL_COVER_THEMES,
  NOVEL_GENRES,
  NOVEL_STATUS_LABELS,
  type NovelInput,
  type NovelStatus,
  type NovelSummary,
} from '@/types/novel';
import { getErrorMessage } from '@/utils/error';

interface NovelFormModalProps {
  visible: boolean;
  mode: 'create' | 'edit';
  initial?: NovelSummary | null;
  onClose: () => void;
  onSaved: (novel: NovelSummary) => void;
}

const NOVEL_STATUSES: NovelStatus[] = ['DRAFT', 'ONGOING', 'COMPLETED'];

export function NovelFormModal({
  visible,
  mode,
  initial,
  onClose,
  onSaved,
}: NovelFormModalProps) {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState(NOVEL_GENRES[0]);
  const [synopsis, setSynopsis] = useState('');
  const [status, setStatus] = useState<NovelStatus>('ONGOING');
  const [coverColor, setCoverColor] = useState('blue');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setTitle(initial?.title ?? '');
    setGenre(initial?.genre ?? NOVEL_GENRES[0]);
    setSynopsis(initial?.synopsis ?? '');
    setStatus(initial?.status ?? 'ONGOING');
    setCoverColor(initial?.coverColor ?? 'blue');
    setError(null);
  }, [visible, initial]);

  async function handleSave() {
    if (saving) {
      return;
    }
    if (!title.trim()) {
      setError('请输入书名');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input: NovelInput = {
        title: title.trim(),
        genre,
        synopsis: synopsis.trim() || null,
        status,
        coverColor,
      };
      const saved =
        mode === 'create' || !initial
          ? await novelsApi.create(input)
          : await novelsApi.update(initial.id, input);
      onSaved(saved);
    } catch (err) {
      setError(getErrorMessage(err, '保存失败，请稍后重试'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!saving) {
          onClose();
        }
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!saving) {
              onClose();
            }
          }}
          accessibilityLabel="关闭小说编辑"
        />
        <View style={[styles.sheetWrap, { paddingBottom: insets.bottom + 10 }]}>
          <Card style={styles.sheet} mode="elevated">
            <Card.Content style={styles.sheetContent}>
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text variant="titleLarge" style={styles.headerTitle}>
                    {mode === 'create' ? '新建小说' : '编辑作品'}
                  </Text>
                  <Text style={styles.headerHint}>
                    {mode === 'create'
                      ? '给你的故事起个名字，选一个类型和封面配色'
                      : '修改作品信息，已发布的章节不会受影响'}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="关闭小说编辑"
                  style={styles.closeButton}
                >
                  <MaterialCommunityIcons name="close" size={22} color={COLORS.textMuted} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <TextInput
                  label="书名"
                  value={title}
                  onChangeText={setTitle}
                  mode="outlined"
                  maxLength={120}
                  style={styles.input}
                  disabled={saving}
                />

                <Text style={styles.fieldLabel}>类型</Text>
                <View style={styles.chipWrap}>
                  {NOVEL_GENRES.map((item) => {
                    const active = genre === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setGenre(item)}
                        disabled={saving}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <TextInput
                  label="作品简介"
                  value={synopsis}
                  onChangeText={setSynopsis}
                  mode="outlined"
                  multiline
                  numberOfLines={3}
                  maxLength={1000}
                  placeholder="介绍一下你的故事吧"
                  style={[styles.input, styles.synopsisInput]}
                  disabled={saving}
                />

                <Text style={styles.fieldLabel}>作品状态</Text>
                <View style={styles.chipWrap}>
                  {NOVEL_STATUSES.map((item) => {
                    const active = status === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setStatus(item)}
                        disabled={saving}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {NOVEL_STATUS_LABELS[item]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>封面配色</Text>
                <View style={styles.colorRow}>
                  {NOVEL_COVER_THEMES.map((theme) => {
                    const active = coverColor === theme.key;
                    return (
                      <Pressable
                        key={theme.key}
                        onPress={() => setCoverColor(theme.key)}
                        disabled={saving}
                        accessibilityRole="button"
                        accessibilityLabel={theme.label}
                        accessibilityState={{ selected: active }}
                        style={[styles.colorOption, active && styles.colorOptionActive]}
                      >
                        <LinearGradient
                          colors={theme.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.colorSwatch}
                        >
                          {active ? (
                            <MaterialCommunityIcons name="check" size={16} color="#ffffff" />
                          ) : null}
                        </LinearGradient>
                      </Pressable>
                    );
                  })}
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}
              </ScrollView>

              <View style={styles.actions}>
                <Button mode="text" onPress={onClose} disabled={saving}>
                  取消
                </Button>
                <Button
                  mode="contained"
                  onPress={() => {
                    void handleSave();
                  }}
                  loading={saving}
                  disabled={saving}
                >
                  {mode === 'create' ? '创建作品' : '保存修改'}
                </Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetWrap: {
    paddingHorizontal: 12,
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
  },
  sheetContent: {
    maxHeight: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerText: {
    flex: 1,
    paddingRight: 8,
  },
  headerTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  headerHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: 4,
  },
  input: {
    marginTop: 10,
    backgroundColor: '#ffffff',
  },
  synopsisInput: {
    minHeight: 96,
  },
  fieldLabel: {
    marginTop: 14,
    marginBottom: 8,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#eff6ff',
  },
  chipText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorOption: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionActive: {
    borderColor: COLORS.primary,
  },
  colorSwatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    marginTop: 10,
    color: COLORS.danger,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
  },
});
