import { EXTERNAL, formatCount, formatShortDate } from '../../utils/aiFormat'
import { arxivUrl } from './format'
import ExternalMark from './ExternalMark'

// 논문 한 편. 행 전체가 Hugging Face 논문 페이지로 가고, arXiv id 는 원문(arXiv)으로 따로 간다.
// variant: 'card'(AI 홈 2열 격자) | 'row'(논문 화면 목록 — 추천 수가 순위 숫자 자리에 크게 온다)
// 제목·요약은 영문이라 lang="en" 을 단다 (스크린 리더 발음, 줄바꿈 규칙).
export default function PaperItem({ paper, variant = 'row', level = 2 }) {
  const Heading = level === 3 ? 'h3' : 'h2'
  const featured = formatShortDate(paper.featuredAt)
  const published = formatShortDate(paper.publishedAt)
  const arxiv = arxivUrl(paper.id)

  const votes = (
    <p className={variant === 'card' ? 'ai-vote' : 'ai-vote ai-vote--lg'}>
      <span className="ai-vote-mark" aria-hidden="true">▲</span>
      <span className="sr-only">추천 </span>
      <span className="ai-vote-num">{formatCount(paper.upvotes)}</span>
    </p>
  )

  const body = (
    <>
      <Heading className="ai-paper-title">
        <a className="story-link" href={paper.url} {...EXTERNAL}>
          <span lang="en">{paper.title}</span><ExternalMark />
        </a>
      </Heading>
      {paper.summary && <p className="ai-paper-summary" lang="en">{paper.summary}</p>}
      <p className="ai-meta">
        {arxiv
          ? (
            <a className="ai-meta-link ai-mono" href={arxiv} {...EXTERNAL}>
              arXiv:{paper.id}<ExternalMark />
            </a>
          )
          : paper.id && <span className="ai-mono">{paper.id}</span>}
        {featured && <span><span className="ai-mono">{featured}</span> 소개</span>}
        {published && published !== featured && <span><span className="ai-mono">{published}</span> 공개</span>}
      </p>
    </>
  )

  if (variant === 'card') {
    return (
      <article className="story ai-paper">
        {votes}
        {body}
      </article>
    )
  }

  return (
    <article className="story ai-prow">
      {votes}
      <div className="ai-prow-body">{body}</div>
    </article>
  )
}
