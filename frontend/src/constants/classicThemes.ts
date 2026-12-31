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
    inkSoft: '#5f4d3a',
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
    inkSoft: '#4b604d',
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
    label: '茶褐',
    paper: '#efe4d4',
    card: '#fbf6ed',
    ink: '#2f2419',
    inkSoft: '#5e4a38',
    accent: '#9a5b2f',
    accentDeep: '#6f3f1c',
    gold: '#b9895a',
    line: '#d6c0a5',
    optionSelected: '#f5eadb',
    optionBg: '#fdf8ef',
    optionBorder: '#dcc9af',
    border: '#9a7a56',
    track: '#ddceb8',
    tagBg: '#f1e5d2',
    tagBorder: '#c9a878',
    iconBg: '#fdf8ef',
  },
  plum: {
    key: 'plum',
    label: '绛梅',
    paper: '#f0e2df',
    card: '#fdf8f4',
    ink: '#34221f',
    inkSoft: '#664a45',
    accent: '#8f3f3a',
    accentDeep: '#6d2925',
    gold: '#b98a7a',
    line: '#dcc0b8',
    optionSelected: '#f7e8e3',
    optionBg: '#fffcfa',
    optionBorder: '#e2c8c0',
    border: '#9d625a',
    track: '#e0cbc4',
    tagBg: '#f5e1dc',
    tagBorder: '#caa39b',
    iconBg: '#fcf4ef',
  },
  rose: {
    key: 'rose',
    label: '海棠',
    paper: '#f3e4e8',
    card: '#fdf7f9',
    ink: '#382228',
    inkSoft: '#6c4c56',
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
    inkSoft: '#66543e',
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

export const HUB_THEME = CLASSIC_THEMES.amber;
export const BOOK_TEST_THEME = CLASSIC_THEMES.amber;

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
