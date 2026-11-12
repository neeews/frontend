import { useState, useEffect, useRef, useMemo, Fragment } from 'react'
import { useSearchParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { articlesApi, SEARCH_PAGE_SIZE } from '../api/articles'
import { useReadArticles } from '../hooks/useReadArticles'
import {
  AI_CATEGORY, AI_SOURCES, NEWS_CATEGORIES, NEWS_SOURCES, DESK_CLASS, isAiCategory,
} from '../constants/desks'
import { wasRead } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import ArticleByline from '../components/ArticleByline'
import '../styles/search.css'

// 검색은 두 데스크 기사를 함께 찾고, 필터만 데스크별로 묶어 보여준다.
// 백엔드는 카테고리끼리·매체끼리는 OR, 카테고리와 매체 사이는 AND 로 찾는다.
const FILTER_GROUPS = [
  {
    desk: 'news',
    title: '뉴스',
    categories: NEWS_CATEGORIES.filter(c => c !== '전체'),
    sources: NEWS_SOURCES,
    sourceLabel: '언론사',
  },
  {
    desk: 'ai',
    title: 'AI',
    categories: [AI_CATEGORY],
    sources: AI_SOURCES,
    sourceLabel: '매체',
  },
]
const CATEGORIES = FILTER_GROUPS.flatMap(g => g.categories)
const SOURCES = FILTER_GROUPS.flatMap(g => g.sources)
const deskOf = item => (isAiCategory(item) || AI_SOURCES.includes(item) ? 'ai' : 'news')

const RECENT_KEY = 'recentSearches'
const RECENT_MAX = 5
const EMPTY_RESULT = { key: null, articles: [], total: 0, page: 1, failed: false }

function loadRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(list) ? list.filter(i => typeof i === 'string') : []
  } catch {
    return []
  }
}

function storeRecent(list) {
  try {
    if (list.length > 0) localStorage.setItem(RECENT_KEY, JSON.stringify(list))
    else localStorage.removeItem(RECENT_KEY)
  } catch {
    // 저장하지 못해도 이번 화면에서는 그대로 보인다
  }
}

// 예전 주소(?filter=경제,연합뉴스)도 그대로 읽힌다. 모르는 값은 버린다.
function parseFilters(filterStr) {
  if (!filterStr) return { categories: [], sources: [] }
  const items = [...new Set(filterStr.split(',').map(i => i.trim()).filter(Boolean))]
  return {
    categories: items.filter(i => CATEGORIES.includes(i)),
    sources: items.filter(i => SOURCES.includes(i)),
  }
}

// 카테고리와 매체가 서로 다른 데스크뿐이면(예: AI/개발 + 연합뉴스) 둘 다 맞는 기사는 있을 수 없다.
function isCrossDeskOnly({ categories, sources }) {
  if (categories.length === 0 || sources.length === 0) return false
  const categoryDesks = new Set(categories.map(deskOf))
  return !sources.some(s => categoryDesks.has(deskOf(s)))
}

const escapeRegExp = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// 검색어를 형광펜으로 칠한다. HTML 문자열을 만들지 않고 텍스트 조각으로 나눠 그린다.
function Highlight({ text, query }) {
  if (!text) return null
  if (!query) return text
  const parts = text.split(new RegExp(`(${escapeRegExp(query)})`, 'gi'))
  return parts.map((part, i) => (
    <Fragment key={i}>{i % 2 === 1 ? <mark>{part}</mark> : part}</Fragment>
  ))
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const query = q.trim()
  const filterFromUrl = searchParams.get('filter') ?? ''
  const navigate = useNavigate()
  const location = useLocation()
  const { isRead } = useReadArticles()

  // 어느 데스크에서 검색을 열었는지 (헤더 검색 버튼이 state 로 넘긴다). 찾는 범위는 데스크와 상관없이 같다.
  const desk = location.state?.desk === 'ai' ? 'ai' : 'news'

  // 필터는 URL 이 단일 소스다
  const filters = useMemo(() => parseFilters(filterFromUrl), [filterFromUrl])
  const selected = [...filters.categories, ...filters.sources]
  const filterCount = selected.length
  const isSearchActive = Boolean(query) || filterCount > 0

  const [inputValue, setInputValue] = useState(q)
  const [showFilterDrop, setShowFilterDrop] = useState(false)
  const [recentSearches, setRecentSearches] = useState(loadRecent)
  const [showRecent, setShowRecent] = useState(false)
  // 실패 후 '다시 시도'를 누르면 1 올라가 같은 조건으로 다시 찾는다
  const [attempt, setAttempt] = useState(0)
  // { key, ... } — 어느 검색 조건의 결과인지 함께 담아 로딩 상태를 렌더 중에 파생한다.
  // 더 보기 응답이 늦게 와서 새 검색 결과 뒤에 붙는 것도 key 로 막는다.
  const [result, setResult] = useState(EMPTY_RESULT)
  const [more, setMore] = useState({ key: null, loading: false, failed: false })

  const filterRef = useRef(null)
  const filterBtnRef = useRef(null)

  // URL의 q/filter가 바뀌면 입력창을 동기화 (렌더 중 조정, effect 아님)
  const searchKey = `${q}|${filterFromUrl}`
  const [prevSearchKey, setPrevSearchKey] = useState(searchKey)
  if (searchKey !== prevSearchKey) {
    setPrevSearchKey(searchKey)
    setInputValue(q)
  }

  const requestKey = `${searchKey}#${attempt}`
  const isLoading = isSearchActive && result.key !== requestKey
  const current = isSearchActive && result.key === requestKey ? result : null
  const articles = current?.articles ?? []
  const total = current?.total ?? 0
  const hasMore = Boolean(current) && !current.failed && current.page * SEARCH_PAGE_SIZE < current.total
  const loadingMore = more.key === requestKey && more.loading
  const moreFailed = more.key === requestKey && more.failed

  useEffect(() => {
    const term = q.trim()
    const parsed = parseFilters(filterFromUrl)
    if (!term && parsed.categories.length === 0 && parsed.sources.length === 0) return
    const key = `${q}|${filterFromUrl}#${attempt}`
    let cancelled = false
    articlesApi.search(term, parsed, 1)
      .then(data => {
        if (cancelled) return
        setResult({ key, articles: data?.articles ?? [], total: data?.total ?? 0, page: 1, failed: false })
      })
      .catch(() => {
        if (!cancelled) setResult({ ...EMPTY_RESULT, key, failed: true })
      })
    return () => { cancelled = true }
  }, [q, filterFromUrl, attempt])

  const loadMore = () => {
    if (!hasMore || loadingMore) return
    const key = requestKey
    const next = current.page + 1
    setMore({ key, loading: true, failed: false })
    articlesApi.search(query, filters, next)
      .then(data => {
        const list = data?.articles ?? []
        setResult(prev => {
          if (prev.key !== key) return prev
          // 페이지 사이에 새 기사가 들어오면 앞 페이지 기사가 밀려 다시 올 수 있어 id 로 거른다.
          const seen = new Set(prev.articles.map(a => a.id))
          const newTotal = data?.total ?? prev.total
          return {
            ...prev,
            articles: [...prev.articles, ...list.filter(a => !seen.has(a.id))],
            total: newTotal,
            // 빈 페이지가 오면 total 과 상관없이 더 이상 불러오지 않도록 마지막 페이지로 맞춘다.
            page: list.length > 0 ? next : Math.ceil(newTotal / SEARCH_PAGE_SIZE),
          }
        })
        setMore(prev => (prev.key === key ? { key, loading: false, failed: false } : prev))
      })
      .catch(() => {
        // 실패하면 버튼이 그대로 남아 다시 누를 수 있다
        setMore(prev => (prev.key === key ? { key, loading: false, failed: true } : prev))
      })
  }

  // 필터 창: 바깥을 누르거나 Esc 로 닫는다
  useEffect(() => {
    if (!showFilterDrop) return
    const onPointerDown = e => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setShowFilterDrop(false)
    }
    const onKeyDown = e => {
      if (e.key !== 'Escape') return
      setShowFilterDrop(false)
      filterBtnRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [showFilterDrop])

  // 검색 조건을 바꿔도 어느 데스크에서 왔는지(location.state)는 유지한다
  const updateParams = (newQ, filterList) => {
    const params = {}
    if (newQ) params.q = newQ
    if (filterList.length > 0) params.filter = filterList.join(',')
    setSearchParams(params, { state: location.state })
  }

  const saveSearch = keyword => {
    const updated = [keyword, ...recentSearches.filter(i => i !== keyword)].slice(0, RECENT_MAX)
    setRecentSearches(updated)
    storeRecent(updated)
  }

  const removeSearch = keyword => {
    const updated = recentSearches.filter(i => i !== keyword)
    setRecentSearches(updated)
    storeRecent(updated)
    if (updated.length === 0) setShowRecent(false)
  }

  const clearSearches = () => {
    setRecentSearches([])
    storeRecent([])
    setShowRecent(false)
  }

  const filterButtonLabel = () => {
    if (filterCount === 0) return '필터'
    if (filterCount === 1) return selected[0]
    return `${selected[0]} 외 ${filterCount - 1}개`
  }

  const submit = e => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed) {
      // 검색어를 지우고 검색하면 검색어만 빼고 필터는 남긴다
      if (q) updateParams('', selected)
      return
    }
    saveSearch(trimmed)
    setShowRecent(false)
    updateParams(trimmed, selected)
  }

  const clickRecent = keyword => {
    setInputValue(keyword)
    saveSearch(keyword)
    setShowRecent(false)
    updateParams(keyword, selected)
  }

  // 필터 변경 시 검색어는 URL의 q가 아니라 입력창 현재 값 기준 —
  // 입력창을 지운 뒤 필터를 바꿔도 이전 검색어가 되살아나지 않게 한다.
  // 검색어가 비어 있어도 필터만으로 검색이 가능해야 하므로 항상 반영한다.
  const applyFilters = list => {
    // URL 에는 카테고리 먼저, 그다음 매체 순서로 둔다 (예전 주소와 같은 모양)
    const categories = list.filter(i => CATEGORIES.includes(i))
    const sources = list.filter(i => SOURCES.includes(i))
    updateParams(inputValue.trim(), [...categories, ...sources])
  }

  const toggleFilter = item => {
    applyFilters(selected.includes(item) ? selected.filter(i => i !== item) : [...selected, item])
  }

  const clearFilters = () => {
    setShowFilterDrop(false)
    applyFilters([])
  }

  const closeFilterDrop = () => {
    setShowFilterDrop(false)
    filterBtnRef.current?.focus()
  }

  const goBack = () => {
    // 검색 화면으로 바로 들어왔으면 돌아갈 곳이 없으니 데스크 첫 화면으로 보낸다
    if (location.key === 'default') navigate(desk === 'ai' ? '/ai' : '/')
    else navigate(-1)
  }

  const recentOpen = showRecent && !inputValue && recentSearches.length > 0
  const crossDesk = isCrossDeskOnly(filters)

  const statusText = !isSearchActive
    ? ''
    : isLoading
      ? '검색 중'
      : current?.failed
        ? '검색하지 못했어요'
        : `검색 결과 ${total.toLocaleString()}건`

  return (
    <div className={`search-page ${DESK_CLASS[desk]}`}>
      {desk === 'ai' ? <SiteHeader desk="ai" /> : <SiteHeader />}

      <main className="search-main">
        <h1 className="sr-only">기사 검색</h1>
        <button type="button" className="back-btn" onClick={goBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          뒤로
        </button>

        <form className="search-form" role="search" onSubmit={submit}>
          {/* 검색 입력 + 최근 검색어 드롭다운 */}
          <div
            className="search-input-wrap"
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setShowRecent(false) }}
          >
            <label htmlFor="search-q" className="sr-only">검색어</label>
            <input
              id="search-q"
              className="search-input"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="무엇을 찾고 있나요?"
              autoComplete="off"
              enterKeyHint="search"
              autoFocus
              onClick={() => setShowRecent(true)}
              onKeyDown={e => {
                if (e.key === 'ArrowDown') setShowRecent(true)
                if (e.key === 'Escape') setShowRecent(false)
              }}
            />
            {recentOpen && (
              // 누르는 동안 입력창의 포커스를 빼앗지 않아야 항목을 누르기 전에 목록이 닫히지 않는다
              <div className="recent-searches" onMouseDown={e => e.preventDefault()}>
                <div className="recent-header">
                  <span className="recent-label" id="recent-label">최근 검색어</span>
                  <button type="button" className="recent-clear-all" onClick={clearSearches}>모두 지우기</button>
                </div>
                <ul className="recent-list" aria-labelledby="recent-label">
                  {recentSearches.map(keyword => (
                    <li key={keyword} className="recent-item">
                      <button type="button" className="recent-item-btn" onClick={() => clickRecent(keyword)}>
                        {keyword}
                      </button>
                      <button
                        type="button"
                        className="recent-remove"
                        aria-label={`최근 검색어 ${keyword} 지우기`}
                        onClick={() => removeSearch(keyword)}
                      >×</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="search-form-actions">
            {/* 필터 드롭다운 */}
            <div className="filter-drop-wrap" ref={filterRef}>
              <div className={`filter-trigger${filterCount > 0 ? ' active' : ''}`}>
                <button
                  ref={filterBtnRef}
                  type="button"
                  className="filter-drop-btn"
                  aria-expanded={showFilterDrop}
                  aria-controls="search-filter-panel"
                  onClick={() => setShowFilterDrop(v => !v)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
                    <line x1="4" y1="6" x2="20" y2="6" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="10" y1="18" x2="14" y2="18" />
                  </svg>
                  <span className="filter-drop-label">{filterButtonLabel()}</span>
                </button>
                {filterCount > 0 && (
                  <button type="button" className="filter-clear-btn" aria-label="필터 모두 해제" onClick={clearFilters}>
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>

              {showFilterDrop && (
                <div className="filter-dropdown" id="search-filter-panel" role="group" aria-label="검색 필터">
                  <div className="filter-groups">
                    {FILTER_GROUPS.map(group => (
                      <fieldset key={group.desk} className={`filter-group filter-group--${group.desk}`}>
                        <legend className="filter-group-title">{group.title}</legend>
                        {[
                          { key: 'cat', label: '카테고리', items: group.categories },
                          { key: 'src', label: group.sourceLabel, items: group.sources },
                        ].map(section => {
                          const labelId = `filter-${group.desk}-${section.key}`
                          return (
                            <div key={section.key} className="filter-section">
                              <p className="filter-section-label" id={labelId}>{section.label}</p>
                              <div className="filter-chips" role="group" aria-labelledby={labelId}>
                                {section.items.map(item => (
                                  <button
                                    key={item}
                                    type="button"
                                    className={`filter-chip${selected.includes(item) ? ' active' : ''}`}
                                    aria-pressed={selected.includes(item)}
                                    onClick={() => toggleFilter(item)}
                                  >{item}</button>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </fieldset>
                    ))}
                  </div>

                  <div className="filter-foot">
                    <p className="filter-hint">카테고리와 언론사·매체를 함께 고르면 둘 다 맞는 기사만 찾아요.</p>
                    <div className="filter-foot-actions">
                      {filterCount > 0 && (
                        <button type="button" className="text-btn filter-reset" onClick={clearFilters}>모두 해제</button>
                      )}
                      <button type="button" className="btn btn--line filter-close" onClick={closeFilterDrop}>닫기</button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn search-submit-btn">검색</button>
          </div>
        </form>

        <p className="sr-only" role="status">{statusText}</p>

        <div className="search-content">
          {!isSearchActive && (
            <div className="search-idle">
              <p className="search-idle-lead">뉴스와 AI 기사를 함께 찾아요.</p>
              <p className="search-idle-text">
                제목이나 본문에 검색어가 들어간 기사를 보여드려요.
                한쪽만 보고 싶다면 필터에서 <span className="search-idle-desk search-idle-desk--news">뉴스</span>나{' '}
                <span className="search-idle-desk search-idle-desk--ai">AI</span> 묶음을 골라 주세요.
              </p>
            </div>
          )}

          {isLoading && <p className="state-msg">검색 중...</p>}

          {current?.failed && (
            <div className="search-notice">
              <p className="search-notice-title">검색하지 못했어요.</p>
              <p className="search-notice-text">잠시 후 다시 시도해 주세요.</p>
              <button type="button" className="btn btn--line" onClick={() => setAttempt(n => n + 1)}>다시 시도</button>
            </div>
          )}

          {current && !current.failed && (
            <div className="search-summary">
              {query && <strong className="search-summary-query">“{query}”</strong>}
              {selected.map(item => (
                <button
                  key={item}
                  type="button"
                  className={`search-filter-tag search-filter-tag--${deskOf(item)}`}
                  aria-label={`${item} 필터 빼기`}
                  onClick={() => toggleFilter(item)}
                >
                  <span className="search-filter-tag-text">{item}</span>
                  <span className="search-filter-tag-x" aria-hidden="true">×</span>
                </button>
              ))}
              <span className="search-summary-count">검색 결과 <b>{total.toLocaleString()}</b>건</span>
            </div>
          )}

          {current && !current.failed && articles.length === 0 && (
            <div className="search-notice">
              <p className="search-notice-title">
                {crossDesk
                  ? '고른 카테고리와 매체가 서로 다른 데스크예요.'
                  : query ? `“${query}”에 맞는 기사가 없어요.` : '고른 필터에 맞는 기사가 없어요.'}
              </p>
              <p className="search-notice-text">
                {crossDesk
                  ? '카테고리와 매체를 함께 고르면 둘 다 맞는 기사만 찾아요. 한쪽 필터를 빼 보세요.'
                  : '검색어를 바꾸거나 필터를 줄여 보세요.'}
              </p>
              {filterCount > 0 && (
                <button type="button" className="btn btn--line" onClick={clearFilters}>필터 모두 해제</button>
              )}
            </div>
          )}

          {articles.length > 0 && (
            <div className="search-result-list">
              {articles.map(a => (
                <article key={a.id} className="story search-result-item">
                  <h2 className="search-result-title">
                    <Link
                      to={`/articles/${a.id}`}
                      state={{ desk: isAiCategory(a.category) ? 'ai' : 'news' }}
                      className={`story-link${wasRead(a, isRead) ? ' title-read' : ''}`}
                    >
                      <Highlight text={a.title} query={query} />
                    </Link>
                  </h2>
                  {a.summary && (
                    <p className="search-result-summary-text">
                      <Highlight text={a.summary} query={query} />
                    </p>
                  )}
                  <ArticleByline article={a} linkCategory />
                </article>
              ))}
            </div>
          )}

          {articles.length > 0 && hasMore && (
            <button type="button" className="btn btn--line btn--block search-more-btn" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? '불러오는 중...' : `더 보기 (${articles.length.toLocaleString()} / ${total.toLocaleString()})`}
            </button>
          )}
          {articles.length > 0 && hasMore && moreFailed && (
            <p className="search-more-error" role="alert">더 불러오지 못했어요. 버튼을 다시 눌러 주세요.</p>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
