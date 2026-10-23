import { authRequest as request } from './client'

// 검색 한 페이지에 받는 기사 수. 백엔드 /search 의 limit 파라미터로 그대로 넘어간다.
export const SEARCH_PAGE_SIZE = 10

const toList = (data, key) => (Array.isArray(data) ? data : (data?.[key] ?? []))

export const articlesApi = {
  getBreaking: () => request('/articles/breaking').then(d => toList(d, 'articles')),
  getHot: (category) =>
    category && category !== '전체'
      ? request(`/articles?category=${encodeURIComponent(category)}&sort=popular`).then(d => toList(d, 'articles'))
      : request('/articles/hot').then(d => toList(d, 'articles')),
  getLatest: () => request('/articles/latest').then(d => toList(d, 'articles')),
  // 두 곳 이상 매체가 다룬 사건만, 보도량 순으로, 최대 20건 온다
  // (summary에 aiSummary가 그대로 담겨 오고, 오늘 치가 5건 미만이면 백엔드가 어제 치로 채운다)
  getTodaySummaries: () => request('/articles/today').then(d => toList(d, 'articles')),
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
  submitSuggestion: (title, content) =>
    request('/suggestions', { method: 'POST', body: JSON.stringify({ title, content }) }),
}
