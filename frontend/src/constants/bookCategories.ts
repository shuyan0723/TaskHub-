import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export type CategoryIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface BookCategory {
  key: string;
  label: string;
  description: string;
  icon: CategoryIconName;
  color: string;
  tint: string;
  tag?: string;
  language?: string;
}

export const BOOK_CATEGORIES: BookCategory[] = [
  {
    key: 'all',
    label: '全部',
    description: '全部公版书',
    icon: 'bookshelf',
    color: '#2563eb',
    tint: '#dbeafe',
  },
  {
    key: 'zh',
    label: '中文经典',
    description: '从先秦到近代，原汁原味的中国故事',
    icon: 'book-open-page-variant-outline',
    color: '#b45309',
    tint: '#fef3c7',
    language: 'zh',
  },
  {
    key: 'classics',
    label: '经典',
    description: '经过时间筛选的世界文学',
    icon: 'star-outline',
    color: '#6d28d9',
    tint: '#ede9fe',
    tag: 'Classics of Literature',
  },
  {
    key: 'novels',
    label: '小说',
    description: '长篇、短篇，好看的故事都在这里',
    icon: 'book-open-variant',
    color: '#be123c',
    tint: '#ffe4e6',
    tag: 'Novels',
  },
  {
    key: 'scifi',
    label: '科幻',
    description: '去未来，也去很远的地方',
    icon: 'rocket-launch-outline',
    color: '#0e7490',
    tint: '#cffafe',
    tag: 'Science-Fiction & Fantasy',
  },
  {
    key: 'mystery',
    label: '悬疑',
    description: '谜题、侦探与暗处的秘密',
    icon: 'magnify',
    color: '#334155',
    tint: '#e2e8f0',
    tag: 'Crime, Thrillers and Mystery',
  },
  {
    key: 'history',
    label: '历史',
    description: '在旧时光里看世界',
    icon: 'history',
    color: '#92400e',
    tint: '#fef3c7',
    tag: 'History - Other',
  },
  {
    key: 'biography',
    label: '传记',
    description: '真实人物的一生',
    icon: 'account-star-outline',
    color: '#047857',
    tint: '#d1fae5',
    tag: 'Biographies',
  },
  {
    key: 'poetry',
    label: '诗歌',
    description: '短句里的光',
    icon: 'feather',
    color: '#4338ca',
    tint: '#e0e7ff',
    tag: 'Poetry',
  },
  {
    key: 'philosophy',
    label: '哲学',
    description: '想不明白的问题，书里试试',
    icon: 'lightbulb-outline',
    color: '#7e22ce',
    tint: '#f3e8ff',
    tag: 'Philosophy & Ethics',
  },
  {
    key: 'children',
    label: '儿童',
    description: '给孩子的经典阅读',
    icon: 'teddy-bear',
    color: '#c2410c',
    tint: '#ffedd5',
    tag: 'Children & Young Adult Reading',
  },
  {
    key: 'romance',
    label: '爱情',
    description: '关于爱与被爱的故事',
    icon: 'heart-outline',
    color: '#be185d',
    tint: '#fce7f3',
    tag: 'Romance',
  },
  {
    key: 'short',
    label: '短篇',
    description: '十分钟读完一个好故事',
    icon: 'text-box-multiple-outline',
    color: '#0f766e',
    tint: '#ccfbf1',
    tag: 'Short Stories',
  },
];

const COLLECTION_KEYS = [
  'zh',
  'classics',
  'novels',
  'scifi',
  'mystery',
  'history',
  'philosophy',
  'poetry',
];

export const BOOK_COLLECTIONS = COLLECTION_KEYS
  .map((key) => BOOK_CATEGORIES.find((category) => category.key === key))
  .filter((category): category is BookCategory => Boolean(category));

export function findCategory(key: string): BookCategory | undefined {
  return BOOK_CATEGORIES.find((category) => category.key === key);
}
