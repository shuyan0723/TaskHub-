import { fetch as expoFetch } from 'expo/fetch';

import { getToken, clearToken, notifyUnauthorized } from '@/auth/tokenStore';
import { API_BASE_URL, ApiError, get, request } from './http';
import type {
  AiChatResponse,
  AiBookReference,
  AiConversationDetail,
  AiConversationListResponse,
  AiRagSource,
  AiSuggestionsResponse,
} from '@/types/ai';

export const aiApi = {
  suggestions: () => get<AiSuggestionsResponse>('/api/ai/suggestions'),
  chat: (message: string, conversationId: number | null) =>
    request<AiChatResponse>({
      method: 'POST',
      url: '/api/ai/chat',
      data: { message, conversationId },
      timeout: 90000,
    }),
  conversations: () => get<AiConversationListResponse>('/api/ai/conversations'),
  conversation: (id: number) => get<AiConversationDetail>(`/api/ai/conversations/${id}`),
  streamChat,
};

export async function streamChat(
  message: string,
  conversationId: number | null,
  onDelta: (delta: string) => void,
  onConversationId?: (id: number) => void,
  signal?: AbortSignal,
  onSources?: (sources: AiRagSource[]) => void,
  onBooks?: (books: AiBookReference[]) => void,
): Promise<AiChatResponse> {
  const token = await getToken();
  const response = await expoFetch(`${API_BASE_URL}/api/ai/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message, conversationId }),
    signal,
  });

  if (!response.ok) {
    if (response.status === 401) {
      await clearToken();
      notifyUnauthorized();
    }
    let errorMessage = 'AI 请求失败';
    try {
      const text = await response.text();
      const body = JSON.parse(text) as { message?: string };
      errorMessage = body.message || errorMessage;
    } catch {
      // 非 JSON 错误响应，保留默认提示。
    }
    throw new ApiError(errorMessage, undefined, response.status);
  }

  const body = response.body;
  if (!body) {
    throw new ApiError('AI 没有返回内容', undefined, response.status);
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result: AiChatResponse | null = null;

  function handleEvent(rawEvent: string) {
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of rawEvent.split(/\r?\n/)) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) {
      return;
    }
    const payload = dataLines.join('\n');
    if (eventName === 'start') {
      const data = JSON.parse(payload) as { conversationId?: number };
      if (typeof data.conversationId === 'number') {
        onConversationId?.(data.conversationId);
      }
    } else if (eventName === 'delta') {
      const data = JSON.parse(payload) as { content?: string };
      if (data.content) {
        onDelta(data.content);
      }
    } else if (eventName === 'sources') {
      const sources = JSON.parse(payload) as AiRagSource[];
      if (Array.isArray(sources)) {
        onSources?.(sources);
      }
    } else if (eventName === 'books') {
      const books = JSON.parse(payload) as AiBookReference[];
      if (Array.isArray(books)) {
        onBooks?.(books);
      }
    } else if (eventName === 'done') {
      result = JSON.parse(payload) as AiChatResponse;
    }
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? '';
    for (const event of events) {
      handleEvent(event);
    }
  }
  buffer += decoder.decode();
  if (buffer.trim().length > 0) {
    handleEvent(buffer);
  }

  if (!result) {
    throw new ApiError('AI 没有返回完整结果', undefined, response.status);
  }
  return result;
}
