import { useState, useEffect, useCallback } from 'react'
import { adminApi } from '../api/admin'

// 403 은 관리자 권한이 없거나 토큰이 만료된 경우다. 상태코드만 띄우면 무엇을 해야 할지 알 수 없다.
function describeError(err) {
  const message = err?.message || '요청이 실패했습니다.'
  if (message.includes('403') || message.includes('401')) {
    return '관리자 권한이 없거나 로그인이 만료됐습니다. 다시 로그인한 뒤 시도해 주세요.'
  }
  return message
}

export default function VisitorsPanel() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(() => {
    setLoading(true)
    setError('')
    adminApi.getVisitStats()
      .then(setStats)
      .catch(err => setError(describeError(err)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h2>방문자 통계</h2>
        <button className="btn-retry" onClick={fetchStats} disabled={loading}>
          {loading ? '불러오는 중...' : '새로고침'}
        </button>
      </div>

      {loading && !stats && <div className="admin-loading">불러오는 중...</div>}

      {error && (
        <div className="admin-error">
          <p>{error}</p>
          <button className="btn-retry" onClick={fetchStats}>다시 시도</button>
        </div>
      )}

      {stats && (
        <>
          <div className="admin-stats visitors-stats">
            <div className="stat-card">
              <div className="stat-label">오늘 방문자</div>
              <div className="stat-value">{stats.today.toLocaleString('ko-KR')}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">전체 누적 방문자</div>
              <div className="stat-value">{stats.total.toLocaleString('ko-KR')}</div>
            </div>
          </div>
          <p className="visitors-note">
            같은 브라우저로 하루에 여러 번 들어와도 1회만 집계됩니다.
          </p>
        </>
      )}
    </div>
  )
}
