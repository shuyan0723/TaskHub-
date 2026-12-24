export interface MallProductMedia {
  source: number;
  aspectRatio: number;
}

const MEDIA_BY_ICON: Record<string, MallProductMedia> = {
  'book-open-page-variant-outline': {
    source: require('../../assets/images/mall/ebook-voucher.jpg'),
    aspectRatio: 1.15,
  },
  'notebook-outline': {
    source: require('../../assets/images/mall/notebook.jpg'),
    aspectRatio: 1,
  },
  'crown-outline': {
    source: require('../../assets/images/mall/membership.jpg'),
    aspectRatio: 1.25,
  },
  'bookmark-outline': {
    source: require('../../assets/images/mall/bookmark.jpg'),
    aspectRatio: 1.05,
  },
  'bag-personal-outline': {
    source: require('../../assets/images/mall/tote-bag.jpg'),
    aspectRatio: 0.8,
  },
  'coffee-outline': {
    source: require('../../assets/images/mall/coffee.jpg'),
    aspectRatio: 1.1,
  },
  'lamp-outline': {
    source: require('../../assets/images/mall/lamp.jpg'),
    aspectRatio: 0.75,
  },
  headphones: {
    source: require('../../assets/images/mall/audiobook.jpg'),
    aspectRatio: 1.1,
  },
  'tea-outline': {
    source: require('../../assets/images/mall/tea.jpg'),
    aspectRatio: 1,
  },
  'notebook-edit-outline': {
    source: require('../../assets/images/mall/planner.jpg'),
    aspectRatio: 1,
  },
  candle: {
    source: require('../../assets/images/mall/candle.jpg'),
    aspectRatio: 0.78,
  },
  'book-open-variant': {
    source: require('../../assets/images/mall/blind-book.jpg'),
    aspectRatio: 0.78,
  },
};

const DEFAULT_MEDIA = MEDIA_BY_ICON['book-open-page-variant-outline'];

export function getMallProductMedia(icon: string): MallProductMedia {
  return MEDIA_BY_ICON[icon] ?? DEFAULT_MEDIA;
}
