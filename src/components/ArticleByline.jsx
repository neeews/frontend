import { Link } from 'react-router-dom'
import { timeAgo } from '../utils/time'
import { isAiCategory } from '../constants/desks'

const categoryPath = category =>
  isAiCategory(category) ? '/ai/news' : `/category/${encodeURIComponent(category)}`

// 기사 메타 한 줄: 카테고리 · 출처 · 시간.
// linkCategory 면 카테고리를 눌러 그 카테고리 목록으로 갈 수 있다 (AI/개발은 AI 데스크의 기사 목록).
// AI/개발 기사는 어느 화면에서든 AI 데스크 색으로 표시된다.
export default function ArticleByline({ article, linkCategory = false, hideCategory = false }) {
  const { category, source, publishedAt } = article
  const labelClass = `cat-label${isAiCategory(category) ? ' cat-label--ai' : ''}`
  return (
    <div className="article-byline">
      {category && !hideCategory && (
        linkCategory
          ? <Link to={categoryPath(category)} className={labelClass}>{category}</Link>
          : <span className={labelClass}>{category}</span>
      )}
      {source && <span className="article-source">{source}</span>}
      <span className="article-time">{timeAgo(publishedAt)}</span>
    </div>
  )
}
