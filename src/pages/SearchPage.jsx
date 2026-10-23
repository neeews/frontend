import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { articlesApi, SEARCH_PAGE_SIZE } from '../api/articles'
import { useReadArticles } from '../hooks/useReadArticles'
import { timeAgo } from '../utils/time'
import CategoryNav from '../components/CategoryNav'
import { CATEGORY_COLOR } from '../constants/categories'
import '../styles/brand.css'
import '../styles/search.css'

const CATEGORIES = ['경제', '정치', '사회', 'IT/과학', '연예/문화', '스포츠', '세계']
const SOURCES = ['연합뉴스', '동아일보', '경향신문', '한겨레', '한국경제', '전자신문', 'ZDnet코리아']

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function highlight(text, query) {
  if (!text) return ''
  const safe = escapeHtml(text)
  if (!query) return safe
  const escapedQuery = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return safe.replace(new RegExp(`(${escapedQuery})`, 'gi'), '<mark>$1</mark>')
}

function loadRecent() {
  try { return JSON.parse(localStorage.getItem('recentSearches') || '[]') } catch { return [] }
}

function parseFilters(filterStr) {
  if (!filterStr) return { categories: [], sources: [] }
  const items = filterStr.split(',').filter(Boolean)
  return {
    categories: items.filter(i => CATEGORIES.includes(i)),
    sources: items.filter(i => SOURCES.includes(i)),
  }
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const filterFromUrl = searchParams.get('filter') ?? ''
  const navigate = useNavigate()
  const { isRead } = useReadArticles()

  const [inputValue, setInputValue] = useState(q)
  const [selectedCategories, setSelectedCategories] = useState(() => parseFilters(filterFromUrl).categories)
  const [selectedSources, setSelectedSources] = useState(() => parseFilters(filterFromUrl).sources)
  const [showFilterDrop, setShowFilterDrop] = useState(false)
  const [articles, setArticles] = useState([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  // 검색 조건이 바뀔 때마다 1씩 올라간다. 더 보기 응답이 늦게 와서 새 검색 결과 뒤에 붙는 걸 막는다.
  const searchGenRef = useRef(0)
  const [recentSearches, setRecentSearches] = useState(loadRecent)
  const [showRecent, setShowRecent] = useState(false)

  const filterRef = useRef(null)

  // URL의 q/filter가 바뀌면 입력창·필터 표시를 동기화 (렌더 중 조정, effect 아님)
  const searchKey = `${q}|${filterFromUrl}`
  const [prevSearchKey, setPrevSearchKey] = useState(searchKey)
  if (searchKey !== prevSearchKey) {
    setPrevSearchKey(searchKey)
    setInputValue(q)
    const parsed = parseFilters(filterFromUrl)
    setSelectedCategories(parsed.categories)
    setSelectedSources(parsed.sources)
    if (!q.trim() && parsed.categories.length === 0 && parsed.sources.length === 0) setArticles([])
  }

  const isSearchActive = Boolean(q.trim()) || selectedCategories.length > 0 || selectedSources.length > 0

  useEffect(() => {
    searchGenRef.current += 1
    const filters = parseFilters(filterFromUrl)
    if (!q.trim() && filters.categories.length === 0 && filters.sources.length === 0) return
    let cancelled = false
    ;(async () => {
      setIsLoading(true)
      try {
        const data = await articlesApi.search(q, filters, 1)
        if (cancelled) return
        setArticles(data?.articles ?? [])
        setTotal(data?.total ?? 0)
        setPage(1)
      } catch {
        if (!cancelled) setArticles([])
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [q, filterFromUrl])

  const hasMore = page * SEARCH_PAGE_SIZE < total

  const loadMore = async () => {
    if (loadingMore || !hasMore) return
    const gen = searchGenRef.current
    const next = page + 1
    setLoadingMore(true)
    try {
      const data = await articlesApi.search(q, parseFilters(filterFromUrl), next)
      if (gen !== searchGenRef.current) return
      const list = data?.articles ?? []
      // 페이지 사이에 새 기사가 들어오면 앞 페이지 기사가 밀려 다시 올 수 있어 id 로 거른다.
      setArticles(prev => {
        const seen = new Set(prev.map(a => a.id))
        return [...prev, ...list.filter(a => !seen.has(a.id))]
      })
      const newTotal = data?.total ?? total
      setTotal(newTotal)
      // 빈 페이지가 오면 total 과 상관없이 더 이상 불러오지 않도록 마지막 페이지로 맞춘다.
      setPage(list.length > 0 ? next : Math.ceil(newTotal / SEARCH_PAGE_SIZE))
    } catch {
      // 실패하면 버튼이 그대로 남아 다시 누를 수 있다
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    const handler = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilterDrop(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const buildParams = (newQ, filter) => {
    const params = {}
    if (newQ) params.q = newQ
    if (filter) params.filter = filter
    return params
  }

  const saveSearch = (query) => {
    setRecentSearches(prev => {
      const updated = [query, ...prev.filter(i => i !== query)].slice(0, 5)
      localStorage.setItem('recentSearches', JSON.stringify(updated))
      return updated
    })
  }

  const removeSearch = (query) => {
    setRecentSearches(prev => {
      const updated = prev.filter(i => i !== query)
      localStorage.setItem('recentSearches', JSON.stringify(updated))
      if (updated.length === 0) setShowRecent(false)
      return updated
    })
  }

  const clearSearches = () => {
    localStorage.removeItem('recentSearches')
    setRecentSearches([])
  }

  const currentFilterStr = () => [...selectedCategories, ...selectedSources].join(',')

  const filterButtonLabel = () => {
    const all = [...selectedCategories, ...selectedSources]
    if (all.length === 0) return '필터'
    if (all.length === 1) return all[0]
    return `${all[0]} 외 ${all.length - 1}개`
  }

  const submit = e => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed) return
    saveSearch(trimmed)
    setShowRecent(false)
    setSearchParams(buildParams(trimmed, currentFilterStr()))
  }

  const clickRecent = (keyword) => {
    setInputValue(keyword)
    saveSearch(keyword)
    setShowRecent(false)
    setSearchParams(buildParams(keyword, currentFilterStr()))
  }

  // 필터 변경 시 검색어는 URL의 q가 아니라 입력창 현재 값 기준 —
  // 입력창을 지운 뒤 필터를 바꿔도 이전 검색어가 되살아나지 않게 한다.
  // 검색어가 비어 있어도 필터만으로 검색이 가능해야 하므로 항상 반영한다.
  const applyFilterParams = (filter) => {
    setSearchParams(buildParams(inputValue.trim(), filter))
  }

  const toggleCategory = (cat) => {
    const next = selectedCategories.includes(cat)
      ? selectedCategories.filter(c => c !== cat)
      : [...selectedCategories, cat]
    setSelectedCategories(next)
    applyFilterParams([...next, ...selectedSources].join(','))
  }

  const toggleSource = (src) => {
    const next = selectedSources.includes(src)
      ? selectedSources.filter(s => s !== src)
      : [...selectedSources, src]
    setSelectedSources(next)
    applyFilterParams([...selectedCategories, ...next].join(','))
  }

  const clearFilter = (e) => {
    e.stopPropagation()
    setSelectedCategories([])
    setSelectedSources([])
    setShowFilterDrop(false)
    applyFilterParams('')
  }

  return (
    <div className="search-page">
      <header className="search-page-header">
        <div className="search-page-header-top">
          <Link to="/" className="logo" style={{ textDecoration: 'none' }}>
            <img src="/favicon.png" alt="" className="logo-mark" />
            <span className="logo-text">neeews</span>
          </Link>

          <CategoryNav onSelect={cat => navigate(cat === '전체' ? '/' : `/?category=${encodeURIComponent(cat)}`)} />
        </div>

        <div className="search-page-header-inner">
          <button className="back-btn" onClick={() => navigate(-1)} aria-label="뒤로 가기">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            뒤로
          </button>

          <form className="search-form" onSubmit={submit}>
            {/* 검색 입력 + 최근 검색어 드롭다운 */}
            <div className="search-input-wrap">
              <input
                className="search-input"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="검색어를 입력하세요"
                autoFocus
                onClick={() => setShowRecent(true)}
                onBlur={() => setTimeout(() => setShowRecent(false), 150)}
              />
              {showRecent && !inputValue && recentSearches.length > 0 && (
                <div className="recent-searches">
                  <div className="recent-header">
                    <span className="recent-label">최근 검색어</span>
                    <button
                      className="recent-clear-all"
                      onMouseDown={e => e.preventDefault()}
                      onClick={clearSearches}
                    >전체 삭제</button>
                  </div>
                  {recentSearches.map(keyword => (
                    <div key={keyword} className="recent-item" onClick={() => clickRecent(keyword)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <span className="recent-item-text">{keyword}</span>
                      <button
                        className="recent-remove"
                        onMouseDown={e => e.preventDefault()}
                        onClick={e => { e.stopPropagation(); removeSearch(keyword) }}
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 필터 드롭다운 */}
            <div className="filter-drop-wrap" ref={filterRef}>
              <button
                type="button"
                className={`filter-drop-btn${selectedCategories.length + selectedSources.length > 0 ? ' active' : ''}`}
                onClick={() => setShowFilterDrop(v => !v)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" />
                </svg>
                <span>{filterButtonLabel()}</span>
                {(selectedCategories.length + selectedSources.length > 0) && (
                  <span className="filter-clear-x" onClick={clearFilter}>×</span>
                )}
              </button>

              {showFilterDrop && (
                <div className="filter-dropdown">
                  <div className="filter-section">
                    <div className="filter-section-label">카테고리</div>
                    <div className="filter-chips">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          className={`filter-chip${selectedCategories.includes(cat) ? ' active' : ''}`}
                          onClick={() => toggleCategory(cat)}
                        >{cat}</button>
                      ))}
                    </div>
                  </div>
                  <div className="filter-divider" />
                  <div className="filter-section">
                    <div className="filter-section-label">언론사</div>
                    <div className="filter-chips">
                      {SOURCES.map(src => (
                        <button
                          key={src}
                          type="button"
                          className={`filter-chip${selectedSources.includes(src) ? ' active' : ''}`}
                          onClick={() => toggleSource(src)}
                        >{src}</button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="search-submit-btn">검색</button>
          </form>
        </div>
      </header>

      <div className="search-content">
        {isSearchActive && !isLoading && (
          <p className="search-result-count">
            {q && <strong>"{q}"</strong>}
            {[...selectedCategories, ...selectedSources].map(f => (
              <span key={f} className="search-filter-tag">{f}</span>
            ))}
            {' '}검색 결과 {total.toLocaleString()}건
          </p>
        )}

        {isLoading && <div className="search-loading">검색 중...</div>}

        {!isLoading && isSearchActive && articles.length === 0 && (
          <div className="search-empty">
            <div className="search-empty-icon">🔍</div>
            <p>검색 결과가 없습니다.</p>
          </div>
        )}

        {!isLoading && articles.length > 0 && (
          <div className="search-result-list">
            {articles.map(a => {
              const read = a.isRead || isRead(a.id)
              return (
              <div
                key={a.id}
                className="search-result-item"
                onClick={() => navigate(`/articles/${a.id}`)}
              >
                <div className="search-result-body">
                  <div className="search-result-meta">
                    {a.category && (
                      <span
                        className="cat-badge"
                        style={{ background: CATEGORY_COLOR[a.category] ?? '#64748b' }}
                      >
                        {a.category}
                      </span>
                    )}
                    <span className="article-time">{timeAgo(a.publishedAt)}</span>
                    {a.source && <span className="article-source">{a.source}</span>}
                  </div>
                  <h3
                    className={`search-result-title${read ? ' title-read' : ''}`}
                    dangerouslySetInnerHTML={{ __html: highlight(a.title, q) }}
                  />
                  {a.summary && (
                    <p
                      className="search-result-summary-text"
                      dangerouslySetInnerHTML={{ __html: highlight(a.summary, q) }}
                    />
                  )}
                </div>
              </div>
              )
            })}
          </div>
        )}

        {!isLoading && articles.length > 0 && hasMore && (
          <div className="search-more-wrap">
            <button className="search-more-btn" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? '불러오는 중...' : `더 보기 (${articles.length.toLocaleString()} / ${total.toLocaleString()})`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
