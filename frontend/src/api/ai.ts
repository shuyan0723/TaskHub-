import { get, request } from './http';
import type { AiChatMessage, AiChatResponse, AiSuggestionsResponse } from '@/types/ai';

export const aiApi = {
  suggestions: () => get<AiSuggestionsResponse>('/api/ai/suggestions'),
  chat: (message: string, history: AiChatMessage[]) =>
    request<AiChatResponse>({
      method: 'POST',
      url: '/api/ai/chat',
      data: { message, history },
      timeout: 90000,
    }),
};
