import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { adminApi } from '../api/admin'
import LabelingPanel from '../components/LabelingPanel'
import HealthPanel from '../components/HealthPanel'
import VisitorsPanel from '../components/VisitorsPanel'
import CollectPanel from '../components/admin/CollectPanel'
import BriefingPanel from '../components/admin/BriefingPanel'
import '../styles/admin.css'

// key 는 주소의 ?tab= 값이다. 이모지 아이콘은 잉크·종이 체계와 맞지 않아 글자만 둔다.
const NAV_ITEMS = [
  { key: 'suggestions', label: '건의함', available: true },
  { key: 'labeling', label: '중요도 라벨링', available: true },
  { key: 'health', label: '헬스체크', available: true },
  { key: 'briefing', label: '아침 브리핑', available: true },
  { key: 'collect', label: '수집 관리', available: true },
  { key: 'visitors', label: '방문자 통계', available: true },
  { key: 'members', label: '회원 관리', available: false },
  { key: 'settings', label: '설정', available: false },
]

const DEFAULT_TAB = 'suggestions'
// 수집 작업이 끝난 뒤 사이드바에 '완료'/'실패'를 보여 주는 시간
const FLASH_MS = 6000
const AVAILABLE_KEYS = new Set(NAV_ITEMS.filter(n => n.available).map(n => n.key))

const FILTERS = [
  { key: 'ALL', label: '전체' },
  { key: 'PENDING', label: '미처리' },
  { key: 'IN_PROGRESS', label: '처리 중' },
  { key: 'RESOLVED', label: '처리 완료' },
]

const STATUS_LABEL = {
  PENDING: '미처리',
  IN_PROGRESS: '처리 중',
  RESOLVED: '처리 완료',
}

function SuggestionItem({ item, onStatusChange, onDelete }) {
  const [expanded, setExpanded] = useState(false)

  const nextStatus = item.status === 'PENDING'
    ? 'IN_PROGRESS'
    : item.status === 'IN_PROGRESS'
      ? 'RESOLVED'
      : null

  const nextLabel = nextStatus === 'IN_PROGRESS' ? '처리 중으로' : '처리 완료'

  return (
    <div className="suggestion-item">
      <div className="suggestion-row" onClick={() => setExpanded(v => !v)}>
        <div className="suggestion-meta">
          <div className="suggestion-author-row">
            <span className="suggestion-author">{item.userEmail ?? '알 수 없음'}</span>
            <span className="suggestion-date">
              {new Date(item.createdAt).toLocaleDateString('ko-KR', {
                year: 'numeric', month: '2-digit', day: '2-digit',
              })}
            </span>
            <span className={`status-badge ${item.status}`}>
              {STATUS_LABEL[item.status] ?? item.status}
            </span>
          </div>
          <p className="suggestion-preview">{item.content}</p>
        </div>
        <div className="suggestion-actions" onClick={e => e.stopPropagation()}>
          {nextStatus && (
            <button
              className="btn-resolve"
              onClick={() => onStatusChange(item.id, nextStatus)}
            >
              {nextLabel}
            </button>
          )}
          <button className="btn-delete" onClick={() => onDelete(item.id)}>
            삭제
          </button>
        </div>
        <span className={`chevron${expanded ? ' open' : ''}`}>▼</span>
      </div>
      {expanded && (
        <div className="suggestion-detail">{item.content}</div>
      )}
    </div>
  )
}

function SuggestionsPanel() {
  const [suggestions, setSuggestions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('ALL')

  const fetchSuggestions = () => {
    setIsLoading(true)
    setError(null)
    adminApi.getSuggestions()
      .then(data => {
        const list = Array.isArray(data) ? data : (data?.suggestions ?? data?.content ?? [])
        setSuggestions(list)
      })
      .catch(err => setError(err.message))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => { fetchSuggestions() }, [])

  const handleStatusChange = async (id, status) => {
    try {
      await adminApi.updateSuggestionStatus(id, status)
      setSuggestions(prev => prev.map(s => s.id === id ? { ...s, status } : s))
    } catch (err) {
      alert(err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('이 건의사항을 삭제하시겠습니까?')) return
    try {
      await adminApi.deleteSuggestion(id)
      setSuggestions(prev => prev.filter(s => s.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  const filtered = useMemo(() => {
    if (filter === 'ALL') return suggestions
    return suggestions.filter(s => s.status === filter)
  }, [suggestions, filter])

  const pendingCount = suggestions.filter(s => s.status === 'PENDING').length
  const inProgressCount = suggestions.filter(s => s.status === 'IN_PROGRESS').length
  const resolvedCount = suggestions.filter(s => s.status === 'RESOLVED').length

  return (
    <>
      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-label">전체 건의사항</div>
          <div className="stat-value">{suggestions.length}</div>
        </div>
        <div className="stat-card pending">
          <div className="stat-label">미처리</div>
          <div className="stat-value">{pendingCount}</div>
        </div>
        <div className="stat-card in-progress">
          <div className="stat-label">처리 중</div>
          <div className="stat-value">{inProgressCount}</div>
        </div>
        <div className="stat-card resolved">
          <div className="stat-label">처리 완료</div>
          <div className="stat-value">{resolvedCount}</div>
        </div>
      </div>

      <div className="admin-section">
        <div className="admin-section-header">
          <h2>건의사항 목록</h2>
          <div className="filter-tabs">
            {FILTERS.map(f => (
              <button
                key={f.key}
                className={`filter-tab${filter === f.key ? ' active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading && <div className="admin-loading">불러오는 중...</div>}

        {error && (
          <div className="admin-error">
            <p>{error}</p>
            <button className="btn-retry" onClick={fetchSuggestions}>다시 시도</button>
          </div>
        )}

        {!isLoading && !error && (
          filtered.length === 0 ? (
            <div className="suggestion-empty">건의사항이 없습니다.</div>
          ) : (
            <div className="suggestion-list">
              {filtered.map(item => (
                <SuggestionItem
                  key={item.id}
                  item={item}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )
        )}
      </div>
    </>
  )
}

export default function AdminPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const activeNav = AVAILABLE_KEYS.has(tabParam) ? tabParam : DEFAULT_TAB

  // 수집 작업은 응답까지 몇 분 걸린다. 다른 메뉴를 보는 사이 결과를 잃지 않게 한 번 연 뒤로는 숨겨 두기만 한다.
  // 아침 브리핑도 테스트 발송 중에 메뉴를 옮겨도 결과가 남게 같은 방식으로 둔다.
  const [keepCollect, setKeepCollect] = useState(activeNav === 'collect')
  const [keepBriefing, setKeepBriefing] = useState(activeNav === 'briefing')
  const [collectBusy, setCollectBusy] = useState(false)
  // 작업이 끝난 뒤 사이드바에 잠깐 보이는 'ok' | 'fail'
  const [collectFlash, setCollectFlash] = useState(null)
  // 수집 메뉴 밖에 있을 때 결과는 숨은 영역에만 생기므로, 숨지 않는 알림 영역에 한 줄 넣어 읽어 준다.
  const [announcement, setAnnouncement] = useState('')

  // 실행 중에 시작한 작업의 콜백이 끝날 때의 메뉴를 알 수 있게 ref 로 둔다.
  const activeNavRef = useRef(activeNav)
  useEffect(() => { activeNavRef.current = activeNav }, [activeNav])

  const flashTimerRef = useRef(null)
  useEffect(() => () => clearTimeout(flashTimerRef.current), [])

  const handleCollectBusy = useCallback(value => {
    if (value) {
      clearTimeout(flashTimerRef.current)
      setCollectFlash(null)
    }
    setCollectBusy(value)
  }, [])

  const handleTaskDone = useCallback(record => {
    clearTimeout(flashTimerRef.current)
    setCollectFlash(record.ok ? 'ok' : 'fail')
    flashTimerRef.current = setTimeout(() => setCollectFlash(null), FLASH_MS)
    if (activeNavRef.current !== 'collect') {
      setAnnouncement(record.ok
        ? `수집 작업이 끝났어요. ${record.title}: ${record.summary}`
        : `수집 작업이 실패했어요: ${record.title} — ${record.summary}`)
    }
  }, [])

  const goHome = () => {
    if (collectBusy && !window.confirm('수집 작업이 아직 진행 중이에요. 떠나도 서버 작업은 계속되지만 이 화면에서 결과를 받지 못해요. 떠날까요?')) return
    navigate('/')
  }

  const selectTab = key => {
    if (!AVAILABLE_KEYS.has(key)) return
    if (key === 'collect') setKeepCollect(true)
    if (key === 'briefing') setKeepBriefing(true)
    // 새 알림이 같은 문장이어도 다시 읽히게, 메뉴를 옮길 때 이전 알림을 비운다.
    setAnnouncement('')
    const next = new URLSearchParams(searchParams)
    if (key === DEFAULT_TAB) next.delete('tab')
    else next.set('tab', key)
    setSearchParams(next, { replace: true })
  }

  const available = NAV_ITEMS.filter(n => n.available)
  const upcoming = NAV_ITEMS.filter(n => !n.available)
  const showCollect = activeNav === 'collect' || keepCollect
  const showBriefing = activeNav === 'briefing' || keepBriefing

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-header-inner">
          <div className="admin-header-left">
            <h1>관리자 페이지</h1>
            <span className="admin-badge">ADMIN</span>
          </div>
          <button className="admin-home-btn" onClick={goHome}>
            ← 홈으로
          </button>
        </div>
      </header>

      <div className="admin-body">
        <nav className="admin-sidebar" aria-label="관리 메뉴">
          <ul className="admin-nav-list">
            {available.map(item => (
              <li key={item.key}>
                <button
                  type="button"
                  className={`admin-nav-item${activeNav === item.key ? ' active' : ''}`}
                  aria-current={activeNav === item.key ? 'page' : undefined}
                  onClick={() => selectTab(item.key)}
                >
                  <span className="nav-label">{item.label}</span>
                  {item.key === 'collect' && collectBusy && (
                    <span className="admin-nav-running">실행 중</span>
                  )}
                  {item.key === 'collect' && !collectBusy && collectFlash && (
                    <span className={`admin-nav-running admin-nav-running--${collectFlash}`}>
                      {collectFlash === 'ok' ? '완료' : '실패'}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {upcoming.length > 0 && (
            <div className="admin-nav-upcoming">
              <p className="admin-nav-group">준비 중</p>
              <ul className="admin-nav-list">
                {upcoming.map(item => (
                  <li key={item.key}>
                    <span className="admin-nav-item disabled" aria-disabled="true">
                      <span className="nav-label">{item.label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        <main className="admin-content">
          {activeNav === 'suggestions' && <SuggestionsPanel />}
          {activeNav === 'labeling' && <LabelingPanel />}
          {activeNav === 'health' && <HealthPanel />}
          {showBriefing && (
            <div className="admin-keep" hidden={activeNav !== 'briefing'}>
              <BriefingPanel />
            </div>
          )}
          {showCollect && (
            <div className="admin-keep" hidden={activeNav !== 'collect'}>
              <CollectPanel onBusyChange={handleCollectBusy} onTaskDone={handleTaskDone} />
            </div>
          )}
          {activeNav === 'visitors' && <VisitorsPanel />}
        </main>
      </div>

      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    </div>
  )
}
