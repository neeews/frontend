import { isAiCategory } from '../../constants/desks'

// 마이페이지 목록(북마크 · 읽은 기사)의 데스크 거르기. 'all' | 'news' | 'ai'
export const DESK_FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'news', label: '뉴스' },
  { key: 'ai', label: 'AI' },
]

export const deskOf = article => (isAiCategory(article?.category) ? 'ai' : 'news')

export const filterByDesk = (articles, desk) =>
  desk === 'all' ? articles : articles.filter(a => deskOf(a) === desk)

export function countByDesk(articles) {
  const ai = articles.filter(a => deskOf(a) === 'ai').length
  return { all: articles.length, news: articles.length - ai, ai }
}
