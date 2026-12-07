import { authRequest as request } from './client'

// 검색 한 페이지에 받는 기사 수. 백엔드 /search 의 limit 파라미터로 그대로 넘어간다.
export const SEARCH_PAGE_SIZE = 10

const toList = (data, key) => (Array.isArray(data) ? data : (data?.[key] ?? []))

export const articlesApi = {
  getBreaking: () => request('/articles/breaking').then(d => toList(d, 'articles')),
  getLatest: () => request('/articles/latest').then(d => toList(d, 'articles')),
  // 최근 24시간 동안 여러 매체가 다룬 일 7건, 최근 7일 20건. 같은 일은 한 번만, 보도한 매체가 많은 순이다. AI/개발은 없다.
  // [{ id, title, summary, whyImportant, background, category, source, publishedAt, sourceCount, read }] — summary·설명은 null 일 수 있다
  getToday: () => request('/articles/today').then(d => toList(d, 'articles')),
  getRecent: () => request('/articles/recent').then(d => toList(d, 'articles')),
  // 주제마다 주요 기사 5건. 오늘의 기사에 나온 일은 빠져 있다. [{ category, title, articles }]
  getHeadlines: () => request('/articles/headlines').then(d => d?.sections ?? []),
  // returns { articles, total, page }
  getByCategory: (category, sort = 'latest', page = 1) =>
    category && category !== '전체'
      ? request(`/articles?category=${encodeURIComponent(category)}&sort=${sort}&page=${page}`)
      : request(`/articles?sort=${sort}&page=${page}`),
  // returns { article, related }
  getById: (id) => request(`/articles/${id}`),
  // returns { total, articles }
  search: (q, { categories = [], sources = [] } = {}, page = 1) => {
    const params = new URLSearchParams({ q, page, limit: SEARCH_PAGE_SIZE })
    categories.forEach(c => params.append('categories', c))
    sources.forEach(s => params.append('sources', s))
    return request(`/search?${params.toString()}`)
  },
  addBookmark: (id) => request(`/articles/${id}/bookmark`, { method: 'POST' }),
  removeBookmark: (id) => request(`/articles/${id}/bookmark`, { method: 'DELETE' }),
  getMyBookmarks: () => request('/users/me/bookmarks').then(d => toList(d, 'articles')),
  getSearchHistory: () => request('/users/me/search-history').then(d => d?.history ?? []),
  clearSearchHistory: () => request('/users/me/search-history', { method: 'DELETE' }),
  getMe: () => request('/auth/me'),
  // 토큰이 아직 유효한지만 확인한다. 응답 본문은 쓰지 않는다.
  // 만료됐으면 request() 가 재발급을 시도하고, 그것도 실패하면 auth:logout 을 쏜다.
  // /auth/me 는 permitAll 이라 토큰 없이도 500 이 떠서 검증에 쓸 수 없다.
  validateSession: () => request('/users/me/search-history'),
  deleteMe: () => request('/users/me', { method: 'DELETE' }),

  // ── 내 정보 ──
  // UserResponse { id, name, email, role, createdAt, briefingSubscribed }.
  // 로그인 때 저장한 user 는 구독 상태가 바뀌어도 갱신되지 않으므로, 구독 상태는 늘 여기서 새로 읽는다.
  getProfile: () => request('/users/me'),
  // 아침 브리핑 메일 구독. 응답 { subscribed } 가 실제로 저장된 값이다.
  updateBriefing: (subscribed) =>
    request('/users/me/briefing', { method: 'PUT', body: JSON.stringify({ subscribed }) })
      .then(d => Boolean(d?.subscribed)),

  // ── 읽은 기사 기록 (서버) ──
  // 마지막으로 읽은 순서로 최근 50건. 항목은 ArticleResponse 이고 read 는 늘 true 다 (읽은 시각은 내려오지 않는다).
  getReadHistory: () => request('/users/me/history').then(d => toList(d, 'articles')),
  removeReadHistory: (id) => request(`/users/me/history/${id}`, { method: 'DELETE' }),
  clearReadHistory: () => request('/users/me/history', { method: 'DELETE' }),
  submitSuggestion: (title, content) =>
    request('/suggestions', { method: 'POST', body: JSON.stringify({ title, content }) }),
}
