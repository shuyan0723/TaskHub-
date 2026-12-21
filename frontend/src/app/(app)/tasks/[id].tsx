import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';

import { tasksApi } from '@/api/tasks';
import { TaskForm } from '@/components/TaskForm';
import { COLORS } from '@/theme';
import type { Task } from '@/types/task';
import { getErrorMessage } from '@/utils/error';

export default function EditTaskScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const taskId = Number(params.id);

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTask = useCallback(async () => {
    if (!Number.isInteger(taskId) || taskId <= 0) {
      setError('任务 id 不正确');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await tasksApi.getById(taskId);
      setTask(result);
    } catch (err) {
      setTask(null);
      setError(getErrorMessage(err, '加载任务失败，请重试'));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    void loadTask();
  }, [loadTask]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '编辑任务',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#ffffff',
        }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : task ? (
        <TaskForm task={task} onSaved={() => router.back()} />
      ) : (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? '任务不存在'}</Text>
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={() => {
                void loadTask();
              }}
            >
              重试
            </Button>
            <Button mode="text" onPress={() => router.back()}>
              返回
            </Button>
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  errorText: {
    color: COLORS.danger,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
});
