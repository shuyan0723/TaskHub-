import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aiApi } from '@/api/ai';
import { COLORS } from '@/theme';
import type { AiChatMessage } from '@/types/ai';
import { getErrorMessage } from '@/utils/error';

interface ChatMessage extends AiChatMessage {
  id: string;
  fallback?: boolean;
}

const FALLBACK_SUGGESTIONS = [
  '帮我推荐一本适合睡前读的短篇',
  '想读中国古典小说，应该从哪本开始？',
  '帮我规划一周的阅读计划',
];

const SUGGESTION_ICONS = [
  'book-open-page-variant-outline',
  'help-circle-outline',
  'calendar-month-outline',
] as const;

export default function AiScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const idRef = useRef(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(FALLBACK_SUGGESTIONS);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nextId = useCallback(() => {
    idRef.current += 1;
    return `m-${Date.now()}-${idRef.current}`;
  }, []);

  const loadSuggestions = useCallback(async () => {
    setLoadingSuggestions(true);
    try {
      const data = await aiApi.suggestions();
      if (data.suggestions.length > 0) {
        setSuggestions(data.suggestions.slice(0, 3));
      }
    } catch {
      // 推荐提问失败时使用本地兜底，不影响聊天。
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSuggestions();
    }, [loadSuggestions]),
  );

  async function sendMessage(text: string, fromInput = false) {
    const message = text.trim();
    if (!message || sending) {
      return;
    }
    const previousMessages = messages;
    const history = previousMessages.slice(-20).map((item) => ({
      role: item.role,
      content: item.content,
    }));
    const userMessage: ChatMessage = { id: nextId(), role: 'user', content: message };
    const assistantId = nextId();
    setMessages([
      ...previousMessages,
      userMessage,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    if (fromInput) {
      setInput('');
    }
    setError(null);
    setSending(true);
    setStreamingId(assistantId);
    try {
      const response = await aiApi.streamChat(message, history, (delta) => {
        setMessages((current) =>
          current.map((item) =>
            item.id === assistantId
              ? { ...item, content: item.content + delta }
              : item,
          ),
        );
      });
      setMessages((current) =>
        current.map((item) =>
          item.id === assistantId
            ? { ...item, content: response.reply, fallback: response.fallback }
            : item,
        ),
      );
    } catch (err) {
      setMessages(previousMessages);
      setInput(message);
      setError(getErrorMessage(err, 'AI 暂时没有回应，请稍后再试'));
    } finally {
      setSending(false);
      setStreamingId(null);
    }
  }

  function resetConversation() {
    if (sending) {
      return;
    }
    setMessages([]);
    setInput('');
    setStreamingId(null);
    setError(null);
  }

  function renderMessage(message: ChatMessage) {
    const isUser = message.role === 'user';
    const isStreaming = sending && message.id === streamingId;
    if (!isUser && isStreaming && message.content.length === 0) {
      return (
        <View key={message.id} style={styles.messageRow}>
          <View style={styles.assistantBadge}>
            <MaterialCommunityIcons name="robot-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={[styles.bubble, styles.assistantBubble, styles.typingBubble]}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.typingText}>正在想…</Text>
          </View>
        </View>
      );
    }
    return (
      <View key={message.id} style={[styles.messageRow, isUser && styles.messageRowUser]}>
        {!isUser ? (
          <View style={styles.assistantBadge}>
            <MaterialCommunityIcons name="robot-outline" size={16} color={COLORS.primary} />
          </View>
        ) : null}
        <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
          <Text style={[styles.messageText, isUser && styles.userMessageText]}>
            {message.content}
            {isStreaming ? '▍' : ''}
          </Text>
          {!isUser && message.fallback ? (
            <Text style={styles.fallbackNote}>AI 暂时不可用，以上为本地兜底回答</Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 22 }]}>
        <View style={styles.headerLeft}>
          <View style={styles.botIcon}>
            <MaterialCommunityIcons name="robot-outline" size={26} color={COLORS.primary} />
          </View>
          <View style={styles.headerText}>
            <Text variant="headlineSmall" style={styles.title}>
              AI 助手
            </Text>
            <Text variant="bodySmall" style={styles.subtitle}>
              找书、聊书、规划阅读，都可以问我
            </Text>
          </View>
        </View>
        {messages.length > 0 ? (
          <Button
            compact
            mode="text"
            icon="refresh"
            disabled={sending}
            onPress={resetConversation}
          >
            新对话
          </Button>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
      >
        {messages.length === 0 ? (
          <View>
            <View style={styles.welcomeCard}>
              <Text variant="titleMedium" style={styles.welcomeTitle}>
                今天想读点什么？
              </Text>
              <Text variant="bodySmall" style={styles.welcomeText}>
                我可以根据你的书架推荐书、介绍一本书，或者帮你安排一周的阅读计划。
              </Text>
            </View>
            <Text variant="labelLarge" style={styles.suggestionsLabel}>
              推荐提问
            </Text>
            {loadingSuggestions ? (
              <ActivityIndicator color={COLORS.primary} style={styles.suggestionsLoading} />
            ) : (
              suggestions.map((prompt, index) => (
                <Pressable
                  key={prompt}
                  onPress={() => {
                    void sendMessage(prompt);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`提问：${prompt}`}
                  style={({ pressed }) => [styles.suggestionCard, pressed && styles.pressed]}
                >
                  <View style={styles.suggestionIcon}>
                    <MaterialCommunityIcons
                      name={SUGGESTION_ICONS[index % SUGGESTION_ICONS.length]}
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <Text style={styles.suggestionText}>{prompt}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.textMuted} />
                </Pressable>
              ))
            )}
          </View>
        ) : (
          <>
            {messages.map(renderMessage)}
          </>
        )}
      </ScrollView>

      {messages.length > 0 ? (
        <View style={styles.chipsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {suggestions.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => {
                  void sendMessage(prompt);
                }}
                disabled={sending}
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <Text style={styles.chipText} numberOfLines={1}>
                  {prompt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.composer}>
        <TextInput
          mode="outlined"
          placeholder="问点关于书的事…"
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={1000}
          disabled={sending}
          style={styles.input}
          outlineColor={COLORS.border}
          activeOutlineColor={COLORS.primary}
        />
        <Button
          mode="contained"
          icon="send"
          onPress={() => {
            void sendMessage(input, true);
          }}
          disabled={sending || !input.trim()}
          loading={sending}
          style={styles.sendButton}
          contentStyle={styles.sendButtonContent}
        >
          发送
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  botIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  welcomeCard: {
    marginTop: 10,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  welcomeTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  welcomeText: {
    marginTop: 8,
    color: '#475569',
    lineHeight: 21,
  },
  suggestionsLabel: {
    marginTop: 20,
    marginBottom: 8,
    color: COLORS.textMuted,
    fontWeight: '700',
  },
  suggestionsLoading: {
    marginTop: 16,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 9,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
  },
  suggestionText: {
    flex: 1,
    marginHorizontal: 10,
    color: COLORS.text,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.8,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingRight: 44,
  },
  messageRowUser: {
    justifyContent: 'flex-end',
    paddingLeft: 48,
    paddingRight: 0,
  },
  assistantBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
    marginRight: 7,
  },
  bubble: {
    maxWidth: '100%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
  },
  assistantBubble: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
  },
  messageText: {
    color: COLORS.text,
    lineHeight: 21,
  },
  userMessageText: {
    color: '#ffffff',
  },
  fallbackNote: {
    marginTop: 8,
    color: '#b45309',
    fontSize: 11,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingText: {
    marginLeft: 8,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  chipsWrap: {
    paddingBottom: 6,
  },
  chips: {
    paddingHorizontal: 18,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  chipText: {
    color: COLORS.primary,
    fontSize: 12,
    maxWidth: 230,
  },
  errorBanner: {
    marginHorizontal: 18,
    marginBottom: 6,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    maxHeight: 116,
  },
  sendButton: {
    marginLeft: 8,
    marginBottom: 3,
    borderRadius: 12,
  },
  sendButtonContent: {
    paddingHorizontal: 8,
  },
});
