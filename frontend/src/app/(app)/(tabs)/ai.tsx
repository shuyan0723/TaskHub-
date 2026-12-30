import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aiApi } from '@/api/ai';
import { AiConversationHistory } from '@/components/AiConversationHistory';
import { AiConversationSidebar } from '@/components/AiConversationSidebar';
import { AiMessageContent } from '@/components/AiMessageContent';
import { useResponsive } from '@/responsive';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type {
  AiBookReference,
  AiChatMessage,
  AiConversationSummary,
  AiRagSource,
} from '@/types/ai';
import { getErrorMessage } from '@/utils/error';

interface ChatMessage extends AiChatMessage {
  id: string;
  fallback?: boolean;
  sources?: AiRagSource[];
  books?: AiBookReference[];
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

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (
    error.name === 'AbortError' ||
    /abort/i.test(error.message)
  );
}

export default function AiScreen() {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { isDesktop: isWideDesktop } = useResponsive();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const idRef = useRef(0);
  const requestIdRef = useRef(0);
  const streamControllerRef = useRef<AbortController | null>(null);
  const conversationIdRef = useRef<number | null>(null);
  const stopRequestIdRef = useRef<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(FALLBACK_SUGGESTIONS);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(true);
  const [openingConversation, setOpeningConversation] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});

  const nextId = useCallback(() => {
    idRef.current += 1;
    return `m-${Date.now()}-${idRef.current}`;
  }, []);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    return () => {
      streamControllerRef.current?.abort();
    };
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

  const loadConversations = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await aiApi.conversations();
      setConversations(data.conversations);
    } catch {
      // 历史对话加载失败不影响当前聊天。
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSuggestions();
      void loadConversations();
    }, [loadConversations, loadSuggestions]),
  );

  function cancelCurrentStream() {
    requestIdRef.current += 1;
    streamControllerRef.current?.abort();
    streamControllerRef.current = null;
    stopRequestIdRef.current = null;
    setSending(false);
    setStreamingId(null);
  }

  function stopStreaming() {
    if (!sending) {
      return;
    }
    stopRequestIdRef.current = requestIdRef.current;
    streamControllerRef.current?.abort();
    setSending(false);
    setStreamingId(null);
  }

  async function sendMessage(text: string, fromInput = false) {
    const message = text.trim();
    if (!message) {
      return;
    }

    const previousAssistantId = streamingId;
    const baseMessages = messages
      .filter((item) => !(sending && item.id === previousAssistantId && !item.content))
      .map((item) =>
        sending && item.id === previousAssistantId && item.content
          ? { ...item, content: `${item.content}\n\n（已中断）` }
          : item,
      );

    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    streamControllerRef.current?.abort();
    const controller = new AbortController();
    streamControllerRef.current = controller;
    stopRequestIdRef.current = null;

    const userMessage: ChatMessage = { id: nextId(), role: 'user', content: message };
    const assistantId = nextId();
    setMessages([
      ...baseMessages,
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
      const response = await aiApi.streamChat(
        message,
        conversationIdRef.current,
        (delta) => {
          if (requestIdRef.current !== requestId) {
            return;
          }
          setMessages((current) =>
            current.map((item) =>
              item.id === assistantId
                ? { ...item, content: item.content + delta }
                : item,
            ),
          );
        },
        (id) => {
          if (requestIdRef.current !== requestId) {
            return;
          }
          conversationIdRef.current = id;
          setConversationId(id);
        },
        controller.signal,
        (sources) => {
          if (requestIdRef.current !== requestId) {
            return;
          }
          setMessages((current) =>
            current.map((item) =>
              item.id === assistantId ? { ...item, sources } : item,
            ),
          );
        },
        (books) => {
          if (requestIdRef.current !== requestId) {
            return;
          }
          setMessages((current) =>
            current.map((item) =>
              item.id === assistantId ? { ...item, books } : item,
            ),
          );
        },
      );
      if (requestIdRef.current !== requestId) {
        return;
      }
      setMessages((current) =>
        current.map((item) =>
          item.id === assistantId
            ? {
                ...item,
                content: response.reply,
                fallback: response.fallback,
                books: response.books?.length ? response.books : item.books,
              }
            : item,
        ),
      );
      if (response.conversationId != null) {
        conversationIdRef.current = response.conversationId;
        setConversationId(response.conversationId);
      }
      void loadConversations();
    } catch (err) {
      if (requestIdRef.current !== requestId) {
        return;
      }
      const wasStopped = stopRequestIdRef.current === requestId || isAbortError(err);
      stopRequestIdRef.current = null;
      if (wasStopped) {
        setMessages((current) =>
          current.flatMap((item) =>
            item.id === assistantId
              ? (item.content
                ? [{ ...item, content: `${item.content}\n\n（已停止）` }]
                : [])
              : [item],
          ),
        );
        return;
      }
      setMessages(baseMessages);
      setInput(message);
      setError(getErrorMessage(err, '请再试一次'));
      void loadConversations();
    } finally {
      if (requestIdRef.current === requestId) {
        streamControllerRef.current = null;
        setSending(false);
        setStreamingId(null);
      }
    }
  }

  function resetConversation() {
    cancelCurrentStream();
    setMessages([]);
    setInput('');
    setConversationId(null);
    conversationIdRef.current = null;
    setStreamingId(null);
    setError(null);
  }

  function openHistory() {
    if (isWideDesktop) {
      setDesktopHistoryOpen(true);
      return;
    }
    setHistoryVisible(true);
    void loadConversations();
  }

  async function handleSelectConversation(conversation: AiConversationSummary) {
    if (openingConversation) {
      return;
    }
    cancelCurrentStream();
    setHistoryVisible(false);
    setOpeningConversation(true);
    setError(null);
    try {
      const detail = await aiApi.conversation(conversation.id);
      conversationIdRef.current = detail.id;
      setConversationId(detail.id);
      setMessages(
        detail.messages.map((message, index) => ({
          id: `history-${detail.id}-${index}`,
          role: message.role,
          content: message.content,
        })),
      );
      setStreamingId(null);
      setInput('');
    } catch (err) {
      setError(getErrorMessage(err, '加载历史对话失败'));
    } finally {
      setOpeningConversation(false);
    }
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
        <View
          style={[
            styles.bubble,
            isUser ? styles.userBubble : styles.assistantBubble,
            isDesktop && styles.bubbleDesktop,
          ]}
        >
          {isUser ? (
            <Text style={[styles.messageText, styles.userMessageText]}>{message.content}</Text>
          ) : (
            <>
              <AiMessageContent
                content={`${message.content}${isStreaming ? '▍' : ''}`}
                textStyle={styles.messageText}
              />
              {message.books && message.books.length > 0 ? (
                <View style={styles.bookRefs}>
                  <Text style={styles.bookRefsLabel}>找到这本书，点击开始阅读</Text>
                  {message.books.map((book) => (
                    <Pressable
                      key={`${message.id}-book-${book.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`阅读《${book.title}》`}
                      onPress={() => router.push(`/reader/${book.id}`)}
                      style={({ pressed }) => [
                        styles.bookRefCard,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.bookRefIcon}>
                        <MaterialCommunityIcons
                          name="book-open-page-variant-outline"
                          size={20}
                          color={COLORS.primary}
                        />
                      </View>
                      <View style={styles.bookRefText}>
                        <Text style={styles.bookRefTitle} numberOfLines={1}>
                          {book.title}
                        </Text>
                        <Text style={styles.bookRefAuthor} numberOfLines={1}>
                          {book.author}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={COLORS.textMuted}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {message.sources && message.sources.length > 0 ? (
                <View style={styles.sourcesBox}>
                  <Pressable
                    onPress={() =>
                      setExpandedSources((current) => ({
                        ...current,
                        [message.id]: !current[message.id],
                      }))
                    }
                    accessibilityRole="button"
                    accessibilityLabel="展开或收起参考章节"
                    style={styles.sourcesHeader}
                  >
                    <Text style={styles.sourcesTitle}>
                      参考章节（{message.sources.length}）
                    </Text>
                    <MaterialCommunityIcons
                      name={expandedSources[message.id] ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </Pressable>
                  {expandedSources[message.id]
                    ? message.sources.map((source) => (
                        <Text key={`${message.id}-${source.sourceIndex}`} style={styles.sourceItem}>
                          《{source.bookTitle}》
                          {source.chapterIndex != null ? ` 第 ${source.chapterIndex + 1} 章` : ''}
                          {source.chapterTitle ? ` ${source.chapterTitle}` : ''}
                        </Text>
                      ))
                    : null}
                </View>
              ) : null}
            </>
          )}
        </View>
      </View>
    );
  }

  const stopMode = sending && !input.trim();

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.workspace}>
        {isWideDesktop ? (
          desktopHistoryOpen ? (
            <AiConversationSidebar
              conversations={conversations}
              loading={historyLoading}
              currentConversationId={conversationId}
              onSelect={(conversation) => {
                void handleSelectConversation(conversation);
              }}
              onNewChat={resetConversation}
              onCollapse={() => setDesktopHistoryOpen(false)}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="展开最近对话"
              onPress={() => setDesktopHistoryOpen(true)}
              style={({ pressed }) => [
                styles.historyRail,
                { marginTop: Math.max(insets.top + 22, 26) },
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons name="history" size={20} color={COLORS.primary} />
              <MaterialCommunityIcons name="chevron-double-right" size={16} color={COLORS.textMuted} />
            </Pressable>
          )
        ) : null}

        <View style={styles.chatColumn}>
          <View
            style={[
              styles.header,
              isDesktop && styles.headerDesktop,
              { paddingTop: insets.top + 22 },
            ]}
          >
        <View style={styles.headerLeft}>
          <Pressable
            onPress={openHistory}
            accessibilityRole="button"
            accessibilityLabel="打开最近对话"
            style={({ pressed }) => [styles.botIcon, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="robot-outline" size={26} color={COLORS.primary} />
          </Pressable>
          <View style={styles.headerText}>
            <Text variant="headlineSmall" style={styles.title}>
              AI 助手
            </Text>
            <Text variant="bodySmall" style={styles.subtitle}>
              找书、聊书、规划阅读，都可以问我
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          {messages.length > 0 ? (
            <Button
              compact
              mode="text"
              icon="plus"
              onPress={resetConversation}
            >
              新对话
            </Button>
          ) : null}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={[
          styles.messagesContent,
          isDesktop && styles.messagesContentDesktop,
          messages.length === 0 && styles.messagesContentEmpty,
        ]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
      >
        {openingConversation ? (
          <View style={styles.historyLoading}>
            <ActivityIndicator color={COLORS.primary} />
            <Text variant="bodySmall" style={styles.historyLoadingText}>
              正在打开历史对话…
            </Text>
          </View>
        ) : messages.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.welcomeCard}>
              <Text variant="titleMedium" style={styles.welcomeTitle}>
                今天想读点什么？
              </Text>
              <Text variant="bodySmall" style={styles.welcomeText}>
                我可以根据你的书架推荐书、介绍一本书，或者帮你安排一周的阅读计划。
              </Text>
              <Text variant="bodySmall" style={styles.welcomeHint}>
                之前聊过的内容，可以点左上角图标查看。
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
          messages.map(renderMessage)
        )}
      </ScrollView>

      {messages.length > 0 ? (
        <View style={[styles.chipsWrap, isDesktop && styles.centerDesktop]}>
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
        <View style={[styles.errorBanner, isDesktop && styles.centerDesktop]}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={[styles.composer, isDesktop && styles.composerDesktop]}>
        <TextInput
          mode="outlined"
          dense
          placeholder="问点关于书的事…"
          value={input}
          onChangeText={setInput}
          maxLength={1000}
          returnKeyType="send"
          onSubmitEditing={() => {
            if (!openingConversation && input.trim()) {
              void sendMessage(input, true);
            }
          }}
          disabled={openingConversation}
          style={styles.input}
          contentStyle={styles.inputContent}
          outlineColor={COLORS.border}
          activeOutlineColor={COLORS.primary}
        />
        <Button
          mode="contained"
          icon={stopMode ? 'stop-circle-outline' : 'send'}
          onPress={() => {
            if (stopMode) {
              stopStreaming();
            } else {
              void sendMessage(input, true);
            }
          }}
          disabled={openingConversation || (!sending && !input.trim())}
          style={styles.sendButton}
          contentStyle={styles.sendButtonContent}
        >
          {stopMode ? '停止' : '发送'}
        </Button>
          </View>

        </View>
      </View>

      <AiConversationHistory
        visible={historyVisible}
        conversations={conversations}
        loading={historyLoading}
        currentConversationId={conversationId}
        onClose={() => setHistoryVisible(false)}
        onSelect={(conversation) => {
          void handleSelectConversation(conversation);
        }}
        onNewChat={() => {
          setHistoryVisible(false);
          resetConversation();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  workspace: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  chatColumn: {
    flex: 1,
    minWidth: 0,
  },
  historyRail: {
    width: 44,
    alignSelf: 'flex-start',
    marginLeft: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centerDesktop: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
  },
  headerDesktop: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 0,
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
  messagesContentEmpty: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 24,
  },
  messagesContentDesktop: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 0,
    paddingBottom: 24,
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
  welcomeHint: {
    marginTop: 8,
    color: COLORS.textMuted,
    lineHeight: 18,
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
  historyLoading: {
    alignItems: 'center',
    paddingTop: 48,
  },
  historyLoadingText: {
    marginTop: 10,
    color: COLORS.textMuted,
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
  bubbleDesktop: {
    maxWidth: 740,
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
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingText: {
    marginLeft: 8,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sourcesBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  sourcesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourcesTitle: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  bookRefs: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bookRefsLabel: {
    marginBottom: 6,
    color: COLORS.textMuted,
    fontSize: 11.5,
  },
  bookRefCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  bookRefIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
  },
  bookRefText: {
    flex: 1,
    marginHorizontal: 10,
  },
  bookRefTitle: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  bookRefAuthor: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11.5,
  },
  sourceItem: {
    marginTop: 5,
    fontSize: 12,
    color: COLORS.textMuted,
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
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  composerDesktop: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 0,
    paddingTop: 12,
    paddingBottom: 18,
    borderTopWidth: 0,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.surface,
  },
  inputContent: {
    fontSize: 14,
  },
  sendButton: {
    marginLeft: 8,
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
  },
  sendButtonContent: {
    paddingHorizontal: 8,
  },
});
