import type { BookTestCard, BookTestPerson } from '@/types/bookTest';

export const BOOK_PAGE_CARD: BookTestCard = {
  key: 'page',
  badge: '第 1 张 · 书页卡',
  title: '此刻，哪一页最像你现在的心情？',
  hint: '先翻开一页书，后面再慢慢找到适合你的书',
  options: [
    {
      key: 'renjian',
      label: '《人间词话》',
      sublabel: '「古今之成大事业、大学问者，必经过三种之境界。」',
    },
    {
      key: 'shishuo',
      label: '《世说新语》',
      sublabel: '「我与我周旋久，宁作我。」',
    },
    {
      key: 'libai',
      label: '《李太白集》',
      sublabel: '「天生我材必有用，千金散尽还复来。」',
    },
  ],
};

export const PERSONALITY_CARD: BookTestCard = {
  key: 'personality',
  badge: '第 2 张 · 性格卡',
  title: '面对生活，你更接近哪一种人？',
  options: [
    { key: 'slow', label: '慢一点，才能看清自己' },
    { key: 'forward', label: '往前走，答案会在路上出现' },
    { key: 'clear', label: '想明白，才能安心出发' },
  ],
};

export const READING_CARD: BookTestCard = {
  key: 'reading',
  badge: '第 3 张 · 阅读偏好卡',
  title: '你翻开一本书，最希望它带你去哪里？',
  options: [
    { key: 'world', label: '去一个和现实不同的世界' },
    { key: 'life', label: '看懂一个人，或一段人生' },
    { key: 'meaning', label: '找到一句话，解释此刻的自己' },
  ],
};

export const BOOK_TEST_PERSON_GROUPS: BookTestPerson[][] = [
  [
    {
      key: 'sushi',
      name: '苏轼',
      tagline: '豁达 · 才华 · 有趣',
      traits: [
        { key: 'sushi_kuoda', label: '豁达' },
        { key: 'sushi_caihua', label: '才华' },
        { key: 'sushi_youqu', label: '有趣' },
      ],
    },
    {
      key: 'libai',
      name: '李白',
      tagline: '自由 · 浪漫 · 才华',
      traits: [
        { key: 'libai_ziyou', label: '自由' },
        { key: 'libai_langman', label: '浪漫' },
        { key: 'libai_caihua', label: '才华' },
      ],
    },
    {
      key: 'luxun',
      name: '鲁迅',
      tagline: '清醒 · 犀利 · 深情',
      traits: [
        { key: 'luxun_qingxing', label: '清醒' },
        { key: 'luxun_xili', label: '犀利' },
        { key: 'luxun_shenqing', label: '深情' },
      ],
    },
  ],
  [
    {
      key: 'wangyangming',
      name: '王阳明',
      tagline: '笃定 · 通透 · 行动力',
      traits: [
        { key: 'wym_duding', label: '笃定' },
        { key: 'wym_tongtou', label: '通透' },
        { key: 'wym_xingdong', label: '行动力' },
      ],
    },
    {
      key: 'liqingzhao',
      name: '李清照',
      tagline: '细腻 · 才情 · 坚韧',
      traits: [
        { key: 'lqz_xini', label: '细腻' },
        { key: 'lqz_caiqing', label: '才情' },
        { key: 'lqz_jianren', label: '坚韧' },
      ],
    },
    {
      key: 'taoyuanming',
      name: '陶渊明',
      tagline: '淡泊 · 自由 · 真率',
      traits: [
        { key: 'tym_danbo', label: '淡泊' },
        { key: 'tym_ziyou', label: '自由' },
        { key: 'tym_zhenshuai', label: '真率' },
      ],
    },
  ],
];
