export type AiRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiRole;
  content: string;
}

export interface AiChatResponse {
  reply: string;
  fallback: boolean;
  conversationId: number | null;
  books: AiBookReference[];
}

export interface AiBookReference {
  id: number;
  title: string;
  author: string;
  coverUrl: string | null;
}

export interface AiRagSource {
  sourceIndex: number;
  bookId: number;
  bookTitle: string;
  chapterId: number;
  chapterIndex: number | null;
  chapterTitle: string | null;
  chunkIndex: number;
  score: number;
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
