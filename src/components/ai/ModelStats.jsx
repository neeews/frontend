import { formatCount, formatShortDate } from '../../utils/aiFormat'
import { timeAgo } from '../../utils/time'

// 모델 통계 줄: ♥ 좋아요 · ↓ 다운로드 · 출시.
// dateStyle: 'ago'(3시간 전) | 'short'(11.3). stacked: 오른쪽 열에 세로로 쌓는다.
export default function ModelStats({ model, likesOnly = false, dateStyle = 'ago', stacked = false }) {
  const released = model.releasedAt
    ? (dateStyle === 'short' ? formatShortDate(model.releasedAt) : timeAgo(model.releasedAt))
    : ''

  return (
    <p className={`ai-stats${stacked ? ' ai-stats--stack' : ''}`}>
      <span className="ai-stat">
        <span className="ai-stat-icon" aria-hidden="true">{'♥︎'}</span>
        <span className="sr-only">좋아요</span>
        <span className="ai-stat-num">{formatCount(model.likes)}</span>
      </span>
      {!likesOnly && (
        <span className="ai-stat">
          <span className="ai-stat-icon" aria-hidden="true">↓</span>
          <span className="sr-only">다운로드</span>
          <span className="ai-stat-num">{formatCount(model.downloads)}</span>
        </span>
      )}
      {!likesOnly && released && (
        <span className="ai-stat">
          <span className={dateStyle === 'short' ? 'ai-stat-num' : undefined}>{released}</span> 출시
        </span>
      )}
    </p>
  )
}
