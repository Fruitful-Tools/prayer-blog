export const site = {
  title: '禱告書',
  description: '禱告不是一件事情，是生而為人的一種內在本質。',
  origin: 'https://prayer.fruitful-tools.com',
  language: 'zh-TW',
  repository: 'https://github.com/Fruitful-Tools/prayer-blog',
  banner: '/static/images/twitter-card.png',
};

export const navigation = [
  { title: '首頁', href: '/' },
  { title: '禱告', href: '/prayer' },
  { title: '標籤', href: '/tags' },
  { title: '計畫', href: '/projects' },
  { title: '關於作者', href: '/about' },
];

export const series = {
  'luke-prayer': {
    title: '靈命塑造的禱告：路加福音的五個禱告',
    description:
      '路加福音中圍繞著耶穌誕生的五個禱告，幫助我們塑造一個全天禱告的節奏。',
    image: '/static/images/projects/day-of-prayer.png',
    href: '/prayer/luke-prayer/intro',
  },
  'for-children': {
    title: '為孩子禱告',
    description: '為你的孩子禱告',
    image: '/static/images/projects/children.png',
    href: '/tags/child',
  },
  'for-wife': {
    title: '為妻子禱告',
    description: '為你的妻子禱告',
    image: '/static/images/projects/wife.png',
    href: '/tags/wife',
  },
  'for-husband': {
    title: '為丈夫禱告',
    description: '為你的丈夫禱告',
    image: '/static/images/projects/husband.png',
    href: '/tags/husband',
  },
  'for-family': {
    title: '為家人禱告',
    description: '為你的家人禱告',
    image: '/static/images/projects/family.png',
    href: '/tags/family',
  },
};
