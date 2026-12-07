import { useState, useEffect } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useAuth } from '../context/AuthContext'
import { useReadArticles } from '../hooks/useReadArticles'
import { NEWS_CATEGORIES, categoryPath } from '../constants/desks'
import { withoutAi, wasRead, uniqueById } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import ArticleByline from '../components/ArticleByline'
import HighlightItem from '../components/HighlightItem'
import '../styles/main.css'

const TICKER_DURATION = 60 // .ticker-content 애니메이션 duration(초)과 동일하게 유지
let tickerStartedAt = null // 모듈 스코프: 기사 상세로 이동했다 돌아와도 흘러간 시간을 유지

const TICKER_COUNT = 10
const LATEST_COUNT = 9
const BLOCK_COUNT = 5
const PAGE_SIZE = 21 // /articles 한 페이지 기사 수
// AI 기사가 몰려 들어와 첫 페이지가 거의 AI여도 최신 뉴스 9건을 채우도록 몇 페이지까지 더 본다
const LATEST_MAX_PAGES = 3

// 뉴스 데스크 분야 ('전체' 제외, 헤더 순서)
const NEWS_FIELDS = NEWS_CATEGORIES.filter(c => c !== '전체')

function loadInterests() {
  try {
    const saved = JSON.parse(localStorage.getItem('interestCategories') || '[]')
    // 고른 순서는 지키되, 예전 값이나 AI/개발이 섞여 있어도 뉴스 데스크 분야만 남긴다
    return Array.isArray(saved) ? [...new Set(saved)].filter(c => NEWS_FIELDS.includes(c)) : []
  } catch {
    return []
  }
}

async function loadNewsLatest() {
  let list = []
  for (let page = 1; page <= LATEST_MAX_PAGES; page++) {
    let raw
    try {
      raw = (await articlesApi.getByCategory('전체', 'latest', page))?.articles ?? []
    } catch (e) {
      if (page === 1) throw e
      break // 첫 페이지라도 받았으면 그만큼만 보여준다
    }
    list = uniqueById([...list, ...withoutAi(raw)])
    if (list.length >= LATEST_COUNT || raw.length < PAGE_SIZE) break
  }
  return list.slice(0, LATEST_COUNT)
}

export default function MainPage() {
  const { isLoggedIn } = useAuth()
  const { isRead } = useReadArticles()

  const [searchParams] = useSearchParams()

  // null = 불러오는 중 / { articles, failed }
  const [today, setToday] = useState(null)
  // null = 불러오는 중 / { ticker, latest } — latest 가 null 이면 최신 뉴스를 못 받은 것
  const [feed, setFeed] = useState(null)
  // { key, blocks } — key 는 어떤 분야 목록으로 받은 결과인지
  const [blocksData, setBlocksData] = useState({ key: null, blocks: [] })
  const [interests] = useState(loadInterests)
  const [tickerDelay] = useState(() => {
    if (tickerStartedAt === null) tickerStartedAt = Date.now()
    const elapsed = ((Date.now() - tickerStartedAt) / 1000) % TICKER_DURATION
    return -elapsed
  })

  // 속보 티커 + 최신 뉴스
  useEffect(() => {
    let cancelled = false
    Promise.all([
      articlesApi.getBreaking().then(withoutAi).catch(() => null),
      loadNewsLatest().catch(() => null),
    ]).then(([breaking, latest]) => {
      if (cancelled) return
      // AI 기사를 빼서 속보가 모자라면 최신 뉴스로 채운다 (둘 다 발행 시각 최신순이라 순서가 어긋나지 않는다)
      setFeed({ ticker: uniqueById([...(breaking ?? []), ...(latest ?? [])], TICKER_COUNT), latest })
    })
    return () => { cancelled = true }
  }, [])

  // 오늘의 기사
  useEffect(() => {
    let cancelled = false
    articlesApi.getToday()
      .then(articles => { if (!cancelled) setToday({ articles, failed: false }) })
      .catch(() => { if (!cancelled) setToday({ articles: [], failed: true }) })
    return () => { cancelled = true }
  }, [])

  // 분야별 블록 — 로그인 + 관심 분야가 있으면 관심 분야만(고른 순서대로), 아니면 뉴스 데스크 전 분야
  const blockCategories = isLoggedIn && interests.length > 0 ? interests : NEWS_FIELDS
  const blockKey = blockCategories.join(',')

  useEffect(() => {
    let cancelled = false
    const wanted = blockKey.split(',')
    articlesApi.getHeadlines()
      .catch(() => null)
      .then(sections => {
        const byCategory = new Map((sections ?? []).map(s => [s.category, s.articles]))
        // 주요 기사를 못 고른 분야는 그 분야 최신 기사로 채운다.
        const missing = wanted.filter(c => !byCategory.get(c)?.length)
        return Promise.all(missing.map(c =>
          articlesApi.getByCategory(c, 'latest', 1)
            .then(d => withoutAi(d?.articles ?? []))
            .catch(() => null)
        )).then(lists => {
          missing.forEach((c, i) => byCategory.set(c, lists[i]))
          return wanted.map(c => ({ category: c, articles: byCategory.get(c)?.slice(0, BLOCK_COUNT) ?? null }))
        })
      })
      .then(blocks => { if (!cancelled) setBlocksData({ key: blockKey, blocks }) })
    return () => { cancelled = true }
  }, [blockKey])

  // 예전 주소(/?category=정치)로 들어오면 그 주제의 전체 기사로 보낸다
  const oldCategory = searchParams.get('category')
  if (oldCategory && oldCategory !== '전체') return <Navigate to={categoryPath(oldCategory)} replace />

  const readClass = a => (wasRead(a, isRead) ? ' title-read' : '')

  const tickerItems = feed?.ticker ?? []
  const latestArticles = feed?.latest ?? []

  const blocksLoading = blocksData.key !== blockKey
  const blocks = blocksLoading
    ? blockCategories.map(category => ({ category, articles: undefined }))
    : blocksData.blocks

  return (
    <div className="main-page desk-news">
      <SiteHeader activeCategory="오늘" />

      {/* Breaking ticker */}
      <div className="ticker-bar">
        <div className="ticker-inner">
          <span className="ticker-label">속보</span>
          <div className="ticker-track">
            <div
              className={`ticker-content${tickerItems.length > 0 ? '' : ' is-static'}`}
              key={tickerItems.map(a => a.id).join(',') || 'empty'}
              style={{ animationDelay: `${tickerDelay}s` }}
            >
              {tickerItems.length > 0 ? (
                // 흐르는 글자라 키보드 초점을 주지 않는다. 같은 기사는 바로 아래 최신 뉴스에서 고를 수 있다.
                tickerItems.map(a => (
                  <Link key={a.id} to={`/articles/${a.id}`} className="ticker-item" tabIndex={-1}>
                    {a.title}
                  </Link>
                ))
              ) : (
                <span>{feed === null ? '속보를 불러오는 중...' : '지금은 들어온 속보가 없어요.'}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="main-content">
        <h1 className="sr-only">뉴스 데스크</h1>
        <div className="content-layout">
          <section aria-labelledby="today-title">
            <div className="section-head">
              <h2 className="section-title" id="today-title">오늘의 기사</h2>
              <p className="section-note">최근 24시간 동안 여러 매체가 함께 다룬 일이에요.</p>
            </div>

            {today === null && <p className="state-msg" role="status">불러오는 중...</p>}
            {today?.failed && <p className="state-msg">지금은 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.</p>}
            {today && !today.failed && today.articles.length === 0 && (
              <p className="state-msg">아직 모인 기사가 없어요.</p>
            )}
            {today?.articles.map((a, i) => (
              <HighlightItem key={a.id} article={a} rank={i + 1} read={wasRead(a, isRead)} lead={i === 0} />
            ))}

            <Link className="btn btn--line btn--block section-more" to="/recent">요즘 중요한 기사 보기</Link>
          </section>

          <aside className="side-section" aria-labelledby="latest-title">
            <h2 className="section-title" id="latest-title">최신 뉴스</h2>
            {feed === null && <p className="state-msg" role="status">불러오는 중...</p>}
            {feed && feed.latest === null && <p className="state-msg">지금은 불러오지 못했어요.</p>}
            {feed?.latest?.length === 0 && <p className="state-msg">최신 기사가 아직 없어요.</p>}
            {latestArticles.length > 0 && (
              <>
                <div className="side-list">
                  {latestArticles.map(a => (
                    <article key={a.id} className="story side-item">
                      <h3 className="side-title">
                        <Link to={`/articles/${a.id}`} className={`story-link${readClass(a)}`}>{a.title}</Link>
                      </h3>
                      <ArticleByline article={a} linkCategory />
                    </article>
                  ))}
                </div>
                <Link className="btn btn--line btn--block section-more" to={categoryPath('전체')}>
                  최신 기사 더 보기
                </Link>
              </>
            )}
          </aside>
        </div>

        {/* 주제별 주요 기사 */}
        <div className="cat-blocks">
          {blocks.map(({ category, articles }, i) => {
            return (
              <section key={category} className="cat-block" aria-labelledby={`block-title-${i}`}>
                <div className="cat-block-header">
                  <h2 className="cat-block-title" id={`block-title-${i}`}>{category}</h2>
                  <Link className="text-btn" to={categoryPath(category)} aria-label={`${category} 전체 기사 보기`}>전체 보기</Link>
                </div>
                <div className="cat-block-list">
                  {articles === undefined && <p className="cat-block-state" role="status">불러오는 중...</p>}
                  {articles === null && <p className="cat-block-state">지금은 불러오지 못했어요.</p>}
                  {articles?.length === 0 && <p className="cat-block-state">아직 기사가 없어요.</p>}
                  {articles?.map((a, idx) => (
                    <article key={a.id} className={`story cat-block-item${idx === 0 ? ' cat-block-item--lead' : ''}`}>
                      <h3 className="cat-block-item-title">
                        <Link to={`/articles/${a.id}`} className={`story-link${readClass(a)}`}>{a.title}</Link>
                      </h3>
                      <ArticleByline article={a} hideCategory />
                    </article>
                  ))}
                </div>
              </section>
            )
          })}
        </div>

        {/* 블록 안내 한 줄 */}
        <p className="blocks-note">
          {!isLoggedIn ? (
            <>
              <span>로그인하면 관심 분야만 골라 볼 수 있어요.</span>
              <Link className="text-btn" to="/login">로그인<span aria-hidden="true"> →</span></Link>
            </>
          ) : interests.length === 0 ? (
            <>
              <span>관심 분야를 고르면 그 분야만 모아 보여드려요.</span>
              <Link className="text-btn" to="/mypage">관심 분야 고르기<span aria-hidden="true"> →</span></Link>
            </>
          ) : (
            <>
              <span>고른 관심 분야 {interests.length}곳만 모아 보여드리고 있어요.</span>
              <Link className="text-btn" to="/mypage">관심 분야 바꾸기<span aria-hidden="true"> →</span></Link>
            </>
          )}
        </p>

        {/* AI 데스크로 가는 연결 */}
        <Link to="/ai" className="desk-crosslink">
          <span className="desk-crosslink-mark" aria-hidden="true" />
          <span className="desk-crosslink-text">AI 소식은 AI 데스크에서 따로 모아 봐요</span>
          <span className="desk-crosslink-go">AI 데스크<span aria-hidden="true"> →</span></span>
        </Link>
      </main>

      <SiteFooter />
    </div>
  )
}
