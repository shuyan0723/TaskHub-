const EXACT_TAG_LABELS: Record<string, string> = {
  Novels: '小说',
  'British Literature': '英国文学',
  'American Literature': '美国文学',
  'Philosophy & Ethics': '哲学伦理',
  Poetry: '诗歌',
  Adventure: '冒险',
  'Mythology, Legends & Folklore': '神话传说',
  'Essays, Letters & Speeches': '随笔演讲',
  'Classics of Literature': '经典文学',
  'Historical Novels': '历史小说',
  'Children & Young Adult Reading': '青少年阅读',
  'Short Stories': '短篇',
  'Short stories': '短篇',
  'Science-Fiction & Fantasy': '科幻奇幻',
  'Religion/Spirituality': '宗教灵性',
  Humour: '幽默',
  Biographies: '传记',
  "Children's Literature": '儿童文学',
  'History - Other': '历史',
  'History - American': '美国历史',
  'History - Ancient': '古代历史',
  'History - Warfare': '战争史',
  'History - Royalty': '王室历史',
  'History - Medieval/Middle Ages': '中世纪史',
  'History - Early Modern (c. 1450-1750)': '近代早期史',
  'History - Modern (1750+)': '近现代史',
  Romance: '爱情',
  'Crime, Thrillers and Mystery': '悬疑推理',
  'Adventure stories': '冒险故事',
  'Plays/Films/Dramas': '戏剧',
  'Travel Writing': '游记',
  Politics: '政治',
  'Conduct of life': '处世',
  Taoism: '道家',
  'Teaching & Education': '教育',
  'Chinese fiction': '中国小说',
  'Chinese drama': '中国戏曲',
  'Chinese classics': '中国经典',
  'Chinese fiction -- Qing dynasty, 1644-1912': '清代小说',
  'Chinese fiction -- Ming dynasty, 1368-1644': '明代小说',
  'Chinese poetry -- Tang dynasty, 618-907': '唐诗',
  'Chinese poetry': '中国诗歌',
  'Ci (Chinese poetry)': '词',
  'Shi jing': '诗经',
  'Short stories, Chinese': '中文短篇',
  'Philosophy, Chinese': '中国哲学',
  'Ethics -- China': '中国伦理',
  'Legends -- China': '中国传说',
  'China -- Social life and customs -- 1644-1912 -- Fiction': '中国社会风俗',
  'China -- History -- Song dynasty, 960-1279 -- Anecdotes': '宋代历史',
  'China -- History -- Tang dynasty, 618-907 -- Fiction': '唐代历史',
  'China -- History -- Anecdotes': '中国历史',
  'China -- History': '中国历史',
};

/**
 * 把 Gutenberg 的分类/主题标签显示为简短中文。
 * 无法识别的标签返回 null，避免详情页被长英文主题占满。
 */
export function translateBookTag(tag: string): string | null {
  const normalized = tag.trim();
  if (!normalized) {
    return null;
  }
  const exact = EXACT_TAG_LABELS[normalized];
  if (exact) {
    return exact;
  }
  if (/[\u4e00-\u9fff]/.test(normalized)) {
    return normalized;
  }
  if (/^China -- Social life/i.test(normalized)) {
    return '中国社会风俗';
  }
  if (/^China -- History/i.test(normalized)) {
    return '中国历史';
  }
  if (/^China\b/i.test(normalized)) {
    return '中国题材';
  }
  if (/^Chinese\b/i.test(normalized)) {
    return '中国题材';
  }

  const patterns: Array<[RegExp, string]> = [
    [/history/i, '历史'],
    [/poetry/i, '诗歌'],
    [/fiction|novel/i, '小说'],
    [/biograph/i, '传记'],
    [/religio|spiritual/i, '宗教'],
    [/philosoph/i, '哲学'],
    [/children/i, '儿童'],
    [/science/i, '科学'],
    [/drama|plays/i, '戏剧'],
    [/travel/i, '游记'],
    [/essay|letter/i, '随笔'],
    [/short/i, '短篇'],
    [/myth|legend|folklore/i, '神话传说'],
    [/adventure/i, '冒险'],
    [/romance/i, '爱情'],
    [/crime|mystery|thriller/i, '悬疑推理'],
    [/war/i, '战争'],
    [/politic/i, '政治'],
    [/humou?r/i, '幽默'],
    [/educat|teaching/i, '教育'],
  ];
  for (const [pattern, label] of patterns) {
    if (pattern.test(normalized)) {
      return label;
    }
  }
  return null;
}

export function translateRecommendationReason(reason: string): string {
  if (reason.startsWith('同主题：')) {
    const translated = translateBookTag(reason.slice('同主题：'.length));
    return translated ? `同主题：${translated}` : '相似主题推荐';
  }
  return reason;
}
