import { EXTRA_PERSON_QUIZZES } from './extraPersonQuizzes';

export interface PersonQuizOption {
  key: string;
  label: string;
  sublabel?: string;
  weights: Record<string, number>;
  keywords?: string[];
}

export interface PersonQuizQuestion {
  badge: string;
  title: string;
  hint?: string;
  options: PersonQuizOption[];
}

export interface PersonQuizResult {
  key: string;
  name: string;
  tagline: string;
  description: string;
  traits: string[];
  quote: string;
}

export interface PersonQuiz {
  id: string;
  title: string;
  tagline: string;
  icon: string;
  tags: string[];
  accent?: string;
  accentDeep?: string;
  resultTitle: string;
  resultHint: string;
  results: PersonQuizResult[];
  questions: PersonQuizQuestion[];
}

const ANCIENT_RESULTS: PersonQuizResult[] = [
  {
    key: 'sushi',
    name: '苏轼',
    tagline: '豁达 · 才华 · 有趣',
    description: '像苏轼的人，心里装得下风雨，也放得下得失。再难的日子，也能过出一点趣味。',
    traits: ['豁达', '才华', '有趣'],
    quote: '一蓑烟雨任平生。',
  },
  {
    key: 'libai',
    name: '李白',
    tagline: '自由 · 浪漫 · 才华',
    description: '像李白的人，心里总有一片没去过的地方。不爱被规矩困住，也不怕把梦做大一点。',
    traits: ['自由', '浪漫', '才华'],
    quote: '天生我材必有用，千金散尽还复来。',
  },
  {
    key: 'taoyuanming',
    name: '陶渊明',
    tagline: '淡泊 · 自在 · 真率',
    description: '像陶渊明的人，不争不抢，却把日子过得有滋有味。更在意内心的安静，而不是别人的眼光。',
    traits: ['淡泊', '自在', '真率'],
    quote: '采菊东篱下，悠然见南山。',
  },
  {
    key: 'wangyangming',
    name: '王阳明',
    tagline: '笃定 · 通透 · 行动',
    description: '像王阳明的人，想明白就会去做，做起来也不容易被打乱。相信答案在行动里。',
    traits: ['笃定', '通透', '行动'],
    quote: '知行合一。',
  },
  {
    key: 'liqingzhao',
    name: '李清照',
    tagline: '细腻 · 才情 · 坚韧',
    description: '像李清照的人，能看见别人忽略的情绪，也有把心事写成诗的才情。柔软，但有韧性。',
    traits: ['细腻', '才情', '坚韧'],
    quote: '莫道不销魂，帘卷西风，人比黄花瘦。',
  },
  {
    key: 'xinqiji',
    name: '辛弃疾',
    tagline: '热血 · 豪迈 · 深情',
    description: '像辛弃疾的人，心里有一团火，遇到不平事会站出来。豪迈背后，也藏着很深的真心。',
    traits: ['热血', '豪迈', '深情'],
    quote: '醉里挑灯看剑，梦回吹角连营。',
  },
];

const JIANGHU_RESULTS: PersonQuizResult[] = [
  {
    key: 'xiake',
    name: '侠客',
    tagline: '仗义 · 果决 · 一诺千金',
    description: '侠客型的人，路见不平会先站出来。你不爱绕弯子，认定的事就会做到底。',
    traits: ['仗义', '果决', '担当'],
    quote: '十步杀一人，千里不留行。',
  },
  {
    key: 'moushi',
    name: '谋士',
    tagline: '清醒 · 缜密 · 看得远',
    description: '谋士型的人，习惯先看清全局再落子。你不急着出风头，但关键时刻总能拿出主意。',
    traits: ['清醒', '缜密', '远见'],
    quote: '运筹帷幄之中，决胜千里之外。',
  },
  {
    key: 'yizhe',
    name: '医者',
    tagline: '仁心 · 耐心 · 能托底',
    description: '医者型的人，愿意停下来听别人说完。你不一定站在最前面，却常常是大家最放心的人。',
    traits: ['仁心', '耐心', '可靠'],
    quote: '但愿世间人无病，何妨架上药生尘。',
  },
  {
    key: 'huashi',
    name: '画师',
    tagline: '敏感 · 审美 · 心里有景',
    description: '画师型的人，总能看见生活里值得留住的一瞬。你不太爱争，但有自己的审美和坚持。',
    traits: ['敏感', '审美', '细腻'],
    quote: '搜尽奇峰打草稿。',
  },
  {
    key: 'shuoshu',
    name: '说书人',
    tagline: '会讲故事 · 记性好 · 人情通透',
    description: '说书人型的人，记得住每个人的故事，也讲得出其中的悲欢。你走到哪里都不缺听众。',
    traits: ['会说', '通透', '有人情味'],
    quote: '欲知后事如何，且听下回分解。',
  },
  {
    key: 'yinshi',
    name: '隐士',
    tagline: '淡泊 · 自在 · 不争',
    description: '隐士型的人，更喜欢站在热闹之外。你不是不合群，只是更享受自己的节奏。',
    traits: ['淡泊', '自在', '通透'],
    quote: '只在此山中，云深不知处。',
  },
];

const SPIRIT_RESULTS: PersonQuizResult[] = [
  {
    key: 'pine',
    name: '青松',
    tagline: '沉稳 · 坚韧 · 可靠',
    description: '松型的人，不急着开花，先把根扎稳。你身上有一种让人安心的定力。',
    traits: ['沉稳', '坚韧', '可靠'],
    quote: '岁寒，然后知松柏之后凋也。',
  },
  {
    key: 'bamboo',
    name: '翠竹',
    tagline: '清雅 · 通透 · 有分寸',
    description: '竹型的人，外表温和，心里有自己的主意。你懂得进退，也守得住分寸。',
    traits: ['清雅', '通透', '有分寸'],
    quote: '宁可食无肉，不可居无竹。',
  },
  {
    key: 'plum',
    name: '寒梅',
    tagline: '孤高 · 坚韧 · 有傲骨',
    description: '梅型的人，越是困难的时候，越能看见你的坚持。你不爱随大流，有自己的傲骨。',
    traits: ['孤高', '坚韧', '有傲骨'],
    quote: '墙角数枝梅，凌寒独自开。',
  },
  {
    key: 'orchid',
    name: '幽兰',
    tagline: '淡泊 · 内秀 · 清雅',
    description: '兰型的人，不争不抢，却在安静里透出清香。你不太爱表现，但懂你的人会一直记得你。',
    traits: ['淡泊', '内秀', '清雅'],
    quote: '兰生幽谷，不以无人而不芳。',
  },
  {
    key: 'chrysanthemum',
    name: '秋菊',
    tagline: '自在 · 松弛 · 从容',
    description: '菊型的人，有自己的节奏，不慌不忙。你更愿意把日子过成自己喜欢的样子。',
    traits: ['自在', '松弛', '从容'],
    quote: '采菊东篱下，悠然见南山。',
  },
  {
    key: 'lotus',
    name: '清荷',
    tagline: '干净 · 温柔 · 有分寸',
    description: '荷型的人，心里有清水，眼里有分寸。你温柔，但不喜欢被含糊地对待。',
    traits: ['干净', '温柔', '有分寸'],
    quote: '出淤泥而不染，濯清涟而不妖。',
  },
];

const SELF_QUESTIONS: PersonQuizQuestion[] = [
  {
    badge: '第 1 张 · 心境卡',
    title: '忙完一天，你更想怎么安放自己？',
    hint: '选一个最接近你此刻的状态',
    options: [
      {
        key: 'quiet',
        label: '回到自己的小院，安静待一会儿',
        sublabel: '把喧闹关在门外',
        weights: { taoyuanming: 3, liqingzhao: 2, wangyangming: 1 },
        keywords: ['安静', '独处'],
      },
      {
        key: 'friends',
        label: '找朋友聊聊，或者出去走走',
        sublabel: '在人群里把电量充回来',
        weights: { sushi: 2, xinqiji: 2, libai: 3 },
        keywords: ['朋友', '热闹'],
      },
      {
        key: 'plan',
        label: '把明天要做的事想清楚，心里才踏实',
        sublabel: '理清楚了，才睡得着',
        weights: { wangyangming: 3, liqingzhao: 1, xinqiji: 1 },
        keywords: ['笃定', '计划'],
      },
    ],
  },
  {
    badge: '第 2 张 · 处事卡',
    title: '遇到一件难事，你通常会？',
    options: [
      {
        key: 'step',
        label: '先看清问题，再一步一步做',
        sublabel: '把大石头拆成小石子',
        weights: { wangyangming: 3, taoyuanming: 1, xinqiji: 1 },
        keywords: ['清醒', '行动'],
      },
      {
        key: 'feel',
        label: '不急着下结论，先让情绪落地',
        sublabel: '心定了，答案才会出来',
        weights: { liqingzhao: 3, taoyuanming: 2, sushi: 1 },
        keywords: ['细腻', '从容'],
      },
      {
        key: 'charge',
        label: '该冲就冲，先做了再说',
        sublabel: '很多事，做着做着就通了',
        weights: { libai: 3, xinqiji: 3, sushi: 1 },
        keywords: ['热烈', '行动'],
      },
    ],
  },
  {
    badge: '第 3 张 · 性情卡',
    title: '朋友眼里的你，更接近哪一种？',
    options: [
      {
        key: 'fun',
        label: '总能把日子过出趣味的人',
        sublabel: '再普通的日子，也能被你讲成故事',
        weights: { sushi: 3, taoyuanming: 2, libai: 1 },
        keywords: ['有趣', '松弛'],
      },
      {
        key: 'fire',
        label: '心里有火，遇事有担当的人',
        sublabel: '平时不声张，关键时刻站出来',
        weights: { xinqiji: 3, wangyangming: 1, libai: 2 },
        keywords: ['热血', '担当'],
      },
      {
        key: 'soft',
        label: '心思细，能看见别人看不见的情绪',
        sublabel: '你总能听见那句没说出口的话',
        weights: { liqingzhao: 3, taoyuanming: 1, sushi: 1 },
        keywords: ['细腻', '共情'],
      },
    ],
  },
  {
    badge: '第 4 张 · 向往卡',
    title: '如果给你一段不被打扰的时间，你最想？',
    options: [
      {
        key: 'read',
        label: '去一个安静的地方，读一本书',
        sublabel: '把时间还给自己',
        weights: { taoyuanming: 3, liqingzhao: 2, wangyangming: 1 },
        keywords: ['安静', '阅读'],
      },
      {
        key: 'travel',
        label: '去没去过的地方，看看更大的天地',
        sublabel: '世界那么大，先去看看',
        weights: { libai: 3, sushi: 2, xinqiji: 1 },
        keywords: ['远方', '自由'],
      },
      {
        key: 'make',
        label: '把一件想做的事真正做成',
        sublabel: '做成之后，才算真正拥有',
        weights: { wangyangming: 3, xinqiji: 2, sushi: 1 },
        keywords: ['做成', '笃定'],
      },
    ],
  },
];

const OTHER_QUESTIONS: PersonQuizQuestion[] = [
  {
    badge: '第 1 张 · 日常卡',
    title: 'TA 周末更喜欢怎么过？',
    hint: '按你平时的观察来选',
    options: [
      {
        key: 'quiet',
        label: '一个人待着，看看书、发发呆',
        sublabel: '一个人也能把时间填满',
        weights: { taoyuanming: 3, liqingzhao: 2, wangyangming: 1 },
        keywords: ['安静', '独处'],
      },
      {
        key: 'friends',
        label: '约朋友吃饭聊天，哪里热闹去哪里',
        sublabel: '人是需要见面的',
        weights: { sushi: 2, libai: 3, xinqiji: 1 },
        keywords: ['热闹', '朋友'],
      },
      {
        key: 'tidy',
        label: '把家里、工作收拾得井井有条',
        sublabel: '秩序感就是安全感',
        weights: { wangyangming: 3, xinqiji: 1, liqingzhao: 1 },
        keywords: ['有条理', '行动'],
      },
    ],
  },
  {
    badge: '第 2 张 · 情绪卡',
    title: 'TA 遇到烦心事，更像是？',
    options: [
      {
        key: 'hide',
        label: '嘴上不说，心里想很多',
        sublabel: '情绪都藏在安静里',
        weights: { liqingzhao: 3, taoyuanming: 2, sushi: 1 },
        keywords: ['细腻', '内敛'],
      },
      {
        key: 'speak',
        label: '当场就把话说开，不憋着',
        sublabel: '有问题就当面讲清楚',
        weights: { xinqiji: 3, libai: 2, sushi: 1 },
        keywords: ['直率', '热烈'],
      },
      {
        key: 'sleep',
        label: '睡一觉，第二天照常把事情做完',
        sublabel: '先恢复元气，再解决问题',
        weights: { wangyangming: 3, sushi: 1, taoyuanming: 1 },
        keywords: ['稳', '能扛'],
      },
    ],
  },
  {
    badge: '第 3 张 · 口头禅卡',
    title: 'TA 最常挂在嘴边的一句话可能是？',
    options: [
      {
        key: 'happy',
        label: '算了，开心最重要',
        sublabel: '不跟小事过不去',
        weights: { sushi: 3, taoyuanming: 2, libai: 1 },
        keywords: ['豁达', '松弛'],
      },
      {
        key: 'do',
        label: '想做就去做，别留遗憾',
        sublabel: '先做了，再想后果',
        weights: { libai: 3, xinqiji: 2, wangyangming: 1 },
        keywords: ['自由', '行动'],
      },
      {
        key: 'think',
        label: '再想想，总有更稳妥的办法',
        sublabel: '慢一点，反而更稳',
        weights: { wangyangming: 3, liqingzhao: 1, taoyuanming: 1 },
        keywords: ['通透', '稳妥'],
      },
    ],
  },
  {
    badge: '第 4 张 · 印象卡',
    title: '如果给 TA 贴一个词，你会选？',
    options: [
      {
        key: 'clear',
        label: '通透',
        sublabel: '很多事，TA 看得比别人开',
        weights: { sushi: 3, taoyuanming: 2, wangyangming: 1 },
        keywords: ['通透', '有趣'],
      },
      {
        key: 'warm',
        label: '热烈',
        sublabel: 'TA 身上总有一股热乎气',
        weights: { xinqiji: 3, libai: 3, sushi: 1 },
        keywords: ['热烈', '豪迈'],
      },
      {
        key: 'strong',
        label: '坚韧',
        sublabel: '看起来轻，其实很扛事',
        weights: { liqingzhao: 3, wangyangming: 2, xinqiji: 1 },
        keywords: ['坚韧', '细腻'],
      },
    ],
  },
];

const JIANGHU_QUESTIONS: PersonQuizQuestion[] = [
  {
    badge: '第 1 张 · 入局卡',
    title: '你误入一片陌生的江湖，第一件事会做什么？',
    hint: '先别想太多，凭直觉选',
    options: [
      {
        key: 'ask',
        label: '先打听清楚这里的人和规矩',
        sublabel: '先看清棋盘，再落子',
        weights: { moushi: 3, shuoshu: 2, yinshi: 1 },
        keywords: ['打听', '看局势'],
      },
      {
        key: 'help',
        label: '先看看有没有人需要帮忙',
        sublabel: '路见不平，先伸手',
        weights: { xiake: 2, yizhe: 3, huashi: 1 },
        keywords: ['帮忙', '路见不平'],
      },
      {
        key: 'safe',
        label: '先找个安全的地方落脚',
        sublabel: '保命要紧，其他慢慢来',
        weights: { yinshi: 3, yizhe: 1, moushi: 1 },
        keywords: ['稳妥', '低调'],
      },
    ],
  },
  {
    badge: '第 2 张 · 行囊卡',
    title: '你身上最像哪件随身物？',
    options: [
      {
        key: 'sword',
        label: '一柄剑',
        sublabel: '剑在，底气就在',
        weights: { xiake: 3, moushi: 2, shuoshu: 1 },
        keywords: ['剑', '果决'],
      },
      {
        key: 'brush',
        label: '一支笔',
        sublabel: '把看见的都记下来',
        weights: { huashi: 3, shuoshu: 2, moushi: 1 },
        keywords: ['笔', '记录'],
      },
      {
        key: 'kit',
        label: '一只药箱',
        sublabel: '有伤就治，有难就帮',
        weights: { yizhe: 3, xiake: 1, yinshi: 1 },
        keywords: ['药箱', '照顾'],
      },
    ],
  },
  {
    badge: '第 3 张 · 人情卡',
    title: '别人请你帮一件事，你最在意什么？',
    options: [
      {
        key: 'clear',
        label: '这件事能不能说清楚、记下来',
        sublabel: '人情要记，事也要有头有尾',
        weights: { shuoshu: 3, huashi: 2, moushi: 1 },
        keywords: ['说清', '记录'],
      },
      {
        key: 'real',
        label: '能不能真正帮到人',
        sublabel: '帮到点子上，才算帮',
        weights: { yizhe: 3, xiake: 2, huashi: 1 },
        keywords: ['帮到人', '仁心'],
      },
      {
        key: 'avoid',
        label: '会不会把自己卷进麻烦',
        sublabel: '先想清楚代价，再答应',
        weights: { yinshi: 3, moushi: 2, yizhe: 1 },
        keywords: ['避麻烦', '清醒'],
      },
    ],
  },
  {
    badge: '第 4 张 · 归处卡',
    title: '如果有一天你要离开江湖，你会？',
    options: [
      {
        key: 'book',
        label: '留下一本记着所有人和事的册子',
        sublabel: '故事有人记得，就不算散',
        weights: { shuoshu: 2, huashi: 3, moushi: 1 },
        keywords: ['故事', '留下'],
      },
      {
        key: 'mountain',
        label: '把该办的事办完，悄悄退居山林',
        sublabel: '事了拂衣去，深藏身与名',
        weights: { yinshi: 3, yizhe: 1, xiake: 1 },
        keywords: ['退隐', '收尾'],
      },
      {
        key: 'far',
        label: '带着剑去更远的地方',
        sublabel: '江湖不止眼前这一处',
        weights: { xiake: 3, moushi: 2, shuoshu: 1 },
        keywords: ['远方', '侠气'],
      },
    ],
  },
];

const SPIRIT_QUESTIONS: PersonQuizQuestion[] = [
  {
    badge: '第 1 张 · 居所卡',
    title: '你更愿意住在什么样的地方？',
    hint: '选一个让你觉得舒服的地方',
    options: [
      {
        key: 'mountain',
        label: '松风阵阵的山间',
        sublabel: '推门见山，听风过松',
        weights: { pine: 2, bamboo: 3, chrysanthemum: 1 },
        keywords: ['山间', '松风'],
      },
      {
        key: 'bamboo',
        label: '竹林深处的院子',
        sublabel: '竹影扫阶，心也跟着静',
        weights: { bamboo: 3, orchid: 2, lotus: 1 },
        keywords: ['竹林', '清静'],
      },
      {
        key: 'jiangnan',
        label: '有花有水的江南',
        sublabel: '小桥流水，四季有花',
        weights: { lotus: 3, plum: 1, chrysanthemum: 2 },
        keywords: ['江南', '花水'],
      },
    ],
  },
  {
    badge: '第 2 张 · 过冬卡',
    title: '遇到寒冷的冬天，你会？',
    options: [
      {
        key: 'wait',
        label: '照常熬过去，等春天',
        sublabel: '冬天总会过去',
        weights: { pine: 3, bamboo: 2, plum: 1 },
        keywords: ['熬过去', '等春'],
      },
      {
        key: 'bloom',
        label: '越是冷，越要开出自己的花',
        sublabel: '不向天气低头',
        weights: { plum: 3, pine: 2, chrysanthemum: 1 },
        keywords: ['开花', '傲寒'],
      },
      {
        key: 'slow',
        label: '躲进屋里，把日子过慢一点',
        sublabel: '天冷就慢一点，也不错',
        weights: { chrysanthemum: 3, orchid: 2, lotus: 1 },
        keywords: ['慢下来', '自在'],
      },
    ],
  },
  {
    badge: '第 3 张 · 印象卡',
    title: '你最希望别人怎么形容你？',
    options: [
      {
        key: 'elegant',
        label: '清雅，不争不抢',
        sublabel: '安静地开，也很好',
        weights: { orchid: 3, chrysanthemum: 2, bamboo: 1 },
        keywords: ['清雅', '不争'],
      },
      {
        key: 'clean',
        label: '干净，温柔有分寸',
        sublabel: '温柔，但有自己的边界',
        weights: { lotus: 3, orchid: 2, bamboo: 1 },
        keywords: ['干净', '温柔'],
      },
      {
        key: 'steady',
        label: '稳重，能扛事',
        sublabel: '有你在，大家心里就有底',
        weights: { pine: 2, plum: 3, bamboo: 1 },
        keywords: ['稳重', '能扛'],
      },
    ],
  },
  {
    badge: '第 4 张 · 声音卡',
    title: '你更喜欢哪种声音？',
    options: [
      {
        key: 'bamboo-wind',
        label: '风吹竹叶的沙沙声',
        sublabel: '清清脆脆，像一场小雨',
        weights: { bamboo: 3, pine: 1, orchid: 2 },
        keywords: ['竹叶', '清响'],
      },
      {
        key: 'plum-snow',
        label: '雪落在梅花上的安静',
        sublabel: '一点声音也没有，却很满',
        weights: { plum: 3, chrysanthemum: 2, pine: 1 },
        keywords: ['落雪', '梅花'],
      },
      {
        key: 'lotus-rain',
        label: '雨打荷叶的声音',
        sublabel: '啪嗒啪嗒，像有人在敲窗',
        weights: { lotus: 3, orchid: 2, chrysanthemum: 1 },
        keywords: ['荷叶', '雨声'],
      },
    ],
  },
];

export const PERSON_QUIZZES: PersonQuiz[] = [
  {
    id: 'self',
    title: '测测你像哪位古人',
    tagline: '从心境、处事、性情和向往里，看看你最像哪位古人。',
    icon: 'account-star-outline',
    tags: ['4 张卡片', '3 选 1', '古人性格'],
    resultTitle: '你最像哪位古人',
    resultHint: '按你的心境、处事、性情和向往综合判断',
    results: ANCIENT_RESULTS,
    questions: SELF_QUESTIONS,
  },
  {
    id: 'other',
    title: '测测 TA 像哪位古人',
    tagline: '从 TA 的小习惯里，看看 TA 身上最像哪位古人。',
    icon: 'account-heart-outline',
    tags: ['4 张卡片', '3 选 1', '看看对方'],
    resultTitle: 'TA 最像哪位古人',
    resultHint: '按 TA 的日常、情绪、口头禅和你的印象综合判断',
    results: ANCIENT_RESULTS,
    questions: OTHER_QUESTIONS,
  },
  {
    id: 'jianghu',
    title: '测测你的江湖身份',
    tagline: '如果误入一片江湖，你会是侠客、谋士、医者，还是隐士？',
    icon: 'compass-outline',
    tags: ['4 张卡片', '3 选 1', '江湖身份'],
    resultTitle: '你的江湖身份',
    resultHint: '按你的入局、行囊、人情和归处综合判断',
    results: JIANGHU_RESULTS,
    questions: JIANGHU_QUESTIONS,
  },
  {
    id: 'spirit',
    title: '测测你的古风气质',
    tagline: '松、竹、梅、兰、菊、荷，你最像哪一种？',
    icon: 'leaf',
    tags: ['4 张卡片', '3 选 1', '古风气质'],
    resultTitle: '你的古风气质',
    resultHint: '按你的居所、过冬、印象和喜欢的声音综合判断',
    results: SPIRIT_RESULTS,
    questions: SPIRIT_QUESTIONS,
  },
  ...EXTRA_PERSON_QUIZZES,
];

export function findPersonQuiz(id: string | undefined): PersonQuiz {
  return PERSON_QUIZZES.find((quiz) => quiz.id === id) ?? PERSON_QUIZZES[0];
}

export function evaluatePersonQuiz(
  quiz: PersonQuiz,
  answers: string[],
): { result: PersonQuizResult; keywords: string[] } {
  const scores: Record<string, number> = {};
  const keywords: string[] = [];

  quiz.results.forEach((result) => {
    scores[result.key] = 0;
  });

  quiz.questions.forEach((question, index) => {
    const option = question.options.find((item) => item.key === answers[index]);
    if (!option) {
      return;
    }
    Object.entries(option.weights).forEach(([key, value]) => {
      scores[key] = (scores[key] ?? 0) + value;
    });
    (option.keywords ?? []).forEach((keyword) => {
      if (!keywords.includes(keyword)) {
        keywords.push(keyword);
      }
    });
  });

  const result = quiz.results.reduce((best, candidate) => (
    (scores[candidate.key] ?? 0) > (scores[best.key] ?? 0) ? candidate : best
  ), quiz.results[0]);

  return { result, keywords: keywords.slice(0, 4) };
}
