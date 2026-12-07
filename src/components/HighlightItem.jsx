import { Link } from 'react-router-dom'
import ArticleByline from './ArticleByline'
import '../styles/highlight.css'

// 오늘의 기사·요즘 중요한 기사 한 건. 제목만 훑어도 되고, 펼치면 왜 중요한지와 배경까지 읽을 수 있다.
// 요약·설명은 서버가 매시간 채우므로 막 올라온 기사에는 없을 수 있다.
export default function HighlightItem({ article, rank, read, lead = false }) {
  const { id, title, summary, whyImportant, background, sourceCount } = article
  return (
    <article className={`story highlight${lead ? ' highlight--lead' : ''}`}>
      <span className={`rank-num ${lead ? 'rank-num--top' : 'rank-num--sm'}`}>
        {rank}<span className="sr-only">번째</span>
      </span>
      <div className="highlight-body">
        <h3 className="highlight-title">
          <Link to={`/articles/${id}`} className={`story-link${read ? ' title-read' : ''}`}>{title}</Link>
        </h3>
        {summary && <p className="highlight-summary">{summary}</p>}
        <div className="highlight-meta">
          <ArticleByline article={article} linkCategory />
          {sourceCount > 1 && <span className="highlight-sources">{sourceCount}개 매체 보도</span>}
        </div>
        {(whyImportant || background) && (
          <details className="highlight-more">
            <summary>왜 중요할까요?</summary>
            {whyImportant && <p>{whyImportant}</p>}
            {background && <p><strong>배경</strong> {background}</p>}
            <p className="highlight-ai-note">AI가 정리한 설명이라 틀릴 수 있어요.</p>
          </details>
        )}
      </div>
    </article>
  )
}
