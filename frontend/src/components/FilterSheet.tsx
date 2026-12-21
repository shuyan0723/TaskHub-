import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TaskPriority, TaskStatus } from '@/types/task';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  SORT_DIR_OPTIONS,
  SORT_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  type SortBy,
  type SortDir,
} from '@/utils/taskMeta';

export interface FilterValue {
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy: SortBy;
  sortDir: SortDir;
}

interface FilterSheetProps {
  visible: boolean;
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy: SortBy;
  sortDir: SortDir;
  onDismiss: () => void;
  onApply: (value: FilterValue) => void;
}

export function FilterSheet({
  visible,
  status,
  priority,
  sortBy,
  sortDir,
  onDismiss,
  onApply,
}: FilterSheetProps) {
  const insets = useSafeAreaInsets();
  const [draftStatus, setDraftStatus] = useState<TaskStatus | undefined>(status);
  const [draftPriority, setDraftPriority] = useState<TaskPriority | undefined>(priority);
  const [draftSortBy, setDraftSortBy] = useState<SortBy>(sortBy);
  const [draftSortDir, setDraftSortDir] = useState<SortDir>(sortDir);

  useEffect(() => {
    if (visible) {
      setDraftStatus(status);
      setDraftPriority(priority);
      setDraftSortBy(sortBy);
      setDraftSortDir(sortDir);
    }
  }, [visible, status, priority, sortBy, sortDir]);

  function reset() {
    setDraftStatus(undefined);
    setDraftPriority(undefined);
    setDraftSortBy('createdAt');
    setDraftSortDir('desc');
  }

  function apply() {
    onApply({
      status: draftStatus,
      priority: draftPriority,
      sortBy: draftSortBy,
      sortDir: draftSortDir,
    });
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text variant="titleMedium" style={styles.title}>
            筛选与排序
          </Text>

          <Text variant="labelLarge" style={styles.section}>
            状态
          </Text>
          <View style={styles.chips}>
            <Chip selected={draftStatus === undefined} onPress={() => setDraftStatus(undefined)} mode="outlined">
              全部
            </Chip>
            {STATUS_OPTIONS.map((option) => (
              <Chip
                key={option}
                selected={draftStatus === option}
                onPress={() => setDraftStatus(option)}
                mode="outlined"
              >
                {STATUS_LABELS[option]}
              </Chip>
            ))}
          </View>

          <Text variant="labelLarge" style={styles.section}>
            优先级
          </Text>
          <View style={styles.chips}>
            <Chip
              selected={draftPriority === undefined}
              onPress={() => setDraftPriority(undefined)}
              mode="outlined"
            >
              全部
            </Chip>
            {PRIORITY_OPTIONS.map((option) => (
              <Chip
                key={option}
                selected={draftPriority === option}
                onPress={() => setDraftPriority(option)}
                mode="outlined"
              >
                {PRIORITY_LABELS[option]}
              </Chip>
            ))}
          </View>

          <Text variant="labelLarge" style={styles.section}>
            排序字段
          </Text>
          <View style={styles.chips}>
            {SORT_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                selected={draftSortBy === option.value}
                onPress={() => setDraftSortBy(option.value)}
                mode="outlined"
              >
                {option.label}
              </Chip>
            ))}
          </View>

          <Text variant="labelLarge" style={styles.section}>
            排序方向
          </Text>
          <View style={styles.chips}>
            {SORT_DIR_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                selected={draftSortDir === option.value}
                onPress={() => setDraftSortDir(option.value)}
                mode="outlined"
              >
                {option.label}
              </Chip>
            ))}
          </View>

          <Divider style={styles.divider} />

          <View style={styles.buttons}>
            <Button mode="outlined" onPress={reset} style={styles.button}>
              重置
            </Button>
            <Button mode="contained" onPress={apply} style={styles.button}>
              应用
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  title: {
    fontWeight: '600',
    marginBottom: 6,
  },
  section: {
    marginTop: 14,
    marginBottom: 8,
    color: '#334155',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  divider: {
    marginTop: 18,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
  },
});
