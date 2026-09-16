import { useState, useEffect, useCallback } from 'react'
import { adminApi } from '../api/admin'

const REFRESH_INTERVAL_MS = 15000
const HISTORY_LIMIT = 30

// 서버 stage.name → 화면에 보여줄 한국어 이름
const STAGE_LABEL = {
  rss: 'RSS 수집',
  importance: '중요도 판정',
  summary: 'AI 요약',
}

const STATUS_LABEL = { UP: '정상', WARN: '주의', DOWN: '장애' }

function formatDateTime(iso) {
  if (!iso) return '기록 없음'
  return new Date(iso).toLocaleString('ko-KR', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

// 403 은 관리자 권한이 없거나 토큰이 만료된 경우다. 상태코드만 띄우면 무엇을 해야 할지 알 수 없다.
function describeError(err) {
  const message = err?.message || '요청이 실패했습니다.'
  if (message.includes('403') || message.includes('401')) {
    return '관리자 권한이 없거나 로그인이 만료됐습니다. 다시 로그인한 뒤 시도해 주세요.'
  }
  return message
}

export default function HealthPanel() {
  const [data, setData] = useState(null) // { status, checkedAt, stages: [...] }
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [history, setHistory] = useState([])

  const check = useCallback(async () => {
    setChecking(true)
    try {
      const res = await adminApi.getHealth()
      setData(res)
      setError('')
      setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), { status: res.status, at: Date.now() }])
    } catch (err) {
      setError(describeError(err))
      setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), { status: 'DOWN', at: Date.now() }])
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => { check() }, [check])

  useEffect(() => {
    if (!autoRefresh) return
    const id = setInterval(check, REFRESH_INTERVAL_MS)
    return () => clearInterval(id)
  }, [autoRefresh, check])

  const loadingFirst = data === null && !error
  const overall = data?.status?.toLowerCase()

  return (
    <div className="admin-section health-panel">
      <div className="admin-section-header">
        <h2>헬스체크</h2>
        <div className="health-controls">
          <label className="health-auto-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
            />
            15초마다 자동 확인
          </label>
          <button className="btn-retry" onClick={check} disabled={checking}>
            {checking ? '확인 중...' : '지금 확인'}
          </button>
        </div>
      </div>

      {loadingFirst && <div className="admin-loading">확인하는 중...</div>}

      {error && !data && (
        <div className="admin-error">
          <p>{error}</p>
          <button className="btn-retry" onClick={check}>다시 시도</button>
        </div>
      )}

      {data && (
        <>
          <div className={`health-status-card ${overall}`}>
            <span className={`health-dot ${overall}`} />
            <div className="health-status-main">
              <div className="health-status-label">
                뉴스 파이프라인 {STATUS_LABEL[data.status] ?? data.status}
              </div>
              <div className="health-status-sub">확인 시각 {formatDateTime(data.checkedAt)}</div>
              {error && <div className="health-error-msg">최신 확인 실패: {error}</div>}
            </div>
          </div>

          <div className="health-stages">
            {data.stages.map(stage => {
              const s = stage.status.toLowerCase()
              return (
                <div key={stage.name} className={`health-stage-card ${s}`}>
                  <div className="health-stage-head">
                    <span className={`health-dot small ${s}`} />
                    <span className="health-stage-name">{STAGE_LABEL[stage.name] ?? stage.name}</span>
                    <span className={`health-stage-badge ${s}`}>{STATUS_LABEL[stage.status] ?? stage.status}</span>
                  </div>
                  <p className="health-stage-message">{stage.message}</p>
                  <div className="health-stage-meta">
                    <span>마지막 성공 {formatDateTime(stage.lastSuccessAt)}</span>
                    {stage.backlog != null && <span>대기 {stage.backlog}건</span>}
                  </div>
                </div>
              )
            })}
          </div>

          {history.length > 0 && (
            <div className="health-history">
              <div className="health-history-label">최근 확인 기록</div>
              <div className="health-history-bars">
                {history.map(h => (
                  <span
                    key={h.at}
                    className={`health-bar ${h.status.toLowerCase()}`}
                    title={`${new Date(h.at).toLocaleTimeString('ko-KR', { hour12: false })} · ${STATUS_LABEL[h.status] ?? h.status}`}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
