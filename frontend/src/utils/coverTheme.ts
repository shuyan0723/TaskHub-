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
  | 'frame'
  | 'eclipse'
  | 'horizon'
  | 'grid'
  | 'prism'
  | 'fog';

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

type CoverPalette = Pick<
  CoverTheme,
  'colors' | 'background' | 'accent' | 'text' | 'muted'
>;

const PALETTES: Record<string, CoverPalette[]> = {
  knowledge: [
    {
      colors: ['rgba(6, 12, 26, 0.94)', 'rgba(20, 33, 58, 0.84)', 'rgba(5, 9, 18, 0.97)'],
      background: '#0b1220',
      accent: '#d9b56b',
      text: '#f8f1df',
      muted: '#c8b896',
    },
    {
      colors: ['rgba(5, 22, 18, 0.95)', 'rgba(17, 56, 43, 0.86)', 'rgba(4, 13, 11, 0.97)'],
      background: '#061510',
      accent: '#d8b56c',
      text: '#f5f0e4',
      muted: '#b9b39a',
    },
    {
      colors: ['rgba(12, 12, 16, 0.96)', 'rgba(42, 39, 50, 0.87)', 'rgba(7, 7, 10, 0.98)'],
      background: '#0c0c10',
      accent: '#c9c0aa',
      text: '#f6f3eb',
      muted: '#ada694',
    },
  ],
  scifi: [
    {
      colors: ['rgba(2, 6, 23, 0.96)', 'rgba(18, 26, 72, 0.82)', 'rgba(51, 12, 86, 0.94)'],
      background: '#050816',
      accent: '#64e6ff',
      text: '#ecfeff',
      muted: '#a5b4fc',
    },
    {
      colors: ['rgba(8, 3, 22, 0.96)', 'rgba(52, 12, 92, 0.87)', 'rgba(4, 3, 16, 0.98)'],
      background: '#080316',
      accent: '#f0abfc',
      text: '#fdf4ff',
      muted: '#d8b4fe',
    },
    {
      colors: ['rgba(2, 12, 16, 0.97)', 'rgba(6, 53, 62, 0.87)', 'rgba(2, 9, 13, 0.98)'],
      background: '#020c10',
      accent: '#5eead4',
      text: '#f0fdfa',
      muted: '#99f6e4',
    },
  ],
  mystery: [
    {
      colors: ['rgba(3, 3, 6, 0.98)', 'rgba(35, 8, 16, 0.88)', 'rgba(3, 3, 7, 0.98)'],
      background: '#08070b',
      accent: '#fb7185',
      text: '#fff1f2',
      muted: '#d6a3ac',
    },
    {
      colors: ['rgba(5, 4, 3, 0.98)', 'rgba(44, 27, 11, 0.88)', 'rgba(4, 3, 2, 0.98)'],
      background: '#080604',
      accent: '#f59e0b',
      text: '#fffbeb',
      muted: '#d6b98c',
    },
    {
      colors: ['rgba(2, 7, 10, 0.98)', 'rgba(9, 34, 39, 0.88)', 'rgba(2, 6, 8, 0.98)'],
      background: '#03090c',
      accent: '#2dd4bf',
      text: '#ecfeff',
      muted: '#99d6d1',
    },
  ],
  poetry: [
    {
      colors: ['rgba(242, 232, 210, 0.94)', 'rgba(224, 209, 180, 0.90)', 'rgba(194, 174, 141, 0.95)'],
      background: '#efe4cf',
      accent: '#9f3a2f',
      text: '#211a14',
      muted: '#5e4a37',
    },
    {
      colors: ['rgba(238, 241, 232, 0.94)', 'rgba(209, 218, 200, 0.90)', 'rgba(173, 184, 160, 0.95)'],
      background: '#e8ede1',
      accent: '#3f6212',
      text: '#1d2619',
      muted: '#526142',
    },
    {
      colors: ['rgba(232, 237, 242, 0.94)', 'rgba(199, 213, 226, 0.91)', 'rgba(160, 180, 200, 0.95)'],
      background: '#e4ebf1',
      accent: '#1e3a8a',
      text: '#172033',
      muted: '#4b5d77',
    },
  ],
  history: [
    {
      colors: ['rgba(24, 19, 15, 0.96)', 'rgba(67, 48, 31, 0.88)', 'rgba(17, 14, 11, 0.97)'],
      background: '#1d1712',
      accent: '#c8a56b',
      text: '#f5e9d3',
      muted: '#c0aa88',
    },
    {
      colors: ['rgba(14, 18, 23, 0.96)', 'rgba(39, 49, 58, 0.88)', 'rgba(9, 12, 16, 0.97)'],
      background: '#0d1116',
      accent: '#b9a27a',
      text: '#f0ece4',
      muted: '#b3ab98',
    },
    {
      colors: ['rgba(20, 9, 10, 0.96)', 'rgba(62, 24, 24, 0.88)', 'rgba(12, 6, 7, 0.98)'],
      background: '#160b0c',
      accent: '#d6b36a',
      text: '#f6e9dc',
      muted: '#c4aa98',
    },
  ],
  children: [
    {
      colors: ['rgba(7, 74, 88, 0.96)', 'rgba(14, 135, 145, 0.88)', 'rgba(234, 179, 8, 0.90)'],
      background: '#0e7490',
      accent: '#fde68a',
      text: '#f8fafc',
      muted: '#ccfbf1',
    },
    {
      colors: ['rgba(12, 19, 76, 0.95)', 'rgba(47, 61, 151, 0.88)', 'rgba(244, 160, 107, 0.90)'],
      background: '#10194c',
      accent: '#fde68a',
      text: '#fff7ed',
      muted: '#c7d2fe',
    },
    {
      colors: ['rgba(3, 44, 37, 0.96)', 'rgba(7, 105, 80, 0.88)', 'rgba(250, 204, 21, 0.90)'],
      background: '#052e26',
      accent: '#fef08a',
      text: '#f8fafc',
      muted: '#a7f3d0',
    },
  ],
  romance: [
    {
      colors: ['rgba(60, 18, 34, 0.96)', 'rgba(128, 54, 74, 0.88)', 'rgba(236, 186, 188, 0.90)'],
      background: '#5b2136',
      accent: '#fecdd3',
      text: '#fff7ed',
      muted: '#fbcfe8',
    },
    {
      colors: ['rgba(45, 10, 20, 0.96)', 'rgba(105, 25, 46, 0.90)', 'rgba(190, 90, 110, 0.90)'],
      background: '#2b0a14',
      accent: '#fecdd3',
      text: '#fff1f2',
      muted: '#fbcfe8',
    },
    {
      colors: ['rgba(36, 22, 58, 0.96)', 'rgba(91, 58, 126, 0.89)', 'rgba(214, 178, 224, 0.90)'],
      background: '#24163a',
      accent: '#f5d0fe',
      text: '#fdf4ff',
      muted: '#e9d5ff',
    },
  ],
  adventure: [
    {
      colors: ['rgba(5, 28, 23, 0.96)', 'rgba(14, 74, 57, 0.88)', 'rgba(12, 36, 31, 0.97)'],
      background: '#082f25',
      accent: '#f5c451',
      text: '#f8fafc',
      muted: '#a7f3d0',
    },
    {
      colors: ['rgba(4, 16, 32, 0.96)', 'rgba(10, 43, 69, 0.88)', 'rgba(180, 83, 9, 0.85)'],
      background: '#041020',
      accent: '#fdba74',
      text: '#fff7ed',
      muted: '#d6b28f',
    },
    {
      colors: ['rgba(13, 26, 9, 0.96)', 'rgba(48, 77, 22, 0.88)', 'rgba(161, 98, 7, 0.86)'],
      background: '#0d1a09',
      accent: '#fbbf24',
      text: '#f7fee7',
      muted: '#d9c38c',
    },
  ],
  classic: [
    {
      colors: ['rgba(26, 18, 23, 0.96)', 'rgba(72, 47, 50, 0.88)', 'rgba(20, 14, 18, 0.97)'],
      background: '#22181d',
      accent: '#d6b36a',
      text: '#f8f1df',
      muted: '#cdbca5',
    },
    {
      colors: ['rgba(7, 12, 24, 0.96)', 'rgba(27, 40, 68, 0.88)', 'rgba(5, 8, 16, 0.98)'],
      background: '#070c18',
      accent: '#e2c78e',
      text: '#f7f2e6',
      muted: '#cbbd9a',
    },
    {
      colors: ['rgba(9, 20, 15, 0.96)', 'rgba(30, 59, 43, 0.88)', 'rgba(6, 13, 10, 0.98)'],
      background: '#09140f',
      accent: '#d6b36a',
      text: '#f6f1e3',
      muted: '#c7b69a',
    },
  ],
};

const PATTERNS: Record<string, CoverPatternKey[]> = {
  knowledge: ['constellation', 'prism', 'arches'],
  scifi: ['orbits', 'horizon', 'grid'],
  mystery: ['blade', 'eclipse', 'fog'],
  poetry: ['ink', 'frame'],
  history: ['arches', 'frame', 'constellation'],
  children: ['bubbles', 'orbits'],
  romance: ['petals', 'orbits', 'frame'],
  adventure: ['compass', 'orbits', 'horizon'],
  classic: ['frame', 'prism', 'constellation'],
};

/**
 * 根据标签挑选封面主题。纯前端生成，不依赖外部图片服务。
 */
function selectBaseTheme(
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

export function getCoverTheme(
  book: Pick<Book, 'id' | 'tags' | 'language' | 'title'>,
): CoverTheme {
  const base = selectBaseTheme(book);
  const palettes = PALETTES[base.key] ?? [base];
  const patterns = PATTERNS[base.key] ?? [base.pattern];
  const seed = Math.abs(book.id) * 7 + book.title.length * 13 + book.tags.join('').length;
  const palette = palettes[seed % palettes.length];
  const pattern = patterns[(seed + 2) % patterns.length];
  return {
    ...base,
    ...palette,
    pattern,
  };
}
