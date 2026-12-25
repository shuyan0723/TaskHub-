export type ClassicThemeKey =
  | 'cinnabar'
  | 'bamboo'
  | 'indigo'
  | 'plum'
  | 'rose'
  | 'amber';

export interface ClassicTheme {
  key: ClassicThemeKey;
  label: string;
  paper: string;
  card: string;
  ink: string;
  inkSoft: string;
  accent: string;
  accentDeep: string;
  gold: string;
  line: string;
  optionSelected: string;
  optionBg: string;
  optionBorder: string;
  border: string;
  track: string;
  tagBg: string;
  tagBorder: string;
  iconBg: string;
}

export const CLASSIC_THEMES: Record<ClassicThemeKey, ClassicTheme> = {
  cinnabar: {
    key: 'cinnabar',
    label: '朱砂',
    paper: '#efe3c8',
    card: '#fbf5e5',
    ink: '#2f2418',
    inkSoft: '#7a6650',
    accent: '#8f3a2d',
    accentDeep: '#733024',
    gold: '#b08a4a',
    line: '#c9b58f',
    optionSelected: '#f4e8d0',
    optionBg: '#fdf8ec',
    optionBorder: '#d8c29a',
    border: '#8f6f45',
    track: '#ddcdae',
    tagBg: '#f1e4c8',
    tagBorder: '#c9a76b',
    iconBg: '#fdf8ec',
  },
  bamboo: {
    key: 'bamboo',
    label: '竹青',
    paper: '#e6efe3',
    card: '#f8fbf4',
    ink: '#243326',
    inkSoft: '#5f7361',
    accent: '#3f6f4a',
    accentDeep: '#2e5236',
    gold: '#8aa86f',
    line: '#c3d3b7',
    optionSelected: '#edf5e7',
    optionBg: '#f8fcf4',
    optionBorder: '#cbdcc0',
    border: '#6e8d63',
    track: '#cfddc5',
    tagBg: '#e6f0dc',
    tagBorder: '#9fb98a',
    iconBg: '#f2f9eb',
  },
  indigo: {
    key: 'indigo',
    label: '靛青',
    paper: '#e3ebf3',
    card: '#f7fafd',
    ink: '#1f2a3a',
    inkSoft: '#5b6e84',
    accent: '#3b5f8a',
    accentDeep: '#284460',
    gold: '#8aa3bd',
    line: '#bfd0e0',
    optionSelected: '#edf3fa',
    optionBg: '#f7fbff',
    optionBorder: '#c4d4e4',
    border: '#6d85a0',
    track: '#cbd9e5',
    tagBg: '#e3edf6',
    tagBorder: '#9fb6cc',
    iconBg: '#f0f7fd',
  },
  plum: {
    key: 'plum',
    label: '藕荷',
    paper: '#ece6f3',
    card: '#faf7fd',
    ink: '#2b2238',
    inkSoft: '#6d5f80',
    accent: '#6b4fa8',
    accentDeep: '#4a337a',
    gold: '#a892c4',
    line: '#d0c1e0',
    optionSelected: '#f3edfa',
    optionBg: '#fbf8ff',
    optionBorder: '#d6c8e6',
    border: '#8269a6',
    track: '#d9cee5',
    tagBg: '#f0e8f8',
    tagBorder: '#b9a4d4',
    iconBg: '#f5effb',
  },
  rose: {
    key: 'rose',
    label: '海棠',
    paper: '#f3e4e8',
    card: '#fdf7f9',
    ink: '#382228',
    inkSoft: '#80606a',
    accent: '#b23a5b',
    accentDeep: '#7f243e',
    gold: '#c58a9b',
    line: '#e0c1ca',
    optionSelected: '#fae9ee',
    optionBg: '#fff9fa',
    optionBorder: '#e5c8d0',
    border: '#a95a72',
    track: '#e6d0d6',
    tagBg: '#f7e2e8',
    tagBorder: '#d6a5b3',
    iconBg: '#fbf0f3',
  },
  amber: {
    key: 'amber',
    label: '秋香',
    paper: '#f2e9d8',
    card: '#fdfaf2',
    ink: '#34281a',
    inkSoft: '#7d6b52',
    accent: '#a85f1c',
    accentDeep: '#783f10',
    gold: '#c19a5a',
    line: '#dcc9a8',
    optionSelected: '#f7eedc',
    optionBg: '#fffbf2',
    optionBorder: '#e0ceb0',
    border: '#a47c4b',
    track: '#e0d0b5',
    tagBg: '#f4e8d1',
    tagBorder: '#c9ab78',
    iconBg: '#fbf4e6',
  },
};

const QUIZ_THEME_KEYS: Record<string, ClassicThemeKey> = {
  self: 'cinnabar',
  other: 'amber',
  jianghu: 'indigo',
  spirit: 'bamboo',
  workplace: 'indigo',
  animal: 'amber',
  love: 'rose',
  color: 'plum',
};

export const HUB_THEME = CLASSIC_THEMES.bamboo;
export const BOOK_TEST_THEME = CLASSIC_THEMES.bamboo;

export function getClassicTheme(key: string | null | undefined): ClassicTheme {
  if (key && key in CLASSIC_THEMES) {
    return CLASSIC_THEMES[key as ClassicThemeKey];
  }
  return CLASSIC_THEMES.bamboo;
}

export function getQuizTheme(quizId: string | null | undefined): ClassicTheme {
  const key = quizId ? QUIZ_THEME_KEYS[quizId] : undefined;
  return getClassicTheme(key);
}
