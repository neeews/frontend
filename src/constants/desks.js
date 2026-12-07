// 사이트를 두 데스크로 나눈다.
// - 뉴스: 언론사 RSS로 모은 일반 뉴스 (정치~IT/과학)
// - AI: 'AI/개발' 카테고리 기사 + Hugging Face 모델·논문 + 개발 스택 소식
// 백엔드는 'AI/개발' 기사를 일반 피드(속보·최신·핫)에도 섞어 내려주므로, 뉴스 데스크에서는 프론트가 걸러 낸다.

export const AI_CATEGORY = 'AI/개발'

// 뉴스 데스크 카테고리 (헤더 순서). '전체'는 AI/개발을 뺀 전체다.
export const NEWS_CATEGORIES = ['전체', '정치', '경제', '사회', '연예/문화', '스포츠', '세계', 'IT/과학']

export const categoryPath = category => `/category/${encodeURIComponent(category)}`

// 헤더 메뉴: 오늘(첫 화면) · 요즘(최근 7일) · 주제별 전체 기사
export const NEWS_MENU = [
  { key: '오늘', label: '오늘', to: '/' },
  { key: '요즘', label: '요즘', to: '/recent' },
  ...NEWS_CATEGORIES.filter(c => c !== '전체').map(c => ({ key: c, label: c, to: categoryPath(c) })),
  { key: '전체', label: '전체 기사', to: categoryPath('전체') },
]

// AI 데스크 하위 메뉴
export const AI_SECTIONS = [
  { key: 'home', label: '전체', to: '/ai' },
  { key: 'news', label: 'AI 기사', to: '/ai/news' },
  { key: 'models', label: '새 모델', to: '/ai/models' },
  { key: 'papers', label: '논문', to: '/ai/papers' },
  { key: 'stack', label: '개발 스택', to: '/ai/stack' },
]

// 백엔드 NewsSource.displayName 기준으로 지금 수집하는 매체
export const NEWS_SOURCES = [
  '연합뉴스', '한겨레', '경향신문', '조선일보', '동아일보', 'SBS',
  '한국경제', '전자신문', 'ZDnet코리아', '아이뉴스24', '바이라인네트워크',
]
export const AI_SOURCES = ['AI타임스', 'GeekNews', 'OpenAI', 'Hugging Face', 'Google DeepMind', 'Google AI']

export const isAiCategory = category => category === AI_CATEGORY

export const DESK_CLASS = { news: 'desk-news', ai: 'desk-ai' }
