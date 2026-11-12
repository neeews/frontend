import { isAiCategory } from '../constants/desks'

// 뉴스 데스크용: AI/개발 기사를 뺀다.
export const withoutAi = (articles = []) => articles.filter(a => !isAiCategory(a?.category))

// 백엔드 DTO의 boolean isRead 필드는 Jackson이 getter(isRead())를 따라 "read"로 직렬화한다.
// (기사 상세의 isBookmarked 도 "bookmarked"로 온다.) 예전 이름도 같이 본다.
export const wasRead = (article, isReadLocally) =>
  Boolean(article?.read || article?.isRead || isReadLocally?.(article?.id))

export const wasBookmarked = article => Boolean(article?.bookmarked ?? article?.isBookmarked)

// 중복 id를 빼고 앞에서부터 limit 건만 남긴다.
export function uniqueById(articles, limit = Infinity) {
  const seen = new Set()
  const out = []
  for (const a of articles) {
    if (!a || seen.has(a.id)) continue
    seen.add(a.id)
    out.push(a)
    if (out.length >= limit) break
  }
  return out
}
