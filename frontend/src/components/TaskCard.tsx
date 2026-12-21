import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Chip, IconButton, Text } from 'react-native-paper';

import type { Task } from '@/types/task';
import { formatDateTime } from '@/utils/date';
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from '@/utils/taskMeta';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export const TaskCard = memo(function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  return (
    <Card style={styles.card} mode="outlined">
      <Card.Content>
        <View style={styles.titleRow}>
          <Text variant="titleMedium" style={styles.title} numberOfLines={2}>
            {task.title}
          </Text>
          <View style={styles.actions}>
            <IconButton
              icon="pencil-outline"
              size={20}
              onPress={() => onEdit(task)}
              accessibilityLabel="编辑任务"
            />
            <IconButton
              icon="trash-can-outline"
              size={20}
              iconColor="#dc2626"
              onPress={() => onDelete(task)}
              accessibilityLabel="删除任务"
            />
          </View>
        </View>

        {task.description ? (
          <Text variant="bodyMedium" style={styles.description} numberOfLines={3}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <Chip
            compact
            style={styles.chip}
            textStyle={{ color: STATUS_COLORS[task.status] }}
          >
            {STATUS_LABELS[task.status]}
          </Chip>
          <Chip
            compact
            style={styles.chip}
            textStyle={{ color: PRIORITY_COLORS[task.priority] }}
          >
            {PRIORITY_LABELS[task.priority]}优先级
          </Chip>
        </View>

        <Text variant="bodySmall" style={styles.dueDate}>
          截止：{formatDateTime(task.dueDate)}
        </Text>
      </Card.Content>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
    fontWeight: '600',
    color: '#0f172a',
  },
  actions: {
    flexDirection: 'row',
    marginTop: -6,
    marginRight: -8,
  },
  description: {
    marginTop: 2,
    color: '#475569',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    backgroundColor: '#f1f5f9',
  },
  dueDate: {
    marginTop: 8,
    color: '#64748b',
  },
});
