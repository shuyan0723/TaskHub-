export type AiRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiRole;
  content: string;
}

export interface AiChatResponse {
  reply: string;
  fallback: boolean;
}

export interface AiSuggestionsResponse {
  suggestions: string[];
}
