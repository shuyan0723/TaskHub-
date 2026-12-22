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

  function handleAction() {
    const action = toast?.onAction;
    dismissToast();
    if (action) {
      void action();
    }
  }

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 12 }]}>
      <View style={[styles.toast, toast.tone === 'error' && styles.errorToast]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="关闭提示"
          onPress={dismissToast}
          style={styles.textArea}
        >
          {toast.title ? <Text style={styles.title}>{toast.title}</Text> : null}
          {toast.message ? <Text style={styles.message}>{toast.message}</Text> : null}
        </Pressable>
        {toast.actionLabel && toast.onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={handleAction}
            style={styles.actionButton}
          >
            <Text style={styles.actionText}>{toast.actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  textArea: {
    flexShrink: 1,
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
  actionButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  actionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
