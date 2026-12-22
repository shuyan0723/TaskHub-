import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { rewardsApi } from '@/api/rewards';

const FLUSH_INTERVAL_MS = 15000;

/**
 * 阅读器在前台阅读时，每 15 秒上报一次时长；离开页面/切到后台时把剩余秒数补报。
 * 金币换算和每日上限由后端统一处理。
 */
export function useReadingReward(enabled: boolean) {
  const [focused, setFocused] = useState(true);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled || !focused || !appActive) {
      return;
    }

    let lastTick = Date.now();
    let pendingSeconds = 0;
    let stopped = false;

    const flush = async () => {
      const now = Date.now();
      const elapsed = Math.floor((now - lastTick) / 1000);
      if (elapsed <= 0) {
        return;
      }
      lastTick = now;
      pendingSeconds += elapsed;
      if (pendingSeconds < 15) {
        return;
      }
      const seconds = pendingSeconds;
      pendingSeconds = 0;
      try {
        await rewardsApi.recordReading(seconds);
      } catch {
        // 奖励上报失败不影响阅读；下一轮会继续计时。
      }
    };

    const timer = setInterval(() => {
      if (!stopped) {
        void flush();
      }
    }, FLUSH_INTERVAL_MS);

    return () => {
      stopped = true;
      clearInterval(timer);
      const elapsed = Math.floor((Date.now() - lastTick) / 1000);
      if (elapsed > 0) {
        pendingSeconds += elapsed;
      }
      if (pendingSeconds > 0) {
        void rewardsApi.recordReading(pendingSeconds).catch(() => undefined);
      }
    };
  }, [enabled, focused, appActive]);
}
