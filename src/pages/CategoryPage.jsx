import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react'
import { Link, Navigate, useParams, useNavigate, useNavigationType } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useReadArticles } from '../hooks/useReadArticles'
import { AI_SOURCES, DESK_CLASS, isAiCategory } from '../constants/desks'
import { withoutAi, wasRead, uniqueById } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import ArticleByline from '../components/ArticleByline'
import '../styles/category.css'

const SORTS = [
  { key: 'latest', label: '최신순' },
  { key: 'popular', label: '인기순' },
]

const PAGE_SIZE = 21 // /articles 한 페이지 기사 수
// 데스크마다 이름이 겹치지 않는다 (AI 데스크는 'AI/개발', 뉴스 데스크는 AI/개발로 들어오면 AI 데스크로 보낸다)
const CACHE_PREFIX = 'categoryPage:'

function readCache(name) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + name)
    if (!raw) return null
    const cached = JSON.parse(raw)
    return Array.isArray(cached?.articles) && cached.articles.length > 0 ? cached : null
  } catch {
    return null
  }
}

// 한 페이지를 받는다. 뉴스 데스크에서는 AI/개발 기사를 거르되 다음 페이지가 있는지는 거르기 전 길이로 판단한다.
// 거른 뒤 길이로 판단하면 AI 기사가 섞인 페이지에서 목록이 끝난 것으로 보고 뒤 페이지의 뉴스를 영영 못 불러온다.
function fetchPage(name, sort, page, filterAi) {
  return articlesApi.getByCategory(name, sort, page).then(data => {
    const raw = data?.articles ?? []
    const total = Number(data?.total)
    const hasMore = raw.length >= PAGE_SIZE && !(Number.isFinite(total) && page * PAGE_SIZE >= total)
    return { articles: filterAi ? withoutAi(raw) : raw, hasMore }
  })
}

export default function CategoryPage({ category, desk = 'news' }) {
  const params = useParams()
  const name = category ?? params.name

  // AI/개발은 AI 데스크 화면에서 보여준다 (예전 주소나 바깥 링크로 /category/AI%2F개발 에 들어온 경우)
  if (desk !== 'ai' && isAiCategory(name)) return <Navigate to="/ai/news" replace />

  // 분야가 바뀌면 목록·정렬·스크롤 복원을 그 분야 기준으로 처음부터 잡도록 새로 마운트한다
  return <CategoryList key={`${desk}:${name}`} name={name} desk={desk === 'ai' ? 'ai' : 'news'} />
}

function CategoryList({ name, desk }) {
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const { isRead } = useReadArticles()
  const isAi = desk === 'ai'
  const filterAi = !isAi

  // 뒤로 가기로 돌아온 경우에만 직전에 보던 목록·스크롤 위치를 복원한다.
  const [restored] = useState(() => {
    if (navigationType !== 'POP') return null
    const cached = readCache(name)
    if (!cached) return null
    return { ...cached, articles: filterAi ? withoutAi(cached.articles) : cached.articles }
  })
  const initialKey = restored ? `${restored.sort}#0` : null

  // 정렬을 바꾸거나 다시 시도할 때마다 id 를 올려, 화면의 목록이 어느 요청의 결과인지 키로 가린다
  const [req, setReq] = useState(() => ({ sort: restored?.sort ?? 'latest', id: 0 }))
  const sort = req.sort
  const loadKey = `${sort}#${req.id}`

  // { key, articles, page(마지막으로 받은 페이지), hasMore, failed }
  const [list, setList] = useState(() => (restored
    ? {
      key: initialKey,
      articles: restored.articles,
      page: Number(restored.page) || 1,
      hasMore: Boolean(restored.hasMore),
      failed: false,
    }
    : null))
  // 이어 불러오는 중 / 실패한 다음 페이지의 키 (`${list.key}/${page}`)
  const [pendingKey, setPendingKey] = useState(null)
  const [failedKey, setFailedKey] = useState(null)
  const inflightRef = useRef(null)
  const sentinelRef = useRef(null)

  const isLoading = list?.key !== loadKey
  const current = isLoading ? null : list
  const articles = current?.articles ?? []
  const hasMore = Boolean(current?.hasMore)
  const nextKey = current ? `${current.key}/${current.page + 1}` : null
  const loadingMore = nextKey !== null && pendingKey === nextKey
  const moreFailed = nextKey !== null && failedKey === nextKey

  // 복원한 목록이 그려진 뒤 이전 스크롤 위치로 이동
  useLayoutEffect(() => {
    if (restored) window.scrollTo(0, restored.scrollY ?? 0)
  }, [restored])

  const stateRef = useRef(null)
  useEffect(() => {
    stateRef.current = current && !current.failed && current.articles.length > 0
      ? { sort, articles: current.articles, page: current.page, hasMore: current.hasMore }
      : null
  }, [current, sort])

  // 화면을 떠날 때의 정리 함수는 다음 화면이 그려진 뒤에 돈다. 그때 window.scrollY 를 읽으면
  // 짧아진 새 화면 높이에 맞춰 잘린 값이 나오므로, 마지막으로 스크롤한 위치를 따로 들고 있는다.
  const scrollYRef = useRef(0)
  useEffect(() => {
    const onScroll = () => { scrollYRef.current = window.scrollY }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const saveCache = useCallback(() => {
    try {
      if (stateRef.current) {
        sessionStorage.setItem(
          CACHE_PREFIX + name,
          JSON.stringify({ ...stateRef.current, scrollY: scrollYRef.current })
        )
      } else {
        sessionStorage.removeItem(CACHE_PREFIX + name)
      }
    } catch {
      // 저장 공간이 부족하면 복원을 포기한다 (기존처럼 처음부터 다시 불러옴)
    }
  }, [name])

  // 다른 화면으로 이동할 때 현재 목록과 스크롤 위치를 저장
  useEffect(() => saveCache, [saveCache])

  // 첫 페이지
  useEffect(() => {
    if (loadKey === initialKey) return // 뒤로 가기로 복원한 목록은 다시 받지 않는다
    let cancelled = false // 정렬을 빠르게 바꿀 때 늦게 도착한 이전 응답이 덮어쓰지 않도록
    fetchPage(name, sort, 1, filterAi)
      .then(({ articles, hasMore }) => {
        if (!cancelled) setList({ key: loadKey, articles, page: 1, hasMore, failed: false })
      })
      .catch(() => {
        if (!cancelled) setList({ key: loadKey, articles: [], page: 1, hasMore: false, failed: true })
      })
    return () => { cancelled = true }
  }, [loadKey, initialKey, name, sort, filterAi])

  const loadMore = useCallback(() => {
    if (!current || current.failed || !current.hasMore) return
    const key = `${current.key}/${current.page + 1}`
    if (inflightRef.current === key) return
    inflightRef.current = key
    setPendingKey(key)
    setFailedKey(null)
    fetchPage(name, sort, current.page + 1, filterAi)
      .then(next => {
        // 그사이 정렬이 바뀌었거나 같은 페이지를 이미 붙였으면 버린다
        setList(prev => (prev && `${prev.key}/${prev.page + 1}` === key
          ? {
            ...prev,
            // 최신순은 스크롤하는 사이 새 기사가 들어와 페이지 경계가 밀리므로 겹친 기사를 뺀다
            articles: uniqueById([...prev.articles, ...next.articles]),
            page: prev.page + 1,
            hasMore: next.hasMore,
          }
          : prev))
      })
      .catch(() => setFailedKey(key))
      .finally(() => {
        if (inflightRef.current === key) inflightRef.current = null
        setPendingKey(prev => (prev === key ? null : prev))
      })
  }, [current, name, sort, filterAi])

  // 무한 스크롤. IntersectionObserver 는 관찰을 시작하자마자 지금 보이는지 한 번 알려 준다.
  // 한 페이지를 붙일 때마다(loadMore 가 바뀔 때마다) 새로 관찰하므로, 붙인 뒤에도 sentinel 이 화면 안에 있으면
  // — AI 기사를 걸러 한 페이지가 비거나 짧아진 경우도 — 스크롤하지 않아도 다음 페이지를 이어 부른다.
  // 실패하면 자동으로 다시 부르지 않고 '다시 시도' 버튼을 기다린다 (서버를 연달아 두드리지 않도록).
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore || loadingMore || moreFailed) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore() },
      { rootMargin: '0px 0px 400px 0px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, moreFailed, loadMore])

  const changeSort = key => {
    if (key !== sort) setReq(r => ({ sort: key, id: r.id + 1 }))
  }
  const retryFirstPage = () => setReq(r => ({ ...r, id: r.id + 1 }))

  const goBack = () => {
    // 이 탭에서 처음 연 화면이면 뒤로 갈 곳이 사이트 밖이라 데스크 첫 화면으로 보낸다
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate(isAi ? '/ai' : '/')
  }

  const title = isAi ? 'AI 기사' : name === '전체' ? '전체 기사' : name
  // AI 기사를 걸러 첫 페이지가 비었어도 뒤 페이지가 남았으면 아직 불러오는 중으로 본다
  const showLoading = isLoading || (current && !current.failed && articles.length === 0 && hasMore && !moreFailed)
  const isEmpty = current && !current.failed && articles.length === 0 && !hasMore

  return (
    <div className={`category-page ${DESK_CLASS[desk]}`}>
      {isAi ? (
        <SiteHeader desk="ai" activeSection="news" />
      ) : (
        <SiteHeader
          activeCategory={name}
          onSelectCategory={cat => navigate(cat === '전체' ? '/' : `/category/${encodeURIComponent(cat)}`)}
        />
      )}

      <main className="cat-main">
        <div className="cat-side">
          <button type="button" className="back-btn" onClick={goBack}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            뒤로
          </button>
          <h1 className="cat-page-title">{title}</h1>
          <div className="sort-toggle" role="group" aria-label="정렬">
            {SORTS.map(s => (
              <button
                key={s.key}
                type="button"
                className={`sort-btn${sort === s.key ? ' active' : ''}`}
                aria-pressed={sort === s.key}
                onClick={() => changeSort(s.key)}
              >
                <span className="sort-btn-text">{s.label}</span>
              </button>
            ))}
          </div>

          {isAi && (
            <>
              <p className="cat-desc">AI 전문 매체와 AI 기업·연구소 블로그에 올라온 새 글을 모았어요.</p>
              <ul className="cat-sources" aria-label="모아 오는 매체">
                {AI_SOURCES.map(s => <li key={s} className="cat-source">{s}</li>)}
              </ul>
            </>
          )}
          {!isAi && name === '전체' && (
            <p className="cat-desc">
              정치부터 IT/과학까지 뉴스 데스크의 모든 기사예요. AI·개발 소식은 <Link to="/ai">AI 데스크</Link>에 따로 모았어요.
            </p>
          )}
        </div>

        <div className="cat-content">
          {showLoading && <p className="state-msg" role="status">불러오는 중...</p>}

          {current?.failed && (
            <div className="cat-state">
              <p className="cat-state-title">지금은 기사를 불러오지 못했어요.</p>
              <p className="cat-state-text">잠시 뒤 다시 시도해 주세요.</p>
              <div className="cat-state-actions">
                <button type="button" className="btn btn--line" onClick={retryFirstPage}>다시 시도</button>
              </div>
            </div>
          )}

          {isEmpty && (isAi ? (
            <div className="cat-state">
              <p className="cat-state-title">아직 수집된 AI 기사가 없어요.</p>
              <p className="cat-state-text">
                AI타임스·GeekNews·OpenAI 같은 매체 글이 들어오면 여기에 모아 보여드려요.
                그동안 새로 나온 모델과 논문은 AI 홈에서 먼저 만나 보세요.
              </p>
              <div className="cat-state-actions">
                <Link className="btn" to="/ai">AI 홈으로</Link>
                <Link className="text-btn" to="/ai/models">새 모델 보기<span aria-hidden="true"> →</span></Link>
              </div>
            </div>
          ) : (
            <div className="cat-state">
              <p className="cat-state-title">이 분야에 아직 기사가 없어요.</p>
              <p className="cat-state-text">새 기사가 들어오면 여기에 바로 보여드려요.</p>
              <div className="cat-state-actions">
                <Link className="btn btn--line" to="/">뉴스 첫 화면으로</Link>
              </div>
            </div>
          ))}

          {articles.length > 0 && (
            <div className="cat-article-list">
              {articles.map(a => (
                <article key={a.id} className="story cat-article">
                  <h2 className="cat-article-title">
                    <Link
                      to={`/articles/${a.id}`}
                      state={{ desk }}
                      onClick={saveCache}
                      className={`story-link${wasRead(a, isRead) ? ' title-read' : ''}`}
                    >
                      {a.title}
                    </Link>
                  </h2>
                  {a.summary && <p className="cat-article-summary">{a.summary}</p>}
                  <ArticleByline article={a} hideCategory={name !== '전체'} />
                </article>
              ))}
            </div>
          )}

          <div ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />

          {articles.length > 0 && loadingMore && <p className="state-msg cat-more" role="status">불러오는 중...</p>}

          {moreFailed && (
            <div className="cat-more cat-more--failed">
              <p>다음 기사를 불러오지 못했어요.</p>
              <button type="button" className="text-btn" onClick={loadMore}>다시 시도</button>
            </div>
          )}

          {current && !current.failed && !hasMore && articles.length > 0 && current.page > 1 && (
            <p className="cat-end">마지막 기사까지 모두 봤어요.</p>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
