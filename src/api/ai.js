import { authRequest as request } from './client'
import { AI_CATEGORY } from '../constants/desks'
import { articlesApi } from './articles'

// AI 데스크 API. /models, /papers, /stack-updates 는 로그인 없이 열려 있다 (SecurityConfig permitAll).

// 백엔드는 미래 기간을 400으로 거절하는데 '오늘'을 서울 날짜로 본다(PaperService.rejectFuture).
// 브라우저 현지 날짜로 계산하면 서울보다 빠른 시간대에서 다음 주·달을 요청해 400이 나므로 서울 날짜를 쓴다.
export function seoulToday() {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })
    .format(new Date()).split('-').map(Number)
  return new Date(y, m - 1, d)
}

// ISO 주차 'YYYY-Www'. /papers/weekly 는 week 파라미터가 필수다.
export function isoWeek(date = seoulToday()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7 // 월=1 … 일=7
  d.setUTCDate(d.getUTCDate() + 4 - day) // 그 주의 목요일로 옮기면 연도가 ISO 연도가 된다
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

// 'YYYY-MM'. /papers/monthly 는 month 파라미터가 필수다.
export function yearMonth(date = seoulToday()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export const PAPER_PERIODS = [
  { key: 'top', label: '지금 추천' },   // /papers/daily (date 없음) = 최근 이틀 추천순, 한 페이지뿐
  { key: 'latest', label: '최신' },     // /papers
  { key: 'week', label: '이번 주' },    // /papers/weekly?week=
  { key: 'month', label: '이번 달' },   // /papers/monthly?month=
]

export const aiApi = {
  // { models, total, page } — 좋아요 기준(기본 100)을 넘은 출시작만, 출시일 최신순, 20개씩
  getReleases: (page = 1) => request(`/models/releases?page=${page}`),
  // [ModelResponse] — HF 트렌딩 상위 10개 (summary 없음)
  getTrending: () => request('/models/trending').then(d => d?.models ?? []),
  // { papers, page, hasNext }
  // value: 'week'·'month' 의 기간 값. 화면이 한 번 정해 넘겨야 '더 보기' 도중 자정을 넘겨도 같은 기간을 이어 받는다.
  getPapers: (period = 'top', page = 1, value) => {
    if (period === 'top') return request('/papers/daily')
    if (period === 'week') return request(`/papers/weekly?week=${value ?? isoWeek()}&page=${page}`)
    if (period === 'month') return request(`/papers/monthly?month=${value ?? yearMonth()}&page=${page}`)
    return request(`/papers?page=${page}`)
  },
  // [StackUpdateResponse] — type: undefined(전체) | 'RELEASE' | 'ADVISORY', 최신순
  getStackUpdates: (type) =>
    request(type ? `/stack-updates?type=${type}` : '/stack-updates').then(d => d?.updates ?? []),
  // { articles, total, page } — AI/개발 카테고리 기사, 21개씩
  getArticles: (sort = 'latest', page = 1) => articlesApi.getByCategory(AI_CATEGORY, sort, page),
}
