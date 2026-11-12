// 백엔드 rss/domain/NewsSource enum 과 같은 목록. 관리자 '수집 관리'에서 매체별로 수집·재크롤링할 때 쓴다.
// key 는 /rss/sync/{source}, /rss/recrawl/{source} 에 그대로 넣는 enum 이름이다.
// deprecated: 백엔드가 더 이상 자동 수집하지 않는 피드 (RssFetchService.DEPRECATED_SOURCES).
//   기존 기사는 남아 있어 재크롤링은 의미가 있지만, 수집은 피드가 멈춰 있어 0건이 나온다.
export const NEWS_SOURCE_LIST = [
  { key: 'YONHAP', name: '연합뉴스', category: '종합', deprecated: true },
  { key: 'DONGA', name: '동아일보', category: '종합', deprecated: true },
  { key: 'KHAN', name: '경향신문', category: '종합', deprecated: true },

  { key: 'YONHAP_POLITICS', name: '연합뉴스', category: '정치' },
  { key: 'HANI_POLITICS', name: '한겨레', category: '정치' },
  { key: 'KHAN_POLITICS', name: '경향신문', category: '정치' },
  { key: 'CHOSUN_POLITICS', name: '조선일보', category: '정치' },
  { key: 'DONGA_POLITICS', name: '동아일보', category: '정치' },
  { key: 'SBS_POLITICS', name: 'SBS', category: '정치' },

  { key: 'YONHAP_ECONOMY', name: '연합뉴스', category: '경제' },
  { key: 'HANKYUNG', name: '한국경제', category: '경제', deprecated: true },
  { key: 'KHAN_ECONOMY', name: '경향신문', category: '경제' },
  { key: 'CHOSUN_ECONOMY', name: '조선일보', category: '경제' },
  { key: 'DONGA_ECONOMY', name: '동아일보', category: '경제' },
  { key: 'SBS_ECONOMY', name: 'SBS', category: '경제' },

  { key: 'YONHAP_SOCIETY', name: '연합뉴스', category: '사회' },
  { key: 'HANI_SOCIETY', name: '한겨레', category: '사회' },
  { key: 'KHAN_SOCIETY', name: '경향신문', category: '사회' },
  { key: 'CHOSUN_SOCIETY', name: '조선일보', category: '사회' },
  { key: 'DONGA_SOCIETY', name: '동아일보', category: '사회' },

  { key: 'YONHAP_ENTERTAINMENT', name: '연합뉴스', category: '연예/문화' },
  { key: 'YONHAP_CULTURE', name: '연합뉴스', category: '연예/문화' },
  { key: 'KHAN_CULTURE', name: '경향신문', category: '연예/문화' },

  { key: 'YONHAP_SPORTS', name: '연합뉴스', category: '스포츠' },
  { key: 'HANI_SPORTS', name: '한겨레', category: '스포츠' },
  { key: 'KHAN_SPORTS', name: '경향신문', category: '스포츠' },
  { key: 'CHOSUN_SPORTS', name: '조선일보', category: '스포츠' },

  { key: 'YONHAP_WORLD', name: '연합뉴스', category: '세계' },
  { key: 'HANI_WORLD', name: '한겨레', category: '세계' },
  { key: 'KHAN_WORLD', name: '경향신문', category: '세계' },
  { key: 'CHOSUN_WORLD', name: '조선일보', category: '세계' },
  { key: 'DONGA_WORLD', name: '동아일보', category: '세계' },

  { key: 'ETNEWS', name: '전자신문', category: 'IT/과학' },
  { key: 'ZDNET_KOREA', name: 'ZDnet코리아', category: 'IT/과학' },
  { key: 'YONHAP_IT', name: '연합뉴스', category: 'IT/과학', deprecated: true },
  { key: 'HANI_SCIENCE', name: '한겨레', category: 'IT/과학' },
  { key: 'INEWS24_IT', name: '아이뉴스24', category: 'IT/과학' },
  { key: 'DONGA_SCIENCE', name: '동아일보', category: 'IT/과학' },
  { key: 'BYLINE', name: '바이라인네트워크', category: 'IT/과학' },
  { key: 'KHAN_IT', name: '경향신문', category: 'IT/과학', deprecated: true },

  { key: 'AITIMES', name: 'AI타임스', category: 'AI/개발' },
  { key: 'GEEKNEWS', name: 'GeekNews', category: 'AI/개발' },
  { key: 'OPENAI', name: 'OpenAI', category: 'AI/개발' },
  { key: 'HUGGINGFACE', name: 'Hugging Face', category: 'AI/개발' },
  { key: 'GOOGLE_DEEPMIND', name: 'Google DeepMind', category: 'AI/개발' },
  { key: 'GOOGLE_AI', name: 'Google AI', category: 'AI/개발' },
]

// 백엔드 RssFetchService 의 수치 (화면 안내 문구용)
export const RSS_RULES = {
  autoFetchMinutes: 10,      // app.rss.fetch-interval-ms 기본 600000
  maxEntryAgeDays: 7,        // 7일보다 오래된 항목은 수집하지 않는다
  recrawlWindowDays: 7,      // 재크롤링 대상: 최근 7일
  recrawlMinBodyLength: 500, // 본문이 500자 미만인 기사
  recrawlMaxPerRun: 200,     // 한 번에 최대 200건
}
