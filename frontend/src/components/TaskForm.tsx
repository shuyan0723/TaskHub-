import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import dayjs from 'dayjs';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { Button, Chip, Text, TextInput } from 'react-native-paper';

import { tasksApi } from '@/api/tasks';
import { COLORS } from '@/theme';
import type {
  Task,
  TaskCreateInput,
  TaskPriority,
  TaskStatus,
  TaskUpdateInput,
} from '@/types/task';
import { getErrorMessage } from '@/utils/error';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
} from '@/utils/taskMeta';

interface TaskFormProps {
  task?: Task;
  onSaved: () => void;
}

export function TaskForm({ task, onSaved }: TaskFormProps) {
  const isEdit = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'TODO');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM');
  const [dueDate, setDueDate] = useState<Date | null>(
    task?.dueDate ? new Date(task.dueDate) : null,
  );
  const [showPicker, setShowPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setError('标题不能为空');
      return;
    }
    if (trimmedTitle.length > 200) {
      setError('标题长度不能超过 200');
      return;
    }
    if (description.length > 5000) {
      setError('描述长度不能超过 5000');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (task) {
        const payload: TaskUpdateInput = {};

        if (trimmedTitle !== task.title) {
          payload.title = trimmedTitle;
        }
        if (description !== (task.description ?? '')) {
          payload.description = description;
        }
        if (status !== task.status) {
          payload.status = status;
        }
        if (priority !== task.priority) {
          payload.priority = priority;
        }

        const originalDue = task.dueDate ? new Date(task.dueDate).getTime() : null;
        const currentDue = dueDate ? dueDate.getTime() : null;
        if (originalDue !== currentDue && dueDate) {
          payload.dueDate = dueDate.toISOString();
        }

        if (Object.keys(payload).length > 0) {
          await tasksApi.update(task.id, payload);
        }
      } else {
        const payload: TaskCreateInput = {
          title: trimmedTitle,
          description: description.trim() ? description : undefined,
          status,
          priority,
          dueDate: dueDate ? dueDate.toISOString() : undefined,
        };
        await tasksApi.create(payload);
      }

      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, '保存失败，请重试'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput
          label="标题 *"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
          maxLength={200}
          style={styles.input}
        />

        <TextInput
          label="描述"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          multiline
          numberOfLines={4}
          style={[styles.input, styles.textArea]}
        />

        <Text variant="labelLarge" style={styles.label}>
          状态
        </Text>
        <View style={styles.chips}>
          {STATUS_OPTIONS.map((option) => (
            <Chip
              key={option}
              selected={status === option}
              onPress={() => setStatus(option)}
              mode="outlined"
            >
              {STATUS_LABELS[option]}
            </Chip>
          ))}
        </View>

        <Text variant="labelLarge" style={styles.label}>
          优先级
        </Text>
        <View style={styles.chips}>
          {PRIORITY_OPTIONS.map((option) => (
            <Chip
              key={option}
              selected={priority === option}
              onPress={() => setPriority(option)}
              mode="outlined"
            >
              {PRIORITY_LABELS[option]}
            </Chip>
          ))}
        </View>

        <Text variant="labelLarge" style={styles.label}>
          截止时间（可选）
        </Text>
        <Button
          mode="outlined"
          icon="calendar"
          onPress={() => setShowPicker(true)}
          style={styles.dateButton}
        >
          {dueDate ? dayjs(dueDate).format('YYYY-MM-DD') : '选择截止日期'}
        </Button>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting}
          style={styles.submitButton}
        >
          {isEdit ? '保存修改' : '创建任务'}
        </Button>
      </ScrollView>

      <DateTimePickerModal
        isVisible={showPicker}
        mode="date"
        date={dueDate ?? new Date()}
        onConfirm={(date) => {
          setDueDate(date);
          setShowPicker(false);
        }}
        onCancel={() => setShowPicker(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
  },
  textArea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  label: {
    marginTop: 4,
    marginBottom: 8,
    color: '#334155',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  dateButton: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  error: {
    color: '#dc2626',
    marginBottom: 12,
  },
  submitButton: {
    marginTop: 8,
  },
});
