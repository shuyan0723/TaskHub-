import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dismissToast, subscribeToast, type ToastPayload } from '@/utils/toast';

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastPayload | null>(null);

  useEffect(() => subscribeToast(setToast), []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => {
      dismissToast();
    }, toast.duration);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 12 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="关闭提示"
        onPress={dismissToast}
        style={[styles.toast, toast.tone === 'error' && styles.errorToast]}
      >
        {toast.title ? <Text style={styles.title}>{toast.title}</Text> : null}
        {toast.message ? <Text style={styles.message}>{toast.message}</Text> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 20,
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  toast: {
    maxWidth: 360,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#1f2937',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  errorToast: {
    backgroundColor: '#991b1b',
  },
  title: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    marginTop: 2,
    color: '#f8fafc',
    fontSize: 12,
  },
});
