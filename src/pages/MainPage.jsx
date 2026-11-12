import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useAuth } from '../context/AuthContext'
import { useReadArticles } from '../hooks/useReadArticles'
import { NEWS_CATEGORIES, isAiCategory } from '../constants/desks'
import { withoutAi, wasRead, uniqueById } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import ArticleByline from '../components/ArticleByline'
import TodaySummaryPanel from '../components/TodaySummaryPanel'
import '../styles/main.css'

const TICKER_DURATION = 60 // .ticker-content 애니메이션 duration(초)과 동일하게 유지
let tickerStartedAt = null // 모듈 스코프: 기사 상세로 이동했다 돌아와도 흘러간 시간을 유지

const HOT_COUNT = 6
const TICKER_COUNT = 10
const LATEST_COUNT = 9
const BLOCK_COUNT = 4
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

const categoryPath = cat => `/category/${encodeURIComponent(cat)}`

// 헤드라인 섹션에서 AI/개발을 뺀다. 섹션 안에도 혹시 섞였을 AI 기사를 한 번 더 거른다.
const newsSections = sections =>
  (sections ?? [])
    .filter(s => s && !isAiCategory(s.category))
    .map(s => ({ category: s.category, articles: withoutAi(s.articles ?? []) }))

// 섹션을 돌아가며 1건씩 뽑는다. 핫 이슈를 채울 때 한 분야로 쏠리지 않게 하려는 것.
function roundRobin(sections) {
  const out = []
  const depth = Math.max(0, ...sections.map(s => s.articles.length))
  for (let i = 0; i < depth; i++) {
    for (const s of sections) if (s.articles[i]) out.push(s.articles[i])
  }
  return out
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

// '2026-10-30T06:00:02' → { text: '10.30', spoken: '10월 30일' }
// 백엔드 시각은 타임존 없는 KST 문자열이라 Date 로 바꾸지 않고 날짜 부분만 읽는다.
function monthDay(iso) {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!m) return null
  const [month, day] = [Number(m[1]), Number(m[2])]
  return { text: `${month}.${day}`, spoken: `${month}월 ${day}일` }
}

function eventDates(event) {
  const from = monthDay(event.firstPublishedAt)
  const to = monthDay(event.lastPublishedAt)
  if (!from || !to || from.text === to.text) return from ?? to
  return { text: `${from.text}–${to.text}`, spoken: `${from.spoken}부터 ${to.spoken}까지` }
}

export default function MainPage() {
  const { isLoggedIn } = useAuth()
  const { isRead } = useReadArticles()

  // URL ?category= 를 단일 소스로 사용 — 검색 등 다른 페이지에서 /?category=정치 로 진입 가능
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || '전체'
  const isAll = activeCategory === '전체'

  // { category, articles, failed } — 어느 카테고리의 결과인지 함께 담아 로딩 상태를 렌더 중에 파생
  const [hotData, setHotData] = useState({ category: null, articles: [], failed: false })
  // null = 불러오는 중 / { ticker, latest } — latest 가 null 이면 최신 뉴스를 못 받은 것
  const [feed, setFeed] = useState(null)
  // null = 불러오는 중 / { events, failed }
  const [weekly, setWeekly] = useState(null)
  // { key, blocks } — key 는 어떤 분야 목록으로 받은 결과인지
  const [blocksData, setBlocksData] = useState({ key: null, blocks: [] })
  const [isTodayOpen, setIsTodayOpen] = useState(false)
  const [interests] = useState(loadInterests)
  const [tickerDelay] = useState(() => {
    if (tickerStartedAt === null) tickerStartedAt = Date.now()
    const elapsed = ((Date.now() - tickerStartedAt) / 1000) % TICKER_DURATION
    return -elapsed
  })

  // 핫 이슈 채우기와 분야별 블록이 같은 /articles/headlines 응답을 쓰므로 한 번만 받는다
  const headlinesRef = useRef(null)
  const loadHeadlines = useCallback(() => {
    if (!headlinesRef.current) {
      headlinesRef.current = articlesApi.getHeadlines()
        .then(newsSections)
        .catch(() => {
          headlinesRef.current = null // 다음에 부를 때 다시 시도
          return null
        })
    }
    return headlinesRef.current
  }, [])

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

  // 이번 주 꼭 알아야 할 일
  useEffect(() => {
    let cancelled = false
    articlesApi.getWeeklyEvents()
      .then(events => { if (!cancelled) setWeekly({ events: events.filter(e => e?.summary), failed: false }) })
      .catch(() => { if (!cancelled) setWeekly({ events: [], failed: true }) })
    return () => { cancelled = true }
  }, [])

  // 핫 이슈 — 카테고리를 바꿀 때마다
  useEffect(() => {
    if (isAiCategory(activeCategory)) return
    let cancelled = false // 카테고리를 빠르게 바꿀 때 늦게 도착한 이전 응답이 덮어쓰지 않도록

    const load = activeCategory === '전체'
      // 백엔드 핫 이슈는 전 분야에서 뽑아 AI/개발이 섞일 수 있다. 빼고 모자라면 분야별 헤드라인으로 채운다.
      ? articlesApi.getHot().then(withoutAi).catch(() => null).then(hot => {
        if (hot && hot.length >= HOT_COUNT) return hot.slice(0, HOT_COUNT)
        return loadHeadlines().then(sections => {
          if (!hot && !sections) throw new Error('hot unavailable')
          return uniqueById([...(hot ?? []), ...roundRobin(sections ?? [])], HOT_COUNT)
        })
      })
      : articlesApi.getHot(activeCategory).then(withoutAi)

    load
      .then(articles => { if (!cancelled) setHotData({ category: activeCategory, articles, failed: false }) })
      .catch(() => { if (!cancelled) setHotData({ category: activeCategory, articles: [], failed: true }) })
    return () => { cancelled = true }
  }, [activeCategory, loadHeadlines])

  // 분야별 블록 — 로그인 + 관심 분야가 있으면 관심 분야만(고른 순서대로), 아니면 뉴스 데스크 전 분야
  const blockCategories = isLoggedIn && interests.length > 0 ? interests : NEWS_FIELDS
  const blockKey = blockCategories.join(',')

  useEffect(() => {
    let cancelled = false
    const wanted = blockKey.split(',')
    loadHeadlines()
      .then(sections => {
        const byCategory = new Map((sections ?? []).map(s => [s.category, s.articles]))
        // 헤드라인은 오늘 0시 이후의 중요 기사만 모아 자정 직후엔 비어 있다. 빈 분야는 그 분야 최신 기사로 채운다.
        const missing = wanted.filter(c => !byCategory.get(c)?.length)
        return Promise.all(missing.map(c =>
          articlesApi.getByCategory(c, 'latest', 1)
            .then(d => withoutAi(d?.articles ?? []))
            .catch(() => null)
        )).then(lists => {
          missing.forEach((c, i) => byCategory.set(c, lists[i]))
          // 핫 이슈와 겹치는 기사를 빼고도 4건이 남도록 넉넉히 들고 있는다
          return wanted.map(c => ({ category: c, articles: byCategory.get(c)?.slice(0, BLOCK_COUNT + 2) ?? null }))
        })
      })
      .then(blocks => { if (!cancelled) setBlocksData({ key: blockKey, blocks }) })
    return () => { cancelled = true }
  }, [blockKey, loadHeadlines])

  const handleCategoryClick = cat => {
    setSearchParams(cat === '전체' ? {} : { category: cat }, { replace: true })
  }

  // AI/개발은 AI 데스크에서 보여준다 (예전 주소 /?category=AI%2F개발 로 들어온 경우)
  if (isAiCategory(activeCategory)) return <Navigate to="/ai/news" replace />

  const readClass = a => (wasRead(a, isRead) ? ' title-read' : '')

  // 아직 현재 카테고리의 응답을 받지 못했으면 로딩 중
  const isLoading = hotData.category !== activeCategory
  const hotArticles = isLoading ? [] : hotData.articles
  const hotFailed = !isLoading && hotData.failed

  const featured = hotArticles[0]
  const subArticles = hotArticles.slice(1, 3)
  const listArticles = hotArticles.slice(3, HOT_COUNT)

  const tickerItems = feed?.ticker ?? []
  const latestArticles = feed?.latest ?? []

  const weeklyEvents = weekly?.events ?? []
  const showWeekly = isAll && (weekly === null || weekly.failed || weeklyEvents.length > 0)
  const weeklyRows = Math.ceil(weeklyEvents.length / 2)

  // 같은 화면에 같은 기사가 두 번 나오지 않게, 핫 이슈에 나온 기사는 분야별 블록에서 뺀다
  const hotIds = new Set(hotArticles.map(a => a.id))
  const blocksLoading = blocksData.key !== blockKey
  const blocks = blocksLoading
    ? blockCategories.map(category => ({ category, articles: undefined }))
    : blocksData.blocks

  return (
    <div className="main-page desk-news">
      <SiteHeader activeCategory={activeCategory} onSelectCategory={handleCategoryClick} />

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
        <h1 className="sr-only">{isAll ? '뉴스 데스크' : `뉴스 데스크 · ${activeCategory}`}</h1>
        <div className="content-layout">
          <section className="hot-section" aria-labelledby="hot-title">
            <h2 className="section-title" id="hot-title">
              {isAll ? '핫 이슈' : `${activeCategory} 주요 기사`}
            </h2>

            {isLoading && <p className="state-msg" role="status">불러오는 중...</p>}

            {hotFailed && <p className="state-msg">지금은 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.</p>}

            {!isLoading && !hotFailed && hotArticles.length === 0 && (
              <p className="state-msg">지금은 이 분야에 주요 기사가 없어요.</p>
            )}

            {!isLoading && featured && (
              <>
                {/* 1위 */}
                <article className="story hot-featured">
                  <span className="rank-num rank-num--top">1<span className="sr-only">위</span></span>
                  <div className="hot-featured-body">
                    <h3 className="hot-featured-title">
                      <Link to={`/articles/${featured.id}`} className={`story-link${readClass(featured)}`}>
                        {featured.title}
                      </Link>
                    </h3>
                    {featured.summary && <p className="hot-featured-summary">{featured.summary}</p>}
                    <ArticleByline article={featured} linkCategory />
                  </div>
                </article>

                {/* 2~3위 */}
                {subArticles.length > 0 && (
                  <div className="hot-sub-row">
                    {subArticles.map((article, idx) => (
                      <article key={article.id} className="story hot-sub">
                        <span className="rank-num">{idx + 2}<span className="sr-only">위</span></span>
                        <h3 className="hot-sub-title">
                          <Link to={`/articles/${article.id}`} className={`story-link${readClass(article)}`}>
                            {article.title}
                          </Link>
                        </h3>
                        <ArticleByline article={article} linkCategory />
                      </article>
                    ))}
                  </div>
                )}

                {/* 4~6위 */}
                {listArticles.length > 0 && (
                  <div className="hot-list">
                    {listArticles.map((article, idx) => (
                      <article key={article.id} className="story hot-list-item">
                        <span className="rank-num rank-num--sm">{idx + 4}<span className="sr-only">위</span></span>
                        <div className="hot-list-body">
                          <h3 className="hot-list-title">
                            <Link to={`/articles/${article.id}`} className={`story-link${readClass(article)}`}>
                              {article.title}
                            </Link>
                          </h3>
                          <ArticleByline article={article} linkCategory />
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}

            {!isLoading && hotArticles.length > 0 && (
              <Link className="btn btn--line btn--block section-more" to={categoryPath(activeCategory)}>
                {isAll ? '전체 기사 보기' : `${activeCategory} 기사 모두 보기`}
              </Link>
            )}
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

        {/* 이번 주 꼭 알아야 할 일 — 여러 매체가 함께 다룬 사건. '전체'에서만, 0건이면 숨긴다. */}
        {showWeekly && (
          <section className="weekly-section" aria-labelledby="weekly-title">
            <div className="section-head">
              <h2 className="section-title" id="weekly-title">이번 주 꼭 알아야 할 일</h2>
              <p className="section-note">최근 7일 동안 여러 매체가 함께 다룬 일을 AI가 짧게 정리했어요.</p>
            </div>

            {weekly === null && <p className="state-msg" role="status">불러오는 중...</p>}
            {weekly?.failed && <p className="state-msg">지금은 불러오지 못했어요.</p>}

            {weeklyEvents.length > 0 && (
              <div className="weekly-list" style={{ '--weekly-rows': weeklyRows }}>
                {weeklyEvents.map((e, idx) => {
                  const dates = eventDates(e)
                  const read = wasRead(e, isRead) || (e.articleIds ?? []).some(isRead)
                  const col = idx < weeklyRows ? 1 : 2
                  const colTop = idx === 0 || idx === weeklyRows
                  return (
                    <article
                      key={e.id}
                      className={`story weekly-item weekly-item--col${col}${colTop ? ' is-col-top' : ''}`}
                    >
                      <span className="rank-num rank-num--sm">{idx + 1}<span className="sr-only">번째</span></span>
                      <div className="weekly-body">
                        <h3 className="weekly-summary">
                          <Link to={`/articles/${e.id}`} className={`story-link${read ? ' title-read' : ''}`}>
                            {e.summary}
                          </Link>
                        </h3>
                        <p className="weekly-meta">
                          {e.sourceCount > 0 && <span className="weekly-sources">{e.sourceCount}개 매체</span>}
                          {dates && (
                            <span className="weekly-dates">
                              <span aria-hidden="true">{dates.text}</span>
                              <span className="sr-only">{dates.spoken}</span>
                            </span>
                          )}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* 분야별 주요 기사 */}
        <div className="cat-blocks">
          {blocks.map(({ category, articles }, i) => {
            const fresh = articles?.filter(a => !hotIds.has(a.id)) ?? []
            const items = (fresh.length > 0 ? fresh : articles ?? []).slice(0, BLOCK_COUNT)
            return (
              <section key={category} className="cat-block" aria-labelledby={`block-title-${i}`}>
                <div className="cat-block-header">
                  <h2 className="cat-block-title" id={`block-title-${i}`}>{category}</h2>
                  <Link className="text-btn" to={categoryPath(category)} aria-label={`${category} 기사 더 보기`}>더 보기</Link>
                </div>
                <div className="cat-block-list">
                  {articles === undefined && <p className="cat-block-state" role="status">불러오는 중...</p>}
                  {articles === null && <p className="cat-block-state">지금은 불러오지 못했어요.</p>}
                  {articles?.length === 0 && <p className="cat-block-state">아직 기사가 없어요.</p>}
                  {items.map((a, idx) => (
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

      <TodaySummaryPanel open={isTodayOpen} onToggle={() => setIsTodayOpen(v => !v)} />

      <SiteFooter />
    </div>
  )
}
