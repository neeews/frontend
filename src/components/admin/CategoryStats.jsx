import { useMemo } from 'react'
import { categoryKind, formatNumber, formatRunTime, summarizeStats, toIso } from './adminFormat'

function percentText(count, total) {
  if (!total) return '0%'
  const pct = (count / total) * 100
  if (pct > 0 && pct < 0.1) return '0.1% 미만'
  return `${pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)}%`
}

function BarRow({ row, max, total }) {
  const kind = categoryKind(row.category)
  // 몇 건 안 되는 값도 막대가 보이게 최소 폭을 둔다.
  const width = max ? Math.max((row.count / max) * 100, 0.6) : 0
  const isNull = row.category === '(null)'
  return (
    <li className={`collect-bar-row collect-bar-row--${kind}`}>
      <span className="collect-bar-label">
        <span className={isNull ? 'collect-bar-name collect-bar-name--null' : 'collect-bar-name'}>
          {row.category}
        </span>
        {isNull && <span className="collect-bar-note">카테고리 없음</span>}
      </span>
      <span className="collect-bar-track" aria-hidden="true">
        <span className="collect-bar-fill" style={{ width: `${width}%` }} />
      </span>
      <span className="collect-bar-num">
        <strong>{formatNumber(row.count)}</strong>
        <span>{percentText(row.count, total)}</span>
      </span>
    </li>
  )
}

export default function CategoryStats({ stats, loading, onReload }) {
  const list = stats?.list ?? null
  const summary = useMemo(() => summarizeStats(list), [list])
  const regular = summary.rows.filter(r => ['news', 'ai'].includes(categoryKind(r.category)))
  // '종합'은 수집 중단 매체의 기존 기사 값이라 정규화해도 남는다. 정규화 대상과 섞지 않고 중립 막대로 따로 보인다.
  const legacy = summary.rows.filter(r => categoryKind(r.category) === 'legacy')
  const odd = summary.rows.filter(r => categoryKind(r.category) === 'odd')
  const hasData = list !== null

  return (
    <section className="admin-section collect-dist" aria-labelledby="collect-dist-title" aria-busy={loading}>
      <div className="admin-section-header collect-dist-header">
        <h2 id="collect-dist-title">카테고리 분포</h2>
        <div className="collect-dist-tools">
          {stats?.at && (
            <span className="collect-dist-time">
              <time dateTime={toIso(stats.at)}>{formatRunTime(stats.at)}</time> 기준
            </span>
          )}
          <button type="button" className="btn-retry collect-small-btn" onClick={onReload} disabled={loading}>
            {loading ? '불러오는 중...' : '새로고침'}
          </button>
        </div>
      </div>

      <p className="collect-lead">
        저장된 기사를 카테고리 값별로 센 결과예요. 7개 뉴스 분야와 AI/개발이 아닌 값이 보이면
        아래 <strong>카테고리 정규화</strong>로 맞출 대상이에요. 단 ‘종합’은 정규화해도 남는 값이라 따로 보여요.
      </p>

      <ul className="collect-legend" aria-label="막대 색 설명">
        <li><span className="collect-legend-swatch collect-legend-swatch--news" aria-hidden="true" />뉴스 분야</li>
        <li><span className="collect-legend-swatch collect-legend-swatch--ai" aria-hidden="true" />AI/개발</li>
        {legacy.length > 0 && (
          <li><span className="collect-legend-swatch collect-legend-swatch--legacy" aria-hidden="true" />수집 중단 매체</li>
        )}
        <li><span className="collect-legend-swatch collect-legend-swatch--odd" aria-hidden="true" />정규화 대상</li>
      </ul>

      {stats?.error && (
        <div className="collect-alert" role="alert">
          <p className="collect-alert-main">
            {hasData ? '새로 불러오지 못했어요. 아래는 이전에 불러온 분포예요.' : '분포를 불러오지 못했어요.'}
          </p>
          <p className="collect-alert-sub">
            {stats.error.error}{stats.error.hint ? ` — ${stats.error.hint}` : ''}
          </p>
          <button type="button" className="text-btn" onClick={onReload} disabled={loading}>다시 시도</button>
        </div>
      )}

      {!hasData && loading && <p className="collect-placeholder">불러오는 중...</p>}

      {hasData && summary.rows.length === 0 && (
        <p className="collect-placeholder">아직 저장된 기사가 없어요. 수집이 한 번 돌고 나면 여기에 분포가 나와요.</p>
      )}

      {hasData && summary.rows.length > 0 && (
        <div className={loading ? 'collect-dist-body is-stale' : 'collect-dist-body'}>
          <dl className="collect-totals">
            <div>
              <dt>전체 기사</dt>
              <dd>{formatNumber(summary.total)}<span>건</span></dd>
            </div>
            <div>
              <dt>카테고리 값</dt>
              <dd>{formatNumber(summary.rows.length)}<span>개</span></dd>
            </div>
            <div className={summary.oddValues ? 'collect-totals-odd' : 'collect-totals-ok'}>
              <dt>정규화 대상</dt>
              <dd>
                {formatNumber(summary.oddCount)}<span>건</span>
                {summary.oddValues > 0 && <small>{summary.oddValues}개 값</small>}
              </dd>
            </div>
          </dl>

          <ul className="collect-bars" aria-label="분야별 기사 수">
            {regular.map(row => (
              <BarRow key={row.category} row={row} max={summary.max} total={summary.total} />
            ))}
          </ul>

          {legacy.length > 0 && (
            <div className="collect-legacy">
              <h3 className="collect-legacy-title">
                <span className="collect-legacy-tag">정규화 대상 아님</span>
                수집 중단 매체 값 {legacy.length}개
              </h3>
              <p className="collect-legacy-note">
                수집 중단 매체(연합·동아·경향 종합판)의 기존 기사라 정규화해도 남아요.
              </p>
              <ul className="collect-bars" aria-label="수집 중단 매체 값별 기사 수">
                {legacy.map(row => (
                  <BarRow key={row.category} row={row} max={summary.max} total={summary.total} />
                ))}
              </ul>
            </div>
          )}

          {odd.length > 0 ? (
            <div className="collect-odd">
              <h3 className="collect-odd-title">
                <span className="collect-odd-tag">정규화 대상</span>
                분야가 아닌 값 {odd.length}개
              </h3>
              <ul className="collect-bars" aria-label="정규화 대상 값별 기사 수">
                {odd.map(row => (
                  <BarRow key={row.category} row={row} max={summary.max} total={summary.total} />
                ))}
              </ul>
            </div>
          ) : (
            <p className="collect-clean-note">
              {legacy.length > 0
                ? '‘종합’ 말고는 모든 기사가 7개 분야와 AI/개발로 나뉘어 있어요. 정규화할 필요가 없어요.'
                : '모든 기사가 7개 분야와 AI/개발로 나뉘어 있어요. 정규화할 필요가 없어요.'}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
