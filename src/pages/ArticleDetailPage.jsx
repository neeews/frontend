import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useBookmark } from '../hooks/useBookmark'
import { useReadArticles } from '../hooks/useReadArticles'
import { DESK_CLASS, isAiCategory } from '../constants/desks'
import { wasBookmarked, wasRead } from '../utils/articles'
import { EXTERNAL } from '../utils/aiFormat'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import ArticleByline from '../components/ArticleByline'
import '../styles/article.css'

const NOT_FOUND = '이 기사를 찾을 수 없어요. 삭제되었거나 주소가 잘못되었을 수 있어요.'
const LOAD_FAILED = '기사를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'

// 블로그형 매체(GeekNews·Hugging Face 등)는 본문이 목록·소제목 HTML로 와서 문단 끝으로 보는 태그를 넓혔다
const BLOCK_END = /<\/(p|div|li|h[1-6]|blockquote|pre|tr|figure|figcaption|section|ul|ol|table)>/gi

function parseContent(raw) {
  if (!raw) return []
  const withBreaks = raw
    .replace(BLOCK_END, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
  const stripped = withBreaks.replace(/<[^>]*>/g, '')
  // 태그는 이미 지웠고, textarea 안은 글자로만 해석돼(스크립트·이미지 실행 없음) &amp; 같은 엔티티만 풀린다.
  // 결과는 React 가 텍스트로 그린다.
  const ta = document.createElement('textarea')
  ta.innerHTML = stripped
  return ta.value.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
}

// '2026-11-04T16:32:44'(KST, 타임존 없음) → '2026.11.04 16:32'. Date 로 바꾸지 않아 보는 사람의 시간대와 상관없다.
function formatDateTime(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso ?? '')
  return m ? `${m[1]}.${m[2]}.${m[3]} ${m[4]}:${m[5]}` : ''
}

// 해외 AI 매체 글은 영문으로 온다. 한글이 없으면 영문으로 표시해 읽어 주기·줄바꿈을 맞춘다.
const looksEnglish = text => Boolean(text) && /[A-Za-z]/.test(text) && !/[ㄱ-ㆎ가-힣]/.test(text)

const isNotFoundError = err => /찾을 수 없/.test(err?.message ?? '')

const deskOfArticle = a => (isAiCategory(a?.category) ? 'ai' : 'news')

export default function ArticleDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isRead, markRead } = useReadArticles()

  const validId = /^\d+$/.test(id ?? '')
  // 실패 후 '다시 시도'를 누르면 1 올라가 같은 기사를 다시 불러온다
  const [attempt, setAttempt] = useState(0)
  // { key, article, related, error } — 어느 기사(id·시도)의 응답인지 함께 담아 로딩 상태를 렌더 중에 파생한다
  const [data, setData] = useState({ key: null, article: null, related: [], error: '' })
  const [brokenImage, setBrokenImage] = useState(null)

  const requestKey = `${id}#${attempt}`
  const loaded = data.key === requestKey
  const isLoading = validId && !loaded
  const article = loaded ? data.article : null
  const related = loaded ? data.related : []
  const error = !validId ? NOT_FOUND : (loaded ? data.error : '')

  const { isBookmarked, toggle: toggleBookmark, loading: bookmarkLoading } = useBookmark(
    id,
    // 백엔드는 isBookmarked 를 "bookmarked" 키로 내려준다
    wasBookmarked(article)
  )

  useEffect(() => {
    if (!/^\d+$/.test(id ?? '')) return
    const key = `${id}#${attempt}`
    // 관련 기사를 빠르게 옮겨 다닐 때 늦게 도착한 이전 기사 응답이 덮어쓰지 않도록
    let cancelled = false
    articlesApi.getById(id)
      .then(res => {
        if (cancelled) return
        const next = res?.article ?? null
        setData({ key, article: next, related: res?.related ?? [], error: next ? '' : NOT_FOUND })
        if (next) markRead(Number(id))
      })
      .catch(err => {
        if (!cancelled) setData({ key, article: null, related: [], error: isNotFoundError(err) ? NOT_FOUND : LOAD_FAILED })
      })
    return () => { cancelled = true }
  }, [id, attempt, markRead])

  const paragraphs = useMemo(
    () => parseContent(article?.content ?? article?.summary ?? ''),
    [article]
  )

  // 기사를 받기 전에는 들어온 화면이 넘겨 준 데스크로 헤더를 먼저 맞춘다 (받은 뒤 헤더가 바뀌어 깜빡이지 않게)
  const desk = article ? deskOfArticle(article) : (location.state?.desk === 'ai' ? 'ai' : 'news')
  const isAi = desk === 'ai'

  const goBack = () => {
    // 기사 주소로 바로 들어왔으면 돌아갈 곳이 없으니 데스크 첫 화면으로 보낸다
    if (location.key === 'default') navigate(isAi ? '/ai' : '/')
    else navigate(-1)
  }

  const header = isAi
    ? <SiteHeader desk="ai" activeSection="news" />
    : (
      <SiteHeader
        activeCategory={article?.category}
        onSelectCategory={cat => navigate(cat === '전체' ? '/' : `/category/${encodeURIComponent(cat)}`)}
      />
    )

  const pageClass = `article-page ${DESK_CLASS[desk]}`

  if (isLoading) {
    return (
      <div className={pageClass}>
        {header}
        <div className="page-loading" role="status">불러오는 중...</div>
        <SiteFooter />
      </div>
    )
  }

  if (error || !article) {
    const failed = error === LOAD_FAILED
    return (
      <div className={pageClass}>
        {header}
        <div className="page-error article-error" role="alert">
          <p className="article-error-text">{error || NOT_FOUND}</p>
          <div className="article-error-actions">
            {failed && (
              <button type="button" className="btn" onClick={() => setAttempt(n => n + 1)}>다시 시도</button>
            )}
            <button type="button" className="btn btn--line" onClick={goBack}>뒤로 가기</button>
            <Link className="btn btn--line" to={isAi ? '/ai' : '/'}>{isAi ? 'AI 홈으로' : '뉴스 홈으로'}</Link>
          </div>
        </div>
        <SiteFooter />
      </div>
    )
  }

  const english = looksEnglish(article.title)
  const dateline = formatDateTime(article.publishedAt)
  const imageSrc = article.imageUrl && article.imageUrl !== brokenImage
    ? (/\/api\/images\//.test(article.imageUrl)
      ? article.imageUrl
      : `/api/images/proxy?url=${encodeURIComponent(article.imageUrl)}&w=800`)
    : null

  // 다 읽은 뒤 같은 데스크의 다른 기사로 이어 준다
  const more = isAi
    ? { to: '/ai/news', label: 'AI 기사 더 보기' }
    : article.category
      ? { to: `/category/${encodeURIComponent(article.category)}`, label: `${article.category} 기사 더 보기` }
      : null

  const moreLink = more && (
    <Link className="btn btn--line btn--block article-more" to={more.to}>
      {more.label}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  )

  return (
    <div className={pageClass}>
      {header}

      <main className="article-main">
        <article className="article-container">
          <button type="button" className="back-btn" onClick={goBack}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            뒤로
          </button>

          <header className="article-head">
            <ArticleByline article={article} linkCategory />
            <h1 className="article-title" lang={english ? 'en' : undefined}>{article.title}</h1>
            {dateline && (
              <p className="article-dateline">
                입력 <time dateTime={article.publishedAt}>{dateline}</time>
              </p>
            )}
          </header>

          {imageSrc && (
            <img
              src={imageSrc}
              alt=""
              className="article-hero-img"
              decoding="async"
              onError={() => setBrokenImage(article.imageUrl)}
            />
          )}

          {paragraphs.length > 0 ? (
            <div className="article-body" lang={english ? 'en' : undefined}>
              {paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="article-body-empty">
              본문을 가져오지 못한 기사예요.{article.articleUrl ? ' 아래 원문 보기에서 읽어 주세요.' : ''}
            </p>
          )}

          <div className="article-actions">
            <button
              type="button"
              className={`btn${isBookmarked ? '' : ' btn--line'}`}
              onClick={toggleBookmark}
              disabled={bookmarkLoading}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M19 21l-7-5-7 5V3h14z" />
              </svg>
              {isBookmarked ? '북마크 취소' : '북마크'}
            </button>
            {article.articleUrl && (
              <a className="btn btn--line article-source-btn" href={article.articleUrl} {...EXTERNAL}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">
                  <path d="M18 13v8H3V6h8" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
                <span className="article-source-btn-text">
                  {article.source ? `${article.source}에서 원문 보기` : '원문 보기'}
                </span>
                <span className="sr-only">(새 창)</span>
              </a>
            )}
          </div>

          {related.length === 0 && moreLink && <div className="article-more-solo">{moreLink}</div>}
        </article>

        {related.length > 0 && (
          <section className="related-section" aria-labelledby="related-title">
            <h2 className="related-heading" id="related-title">관련 기사</h2>
            <div className="related-list">
              {related.map(a => (
                <article key={a.id} className="story related-item">
                  <h3 className="related-title" lang={looksEnglish(a.title) ? 'en' : undefined}>
                    <Link
                      to={`/articles/${a.id}`}
                      state={{ desk: deskOfArticle(a) }}
                      className={`story-link${wasRead(a, isRead) ? ' title-read' : ''}`}
                    >
                      {a.title}
                    </Link>
                  </h3>
                  <ArticleByline article={a} linkCategory />
                </article>
              ))}
            </div>
            {moreLink}
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
