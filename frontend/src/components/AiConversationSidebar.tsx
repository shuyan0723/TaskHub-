import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { AiConversationSummary } from '@/types/ai';

interface AiConversationSidebarProps {
  conversations: AiConversationSummary[];
  loading: boolean;
  currentConversationId: number | null;
  onSelect: (conversation: AiConversationSummary) => void;
  onNewChat: () => void;
  onCollapse: () => void;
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

/**
 * Desktop-only conversation sidebar. It sits to the right of the main
 * BookHub navigation and left of the chat, so switching conversations does
 * not cover the current conversation with a modal drawer.
 */
export function AiConversationSidebar({
  conversations,
  loading,
  currentConversationId,
  onSelect,
  onNewChat,
  onCollapse,
}: AiConversationSidebarProps) {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.panel,
        { marginTop: Math.max(insets.top + 22, 26) },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandIcon}>
          <MaterialCommunityIcons name="robot-outline" size={20} color="#ffffff" />
        </View>
        <View style={styles.brandText}>
          <Text style={styles.brandTitle}>BookHub AI</Text>
          <Text style={styles.brandSubtitle}>最近对话</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="隐藏最近对话"
          onPress={onCollapse}
          style={({ pressed }) => [styles.collapseButton, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons
            name="chevron-double-left"
            size={19}
            color={COLORS.textMuted}
          />
        </Pressable>
      </View>

      <Button
        mode="contained"
        icon="plus"
        onPress={onNewChat}
        style={styles.newChatButton}
      >
        开启新对话
      </Button>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>最近对话</Text>
        <Text style={styles.sectionCount}>{conversations.length}</Text>
      </View>

      {loading && conversations.length === 0 ? (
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
                accessibilityRole="button"
                accessibilityLabel={`打开对话：${conversation.title}`}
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
    </View>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    width: 280,
    flexShrink: 0,
    alignSelf: 'stretch',
    marginLeft: 18,
    marginBottom: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 10px 30px rgba(43, 29, 22, 0.06)',
      },
      default: {
        shadowColor: '#2b1d16',
        shadowOpacity: 0.1,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 5 },
        elevation: 3,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  brandText: {
    flex: 1,
    marginLeft: 9,
    minWidth: 0,
  },
  brandTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  brandSubtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  collapseButton: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f7efe5',
  },
  newChatButton: {
    marginBottom: 15,
    borderRadius: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCount: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  loader: {
    marginTop: 22,
  },
  empty: {
    marginTop: 14,
    color: COLORS.textMuted,
    lineHeight: 19,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 4,
  },
  item: {
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  itemActive: {
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  itemTime: {
    color: COLORS.textMuted,
    fontSize: 10.5,
  },
  itemPreview: {
    marginTop: 5,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.75,
  },
});
