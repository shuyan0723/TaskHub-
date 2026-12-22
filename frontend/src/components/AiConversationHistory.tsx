import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, Button, IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { AiConversationSummary } from '@/types/ai';

interface AiConversationHistoryProps {
  visible: boolean;
  conversations: AiConversationSummary[];
  loading: boolean;
  currentConversationId: number | null;
  onClose: () => void;
  onSelect: (conversation: AiConversationSummary) => void;
  onNewChat?: () => void;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function AiConversationHistory({
  visible,
  conversations,
  loading,
  currentConversationId,
  onClose,
  onSelect,
  onNewChat,
}: AiConversationHistoryProps) {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.82, 340);
  const slide = useRef(new Animated.Value(-drawerWidth)).current;

  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        gesture.dx < -8 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
      onPanResponderMove: (_event, gesture) => {
        slide.setValue(Math.min(0, Math.max(-drawerWidth, gesture.dx)));
      },
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dx < -drawerWidth * 0.22 || gesture.vx < -0.45) {
          Animated.timing(slide, {
            toValue: -drawerWidth,
            duration: 160,
            useNativeDriver: false,
          }).start(({ finished }) => {
            if (finished) {
              onClose();
            }
          });
        } else {
          Animated.spring(slide, {
            toValue: 0,
            bounciness: 0,
            speed: 18,
            useNativeDriver: false,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(slide, {
          toValue: 0,
          bounciness: 0,
          speed: 18,
          useNativeDriver: false,
        }).start();
      },
    }),
    [drawerWidth, onClose, slide],
  );

  useEffect(() => {
    if (visible) {
      slide.setValue(-drawerWidth);
      Animated.timing(slide, {
        toValue: 0,
        duration: 220,
        useNativeDriver: false,
      }).start();
    }
  }, [drawerWidth, slide, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="关闭最近对话"
        />
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.drawer,
            {
              width: drawerWidth,
              paddingTop: insets.top + 10,
              paddingBottom: insets.bottom + 12,
              transform: [{ translateX: slide }],
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.brandIcon}>
              <MaterialCommunityIcons name="robot-outline" size={22} color="#ffffff" />
            </View>
            <View style={styles.brandText}>
              <Text style={styles.brandTitle}>BookHub AI</Text>
              <Text style={styles.brandSubtitle}>最近对话</Text>
            </View>
            <IconButton icon="close" size={22} onPress={onClose} />
          </View>

          {onNewChat ? (
            <Button
              mode="contained"
              icon="plus"
              onPress={onNewChat}
              style={styles.newChatButton}
            >
              开启新对话
            </Button>
          ) : null}

          <Text style={styles.sectionLabel}>最近对话</Text>

          {loading ? (
            <ActivityIndicator style={styles.loader} color={COLORS.primary} />
          ) : conversations.length === 0 ? (
            <Text variant="bodySmall" style={styles.empty}>
              还没有历史对话，去问点什么吧。
            </Text>
          ) : (
            <ScrollView
              style={styles.list}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            >
              {conversations.map((conversation) => {
                const active = conversation.id === currentConversationId;
                return (
                  <Pressable
                    key={conversation.id}
                    onPress={() => onSelect(conversation)}
                    style={({ pressed }) => [
                      styles.item,
                      active && styles.itemActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.itemHeader}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {conversation.title}
                      </Text>
                      <Text style={styles.itemTime}>{formatTime(conversation.updatedAt)}</Text>
                    </View>
                    <Text style={styles.itemPreview} numberOfLines={2}>
                      {conversation.preview}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.surface,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 4, height: 0 },
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  brandText: {
    flex: 1,
    marginLeft: 10,
  },
  brandTitle: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 16,
  },
  brandSubtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  newChatButton: {
    marginBottom: 16,
    borderRadius: 12,
  },
  sectionLabel: {
    marginBottom: 8,
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  loader: {
    marginTop: 24,
  },
  empty: {
    marginTop: 24,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 12,
  },
  item: {
    padding: 11,
    marginBottom: 8,
    borderRadius: 13,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  pressed: {
    opacity: 0.8,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemTitle: {
    flex: 1,
    color: COLORS.text,
    fontWeight: '600',
  },
  itemTime: {
    marginLeft: 8,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  itemPreview: {
    marginTop: 4,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
});
