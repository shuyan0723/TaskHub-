import type { Book } from '@/types/book';

export type CoverPatternKey =
  | 'constellation'
  | 'orbits'
  | 'blade'
  | 'ink'
  | 'arches'
  | 'bubbles'
  | 'petals'
  | 'compass'
  | 'frame';

export interface CoverTheme {
  key: string;
  label: string;
  colors: readonly [string, string, string];
  background: string;
  accent: string;
  text: string;
  muted: string;
  pattern: CoverPatternKey;
}

const THEMES: Record<string, CoverTheme> = {
  knowledge: {
    key: 'knowledge',
    label: '知识 · 哲理',
    colors: ['rgba(6, 12, 26, 0.94)', 'rgba(20, 33, 58, 0.84)', 'rgba(5, 9, 18, 0.97)'],
    background: '#0b1220',
    accent: '#d9b56b',
    text: '#f8f1df',
    muted: '#c8b896',
    pattern: 'constellation',
  },
  scifi: {
    key: 'scifi',
    label: '科幻 · 星际',
    colors: ['rgba(2, 6, 23, 0.96)', 'rgba(18, 26, 72, 0.82)', 'rgba(51, 12, 86, 0.94)'],
    background: '#050816',
    accent: '#64e6ff',
    text: '#ecfeff',
    muted: '#a5b4fc',
    pattern: 'orbits',
  },
  mystery: {
    key: 'mystery',
    label: '悬疑 · 暗夜',
    colors: ['rgba(3, 3, 6, 0.98)', 'rgba(35, 8, 16, 0.88)', 'rgba(3, 3, 7, 0.98)'],
    background: '#08070b',
    accent: '#fb7185',
    text: '#fff1f2',
    muted: '#d6a3ac',
    pattern: 'blade',
  },
  poetry: {
    key: 'poetry',
    label: '诗歌 · 抒情',
    colors: ['rgba(242, 232, 210, 0.94)', 'rgba(224, 209, 180, 0.90)', 'rgba(194, 174, 141, 0.95)'],
    background: '#efe4cf',
    accent: '#9f3a2f',
    text: '#211a14',
    muted: '#5e4a37',
    pattern: 'ink',
  },
  history: {
    key: 'history',
    label: '历史 · 古典',
    colors: ['rgba(24, 19, 15, 0.96)', 'rgba(67, 48, 31, 0.88)', 'rgba(17, 14, 11, 0.97)'],
    background: '#1d1712',
    accent: '#c8a56b',
    text: '#f5e9d3',
    muted: '#c0aa88',
    pattern: 'arches',
  },
  children: {
    key: 'children',
    label: '儿童 · 奇幻',
    colors: ['rgba(7, 74, 88, 0.96)', 'rgba(14, 135, 145, 0.88)', 'rgba(234, 179, 8, 0.90)'],
    background: '#0e7490',
    accent: '#fde68a',
    text: '#f8fafc',
    muted: '#ccfbf1',
    pattern: 'bubbles',
  },
  romance: {
    key: 'romance',
    label: '爱情 · 浪漫',
    colors: ['rgba(60, 18, 34, 0.96)', 'rgba(128, 54, 74, 0.88)', 'rgba(236, 186, 188, 0.90)'],
    background: '#5b2136',
    accent: '#fecdd3',
    text: '#fff7ed',
    muted: '#fbcfe8',
    pattern: 'petals',
  },
  adventure: {
    key: 'adventure',
    label: '冒险 · 远征',
    colors: ['rgba(5, 28, 23, 0.96)', 'rgba(14, 74, 57, 0.88)', 'rgba(12, 36, 31, 0.97)'],
    background: '#082f25',
    accent: '#f5c451',
    text: '#f8fafc',
    muted: '#a7f3d0',
    pattern: 'compass',
  },
  classic: {
    key: 'classic',
    label: '经典 · 人文',
    colors: ['rgba(26, 18, 23, 0.96)', 'rgba(72, 47, 50, 0.88)', 'rgba(20, 14, 18, 0.97)'],
    background: '#22181d',
    accent: '#d6b36a',
    text: '#f8f1df',
    muted: '#cdbca5',
    pattern: 'frame',
  },
};

/**
 * 根据标签挑选封面主题。纯前端生成，不依赖外部图片服务。
 */
export function getCoverTheme(
  book: Pick<Book, 'tags' | 'language' | 'title'>,
): CoverTheme {
  const tags = book.tags.join(' ').toLowerCase();
  const title = book.title.toLowerCase();
  const haystack = `${tags} ${title}`;

  if (/science[- ]?fiction|fantasy|科幻|奇幻/.test(haystack)) {
    return THEMES.scifi;
  }
  if (/crime|thriller|mystery|detective|suspense|悬疑|侦探|推理/.test(haystack)) {
    return THEMES.mystery;
  }
  if (
    /philosoph|ethic|religion|spirit|taoism|conduct of life|essay|politic|science|knowledge|哲学|伦理|宗教|思想|知识|随笔|政治|科学/.test(
      haystack,
    )
  ) {
    return THEMES.knowledge;
  }
  if (/poetry|poems|poet|诗经|诗歌|诗词|词/.test(haystack)) {
    return THEMES.poetry;
  }
  if (/history|历史/.test(haystack)) {
    return THEMES.history;
  }
  if (/children|juvenile|儿童|童话/.test(haystack)) {
    return THEMES.children;
  }
  if (/romance|love|爱情|言情/.test(haystack)) {
    return THEMES.romance;
  }
  if (/adventure|冒险|探险/.test(haystack)) {
    return THEMES.adventure;
  }
  return THEMES.classic;
}
