export type AiRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiRole;
  content: string;
}

export interface AiChatResponse {
  reply: string;
  fallback: boolean;
  conversationId: number | null;
}

export interface AiSuggestionsResponse {
  suggestions: string[];
}

export interface AiConversationSummary {
  id: number;
  title: string;
  preview: string;
  updatedAt: string;
  messageCount: number;
}

export interface AiConversationListResponse {
  conversations: AiConversationSummary[];
}

export interface AiConversationDetail {
  id: number;
  title: string;
  messages: AiChatMessage[];
  updatedAt: string;
}
