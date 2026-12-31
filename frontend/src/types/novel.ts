export type NovelStatus = 'DRAFT' | 'ONGOING' | 'COMPLETED';
export type ChapterStatus = 'DRAFT' | 'PUBLISHED';

export interface NovelSummary {
  id: number;
  authorId: number;
  authorName: string;
  title: string;
  genre: string;
  synopsis: string | null;
  coverColor: string;
  status: NovelStatus;
  heat: number;
  viewCount: number;
  likeCount: number;
  chapterCount: number;
  publishedChapterCount: number;
  wordCount: number;
  likedByMe: boolean;
  ownedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChapterSummary {
  id: number;
  title: string;
  chapterIndex: number;
  status: ChapterStatus;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NovelDetail {
  novel: NovelSummary;
  chapters: ChapterSummary[];
}

export interface ChapterDetail {
  id: number;
  novelId: number;
  title: string;
  content: string;
  chapterIndex: number;
  status: ChapterStatus;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NovelInput {
  title: string;
  genre: string;
  synopsis: string | null;
  status: NovelStatus;
  coverColor: string;
}

export interface ChapterInput {
  title: string;
  content: string;
  status: ChapterStatus;
}

export const NOVEL_STATUS_LABELS: Record<NovelStatus, string> = {
  DRAFT: '草稿',
  ONGOING: '连载中',
  COMPLETED: '已完结',
};

export const CHAPTER_STATUS_LABELS: Record<ChapterStatus, string> = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
};

export const NOVEL_GENRES = [
  '都市',
  '玄幻',
  '科幻',
  '悬疑',
  '历史',
  '言情',
  '奇幻',
  '治愈',
  '其他',
];

export interface NovelCoverTheme {
  key: string;
  label: string;
  colors: [string, string];
}

export const NOVEL_COVER_THEMES: NovelCoverTheme[] = [
  { key: 'blue', label: '暖琥珀', colors: ['#b45309', '#7c2d12'] },
  { key: 'purple', label: '赤陶', colors: ['#c2410c', '#7c2d12'] },
  { key: 'emerald', label: '橄榄绿', colors: ['#4d7c0f', '#365314'] },
  { key: 'amber', label: '暖阳橙', colors: ['#d97706', '#7c2d12'] },
  { key: 'rose', label: '玫瑰红', colors: ['#e11d48', '#881337'] },
  { key: 'cyan', label: '麦浪金', colors: ['#d97706', '#92400e'] },
  { key: 'slate', label: '暖墨褐', colors: ['#5b4336', '#2b1d16'] },
];

export function getNovelCoverColors(key: string | null | undefined): [string, string] {
  return NOVEL_COVER_THEMES.find((theme) => theme.key === key)?.colors ?? NOVEL_COVER_THEMES[0].colors;
}

export function formatNovelNumber(value: number): string {
  if (value >= 10000) {
    const formatted = (value / 10000).toFixed(1).replace(/\.0$/, '');
    return `${formatted} 万`;
  }
  return value.toLocaleString();
}
