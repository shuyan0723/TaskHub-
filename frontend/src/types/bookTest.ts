import type { Book } from './book';

export interface BookTestOption {
  key: string;
  label: string;
  sublabel?: string;
}

export interface BookTestCard {
  key: string;
  badge: string;
  title: string;
  hint?: string;
  options: BookTestOption[];
}

export interface BookTestTrait {
  key: string;
  label: string;
}

export interface BookTestPerson {
  key: string;
  name: string;
  tagline: string;
  traits: BookTestTrait[];
}

export interface BookTestAnswers {
  bookPageKey: string;
  personalityKey: string;
  readingPreferenceKey: string;
  personaKey: string;
  traitKey: string;
}

export interface RecommendedBook {
  book: Book;
  reason: string;
}

export interface BookTestResult {
  keywords: string[];
  books: RecommendedBook[];
}
