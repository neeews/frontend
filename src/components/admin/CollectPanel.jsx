import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { adminApi } from '../../api/admin'
import { NEWS_SOURCE_LIST, RSS_RULES } from '../../constants/newsSources'
import CategoryStats from './CategoryStats'
import {
  describeAdminError, formatDuration, formatNumber, formatRunTime, summarizeStats, toIso,
} from './adminFormat'

// 마지막 실행 결과는 새로고침해도 남게 이 브라우저에 둔다. 없거나 막혀 있어도 화면은 그대로 돈다.
const STORAGE_KEY = 'neeews.admin.collect.lastRuns'
// 실행 중인 작업 { id, startedAt }. 관리자 화면을 떠났다 돌아와도 같은 작업을 겹쳐 돌리지 않게 남겨 둔다.
const RUNNING_KEY = 'neeews.admin.collect.running'
// 이보다 오래된 실행 기록은 응답을 받지 못하고 끊긴 것으로 보고 무시한다.
const STALE_LOCK_MS = 10 * 60 * 1000
const STALE_POLL_MS = 3000
const CONFIRM_WORD = '정규화'
// 전체 수집은 이 시간이 지나도 끝나지 않으면 '오래 걸린다'는 안내를 덧붙인다.
const SLOW_AFTER_MS = 90 * 1000

const ACTIVE_SOURCES = NEWS_SOURCE_LIST.filter(s => !s.deprecated)
const SOURCE_BY_KEY = Object.fromEntries(NEWS_SOURCE_LIST.map(s => [s.key, s]))
const SOURCE_GROUPS = (() => {
  const groups = new Map()
  for (const source of NEWS_SOURCE_LIST) {
    if (!groups.has(source.category)) groups.set(source.category, [])
    groups.get(source.category).push(source)
  }
  return [...groups]
})()

const TASK_TITLE = {
  syncAll: '지금 전체 수집',
  source: '매체별 수집·재크롤링',
  cleanTitles: '제목 정리',
  normalize: '카테고리 정규화',
}

const sourceLabel = key => {
  const source = SOURCE_BY_KEY[key]
  return source ? `${source.name}(${source.category})` : key
}

function loadLastRuns() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

// 상태(setLastRuns)와 따로 바로 저장한다. 결과가 오기 전에 화면을 떠나 컴포넌트가 사라져도 기록은 남는다.
// 그사이 다른 화면이 저장한 기록을 덮지 않게 저장된 값을 다시 읽어 합친다.
function saveLastRun(id, record) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadLastRuns(), [id]: record }))
  } catch { /* 저장 못 해도 화면에는 남는다 */ }
}

function readRunningLock() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RUNNING_KEY) ?? 'null')
    return parsed && TASK_TITLE[parsed.id] && Number.isFinite(parsed.startedAt) ? parsed : null
  } catch {
    return null
  }
}

function writeRunningLock(lock) {
  try { localStorage.setItem(RUNNING_KEY, JSON.stringify(lock)) } catch { /* 잠금을 못 남겨도 이 화면 안에서는 막힌다 */ }
}

// startedAt 이 주어지면 그 실행의 잠금일 때만 지운다(그사이 다른 실행이 새로 잡았을 수 있다).
function clearRunningLock(startedAt) {
  try {
    const current = readRunningLock()
    if (startedAt == null || !current || current.startedAt === startedAt) localStorage.removeItem(RUNNING_KEY)
  } catch { /* 지우지 못하면 10분 뒤 무시된다 */ }
}

// 마운트할 때 한 번 읽는다. 10분 안에 시작한 실행이 남아 있으면 그 작업이 서버에서 아직 돌고 있을 수 있다.
function loadStaleRun() {
  const lock = readRunningLock()
  const age = lock ? Date.now() - lock.startedAt : -1
  if (!lock || age < 0 || age >= STALE_LOCK_MS) {
    clearRunningLock(lock?.startedAt)
    return null
  }
  return lock
}

const pad2 = v => String(v).padStart(2, '0')
const formatClock = ms => {
  const d = new Date(ms)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

// 작업마다 성공 결과를 사람이 읽을 문장으로 바꾼다. 기록에는 숫자만 두고 문장은 여기서 만든다.
function describeSuccess(id, record) {
  const n = record.count ?? 0
  const count = formatNumber(n)
  if (id === 'syncAll') {
    return n > 0
      ? { text: `새 기사 ${count}건` }
      : {
        text: '새 기사 0건',
        hint: "그사이 올라온 기사가 없었거나 피드를 읽지 못했어요. 읽지 못한 매체는 서버 로그에 '[RSS] … 수집 실패'로 남아요.",
      }
  }
  if (id === 'source') {
    const who = sourceLabel(record.sourceKey)
    if (record.action === 'recrawl') {
      if (n === 0) return { text: `${who} 재크롤링 · 채운 본문 없음`, hint: '다시 채울 기사가 없거나 원문 사이트에서 본문을 찾지 못했어요.' }
      return {
        text: `${who} 재크롤링 · 본문 ${count}건 채움`,
        hint: n >= RSS_RULES.recrawlMaxPerRun ? `한 번에 ${RSS_RULES.recrawlMaxPerRun}건까지만 해요. 더 남았을 수 있으니 한 번 더 누르세요.` : null,
      }
    }
    return n > 0
      ? { text: `${who} 수집 · 새 기사 ${count}건` }
      : {
        text: `${who} 수집 · 새 기사 0건`,
        hint: SOURCE_BY_KEY[record.sourceKey]?.deprecated
          ? '수집이 중단된 피드라 새 기사가 나오지 않아요.'
          : "새 기사가 없었거나 피드를 읽지 못했어요. 서버 로그의 '[RSS]' 줄을 확인하세요.",
      }
  }
  if (id === 'cleanTitles') {
    return n > 0 ? { text: `제목 ${count}건 정리` } : { text: '정리할 제목이 없었어요' }
  }
  if (id === 'normalize') {
    return n > 0
      ? { text: `카테고리 ${count}건 정규화`, hint: '카테고리 분포를 새로 불러왔어요.' }
      : { text: '바꿀 카테고리가 없었어요' }
  }
  return { text: `${count}건` }
}

// 다른 메뉴에 있을 때 화면 밖 알림(AdminPage)에 넣을 한 줄
function summarize(id, record) {
  return record.ok ? describeSuccess(id, record).text : record.error
}

// ── 작업 카드 ──
function TaskCard({ index, title, tone, tag, titleId, children }) {
  return (
    <article className={tone === 'danger' ? 'collect-card collect-card--danger' : 'collect-card'} aria-labelledby={titleId}>
      <header className="collect-card-head">
        <span className="collect-card-num" aria-hidden="true">{String(index).padStart(2, '0')}</span>
        <h3 id={titleId} className="collect-card-title">{title}</h3>
        {tag && <span className={tone === 'danger' ? 'collect-card-tag collect-card-tag--danger' : 'collect-card-tag'}>{tag}</span>}
      </header>
      <div className="collect-card-body">{children}</div>
    </article>
  )
}

// 실행 중 표시 + 결과 줄. 경과 초는 매초 바뀌어 읽어 주면 시끄러우므로 live 영역 밖에 둔다.
function TaskStatus({ id, running, elapsed, record: stored, lockedBy, slowHint }) {
  // 브라우저에 남은 옛 기록이 모양이 다르면 없던 것으로 본다.
  const record = stored && typeof stored === 'object' && typeof stored.ok === 'boolean' ? stored : null
  const ok = record?.ok
  const success = ok ? describeSuccess(id, record) : null
  return (
    <div className="collect-status">
      {running && (
        <div className="collect-progress">
          <span className="collect-progress-bar" aria-hidden="true"><span /></span>
          <p className="collect-progress-text">
            <span className="collect-mono">{formatDuration(elapsed)}</span> 지남
            {slowHint && elapsed > SLOW_AFTER_MS && <> · {slowHint}</>}
          </p>
        </div>
      )}

      <div role="status" aria-live="polite" className="collect-live">
        {running && <span className="sr-only">‘{TASK_TITLE[id]}’ 작업을 시작했어요. 끝나면 결과를 알려 드려요.</span>}
        {!running && record && (
          <div className={ok ? 'collect-result' : 'collect-result collect-result--error'}>
            <p className="collect-result-meta">
              <span className="collect-result-label">{ok ? '마지막 실행' : '실패'}</span>
              <time dateTime={toIso(record.at)}>{formatRunTime(record.at)}</time>
              {record.ms != null && <span>{formatDuration(record.ms)} 걸림</span>}
            </p>
            <p className="collect-result-main">{ok ? success.text : record.error}</p>
            {(ok ? success.hint : record.hint) && (
              <p className="collect-result-hint">{ok ? success.hint : record.hint}</p>
            )}
          </div>
        )}
      </div>

      {!running && !record && <p className="collect-result-none">아직 실행한 기록이 없어요.</p>}
      {lockedBy && <p className="collect-locked">‘{lockedBy}’ 작업이 끝나면 실행할 수 있어요.</p>}
    </div>
  )
}

export default function CollectPanel({ onBusyChange, onTaskDone }) {
  const uid = useId()
  const ids = {
    syncAll: `${uid}-sync-all`,
    source: `${uid}-source`,
    sourceSelect: `${uid}-source-select`,
    sourceNote: `${uid}-source-note`,
    cleanTitles: `${uid}-clean`,
    normalize: `${uid}-normalize`,
    normalizeWarn: `${uid}-normalize-warn`,
    normalizeInput: `${uid}-normalize-input`,
  }

  // ── 카테고리 분포 ── '어느 요청의 결과인지'를 담아 두고 로딩 여부는 렌더 중에 판단한다.
  const [statsRequest, setStatsRequest] = useState(0)
  const [stats, setStats] = useState(null) // { request, list, at, error }

  useEffect(() => {
    let cancelled = false
    adminApi.getCategoryStats()
      .then(list => {
        if (!cancelled) setStats({ request: statsRequest, list: Array.isArray(list) ? list : [], at: Date.now(), error: null })
      })
      .catch(err => {
        if (!cancelled) {
          setStats(prev => ({ request: statsRequest, list: prev?.list ?? null, at: prev?.at ?? null, error: describeAdminError(err) }))
        }
      })
    return () => { cancelled = true }
  }, [statsRequest])

  const statsLoading = stats?.request !== statsRequest
  const reloadStats = () => setStatsRequest(n => n + 1)
  const statsSummary = useMemo(() => (stats?.list ? summarizeStats(stats.list) : null), [stats])

  // ── 작업 실행 ── 한 번에 하나만 돌린다. 무거운 작업이 겹치면 DB 부담이 커진다.
  const runningRef = useRef(null)
  const [running, setRunning] = useState(null) // { id, action, startedAt }
  const [now, setNow] = useState(0)
  const [lastRuns, setLastRuns] = useState(loadLastRuns)
  // 이전에 이 화면(또는 다른 탭)에서 시작해 아직 끝났다는 기록이 없는 실행. 있으면 버튼을 잠근다.
  const [staleRun, setStaleRun] = useState(loadStaleRun)
  const tasksTitleRef = useRef(null)

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [running])

  // 이전 실행이 끝나면(잠금이 지워지면) 저장된 결과를 다시 읽어 잠금을 푼다. 10분이 지나면 끊긴 것으로 보고 푼다.
  useEffect(() => {
    if (!staleRun) return
    const timer = setInterval(() => {
      const current = readRunningLock()
      const nowMs = Date.now()
      const expired = nowMs - staleRun.startedAt >= STALE_LOCK_MS
      if (current?.startedAt === staleRun.startedAt && !expired) return
      if (expired) clearRunningLock(staleRun.startedAt)
      const runs = loadLastRuns()
      setLastRuns(runs)
      // 그사이 다른 탭이 새 작업을 시작했다면 그 실행으로 잠금을 옮긴다.
      const fresh = current && current.startedAt !== staleRun.startedAt && nowMs - current.startedAt < STALE_LOCK_MS
      setStaleRun(fresh ? current : null)
      const record = runs[staleRun.id]
      if (!expired && record && typeof record.ok === 'boolean' && record.at >= staleRun.startedAt) {
        onTaskDone?.({ ...record, id: staleRun.id, title: TASK_TITLE[staleRun.id], summary: summarize(staleRun.id, record) })
        if (staleRun.id === 'normalize' && record.ok) setStatsRequest(n => n + 1)
      }
    }, STALE_POLL_MS)
    return () => clearInterval(timer)
  }, [staleRun, onTaskDone])

  const unlockStale = () => {
    clearRunningLock(staleRun?.startedAt)
    setStaleRun(null)
    // 누른 버튼이 사라지므로 초점을 작업 목록 제목으로 옮긴다.
    tasksTitleRef.current?.focus()
  }

  // 요청이 끝나야 결과가 오므로, 도중에 페이지를 떠나면 서버 작업은 계속되지만 결과를 볼 수 없다.
  useEffect(() => {
    if (!running) return
    const warn = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])

  const runTask = async (id, fn, { meta = {}, errorOptions } = {}) => {
    if (runningRef.current || staleRun) return null
    runningRef.current = id
    const startedAt = Date.now()
    writeRunningLock({ id, startedAt })
    setRunning({ id, action: meta.action, startedAt })
    setNow(startedAt)
    onBusyChange?.(true)

    let record
    try {
      record = { ok: true, count: Number(await fn()) || 0 }
    } catch (err) {
      record = { ok: false, ...describeAdminError(err, errorOptions) }
    }
    const at = Date.now()
    record = { ...record, ...meta, at, ms: at - startedAt }

    // 저장·잠금 해제는 상태 갱신과 따로 바로 한다. 그사이 화면을 떠나 이 컴포넌트가 사라졌어도 남는다.
    saveLastRun(id, record)
    clearRunningLock(startedAt)
    runningRef.current = null
    setRunning(null)
    onBusyChange?.(false)
    setLastRuns(prev => ({ ...prev, [id]: record }))
    onTaskDone?.({ ...record, id, title: TASK_TITLE[id], summary: summarize(id, record) })
    return record
  }

  const elapsed = running ? Math.max(0, now - running.startedAt) : 0
  // 진행 중일 때 버튼은 disabled 대신 aria-disabled 로 막는다(누른 버튼의 키보드 초점이 사라지지 않게).
  // 중복 실행은 runTask 첫 줄에서 거른다. 매체를 안 고름·확인 문구 안 씀은 disabled 그대로다.
  const busy = Boolean(running || staleRun)
  const lockedFor = id => {
    if (running) return running.id !== id ? TASK_TITLE[running.id] : null
    return staleRun ? TASK_TITLE[staleRun.id] : null
  }

  // ── 매체별 ──
  const [sourceKey, setSourceKey] = useState('')
  const selected = SOURCE_BY_KEY[sourceKey] ?? null
  const sourceErrorOptions = {
    badRequestHint: '서버가 모르는 매체 이름이에요. 프론트 매체 목록(newsSources.js)이 백엔드 NewsSource 와 맞는지 확인하세요.',
  }
  const runSource = action => {
    if (!sourceKey) return
    runTask('source', () => (action === 'recrawl' ? adminApi.recrawlSource(sourceKey) : adminApi.syncSource(sourceKey)), {
      meta: { action, sourceKey },
      errorOptions: sourceErrorOptions,
    })
  }

  // ── 정규화 ──
  const [confirmText, setConfirmText] = useState('')
  const armed = confirmText.trim() === CONFIRM_WORD
  const runNormalize = async () => {
    if (!armed) return
    const record = await runTask('normalize', adminApi.normalizeCategories)
    if (!record) return
    // 다음 실행도 다시 입력해야 하게 비운다.
    setConfirmText('')
    if (record.ok) reloadStats()
  }

  const totalText = statsSummary ? `${formatNumber(statsSummary.total)}건` : '약 23만 건'

  return (
    <div className="collect-panel">
      <CategoryStats stats={stats} loading={statsLoading} onReload={reloadStats} />

      <section className="collect-tasks" aria-labelledby={`${uid}-tasks`}>
        <div className="collect-tasks-head">
          <h2 id={`${uid}-tasks`} className="collect-tasks-title" ref={tasksTitleRef} tabIndex={-1}>수집 작업</h2>
          <p className="collect-tasks-note">
            가벼운 작업부터 무거운 작업 순서예요. 한 번에 하나씩만 실행되고, 끝날 때까지 응답을 기다려요.
          </p>
        </div>

        {staleRun && (
          <div className="collect-stale" role="status">
            <div className="collect-stale-text">
              <p className="collect-stale-main">
                이전 실행이 아직 서버에서 진행 중일 수 있어요(시작 <time dateTime={toIso(staleRun.startedAt)}>{formatClock(staleRun.startedAt)}</time>)
              </p>
              <p className="collect-stale-sub">
                ‘{TASK_TITLE[staleRun.id]}’ 결과를 받기 전에 화면을 떠났어요. 겹쳐 돌리지 않게 버튼을 잠갔어요.
                끝나면 저절로 풀리고, 시작 뒤 10분이 지나면 무시해요.
              </p>
            </div>
            <button type="button" className="btn btn--line collect-stale-btn" onClick={unlockStale}>잠금 풀기</button>
          </div>
        )}

        {/* a) 지금 전체 수집 */}
        <TaskCard index={1} title="지금 전체 수집" tag="수십 초~몇 분" titleId={ids.syncAll}>
          <div className="collect-card-row">
            <div className="collect-card-text">
              <p className="collect-desc">
                자동 수집이 {RSS_RULES.autoFetchMinutes}분마다 돌고 있어요. 방금 나온 소식을 바로 받아야 할 때만 누르세요.
              </p>
              <ul className="collect-facts">
                <li>수집 중인 {ACTIVE_SOURCES.length}개 매체 (중단된 {NEWS_SOURCE_LIST.length - ACTIVE_SOURCES.length}곳 제외)</li>
                <li>{RSS_RULES.maxEntryAgeDays}일보다 오래된 항목은 건너뛰어요</li>
                <li>새 기사는 본문까지 크롤링해서 오래 걸려요</li>
              </ul>
            </div>
            <div className="collect-card-action">
              <button
                type="button"
                className="btn"
                onClick={() => runTask('syncAll', adminApi.syncAll)}
                aria-disabled={busy || undefined}
                aria-busy={running?.id === 'syncAll' || undefined}
              >
                {running?.id === 'syncAll' ? `수집 중… ${formatDuration(elapsed)}` : '전체 수집 시작'}
              </button>
            </div>
          </div>
          <TaskStatus
            id="syncAll"
            running={running?.id === 'syncAll'}
            elapsed={elapsed}
            record={lastRuns.syncAll}
            lockedBy={lockedFor('syncAll')}
            slowHint="오래 걸리고 있어요. 연결이 끊겨도 서버에서는 계속 수집해요."
          />
        </TaskCard>

        {/* b) 매체별 수집·재크롤링 */}
        <TaskCard index={2} title="매체별 수집·재크롤링" tag="매체 하나" titleId={ids.source}>
          <p className="collect-desc">
            한 매체만 지금 수집하거나, 본문이 비어 보이는 기사를 다시 크롤링해요.
            재크롤링은 최근 {RSS_RULES.recrawlWindowDays}일 기사 중 본문이 {RSS_RULES.recrawlMinBodyLength}자 미만인 것을
            한 번에 최대 {RSS_RULES.recrawlMaxPerRun}건 다시 받아요.
          </p>

          <div className="collect-source-form">
            <label className="collect-field-label" htmlFor={ids.sourceSelect}>매체</label>
            <div className="collect-source-row">
              <select
                id={ids.sourceSelect}
                className="collect-select"
                value={sourceKey}
                onChange={e => setSourceKey(e.target.value)}
                aria-describedby={selected ? ids.sourceNote : undefined}
              >
                <option value="" disabled>매체를 고르세요</option>
                {SOURCE_GROUPS.map(([category, sources]) => (
                  <optgroup key={category} label={category}>
                    {sources.map(s => (
                      <option key={s.key} value={s.key}>
                        {s.name}{s.deprecated ? ' (수집 중단)' : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="collect-source-buttons">
                <button
                  type="button"
                  className="btn"
                  onClick={() => runSource('sync')}
                  disabled={!selected}
                  aria-disabled={busy || undefined}
                  aria-busy={(running?.id === 'source' && running.action === 'sync') || undefined}
                >
                  {running?.id === 'source' && running.action === 'sync' ? '수집 중…' : '이 매체 수집'}
                </button>
                <button
                  type="button"
                  className="btn btn--line"
                  onClick={() => runSource('recrawl')}
                  disabled={!selected}
                  aria-disabled={busy || undefined}
                  aria-busy={(running?.id === 'source' && running.action === 'recrawl') || undefined}
                >
                  {running?.id === 'source' && running.action === 'recrawl' ? '재크롤링 중…' : '본문 재크롤링'}
                </button>
              </div>
            </div>
            {selected && (
              <p id={ids.sourceNote} className="collect-source-note">
                <code className="collect-mono">{selected.key}</code>
                <span>{selected.category}</span>
                {selected.deprecated && (
                  <span className="collect-source-stop">수집 중단 — 새로 받아도 0건이에요. 남은 기사 재크롤링에는 쓸 수 있어요.</span>
                )}
              </p>
            )}
          </div>

          <TaskStatus
            id="source"
            running={running?.id === 'source'}
            elapsed={elapsed}
            record={lastRuns.source}
            lockedBy={lockedFor('source')}
          />
        </TaskCard>

        {/* c) 제목 정리 */}
        <TaskCard index={3} title="제목 정리" tag="여러 번 눌러도 안전" titleId={ids.cleanTitles}>
          <div className="collect-card-row">
            <div className="collect-card-text">
              <p className="collect-desc">
                <code className="collect-mono">&amp;apos;</code> 같은 HTML 엔티티가 남은 제목을 정리해요.
                이미 정리된 제목은 그대로라 여러 번 눌러도 안전해요.
              </p>
            </div>
            <div className="collect-card-action">
              <button
                type="button"
                className="btn btn--line"
                onClick={() => runTask('cleanTitles', adminApi.cleanTitles)}
                aria-disabled={busy || undefined}
                aria-busy={running?.id === 'cleanTitles' || undefined}
              >
                {running?.id === 'cleanTitles' ? '정리 중…' : '제목 정리'}
              </button>
            </div>
          </div>
          <TaskStatus
            id="cleanTitles"
            running={running?.id === 'cleanTitles'}
            elapsed={elapsed}
            record={lastRuns.cleanTitles}
            lockedBy={lockedFor('cleanTitles')}
          />
        </TaskCard>

        {/* d) 카테고리 정규화 — 전체 기사를 한 트랜잭션에서 읽는다. 실수로 누를 수 없게 확인 문구를 받는다. */}
        <TaskCard index={4} title="카테고리 정규화" tone="danger" tag="위험" titleId={ids.normalize}>
          <div id={ids.normalizeWarn} className="collect-warning">
            <p className="collect-warning-lead">
              전체 기사({totalText})를 한 트랜잭션에서 한꺼번에 읽어 옛 세부 카테고리를 7개 분야로 맞춰요.
            </p>
            <ul className="collect-warning-list">
              <li>DB와 서버 메모리에 부담이 크고 몇 분 걸릴 수 있어요.</li>
              <li>트래픽이 적은 시간(새벽)에, 필요할 때 한 번만 실행하세요.</li>
              <li>바뀐 카테고리는 되돌릴 수 없어요.</li>
            </ul>
          </div>

          {statsSummary && (
            statsSummary.oddValues > 0 ? (
              <p className="collect-normalize-target">
                지금 정규화 대상은 <strong>{statsSummary.oddValues}개 값 · {formatNumber(statsSummary.oddCount)}건</strong>이에요.
              </p>
            ) : (
              <p className="collect-normalize-target collect-normalize-target--clean">
                지금 분포에는 정규화 대상이 없어요. 실행할 필요가 없어요.
              </p>
            )
          )}
          {statsSummary?.legacyCount > 0 && (
            <p className="collect-normalize-legacy">
              ‘종합’ {formatNumber(statsSummary.legacyCount)}건은 수집 중단 매체의 기존 기사라 정규화해도 남아요.
              그 매체의 ‘사설’·‘인물일반’ 같은 값은 오히려 ‘종합’으로 바뀌어요.
            </p>
          )}

          <div className="collect-confirm">
            <label className="collect-field-label" htmlFor={ids.normalizeInput}>
              확인을 위해 <strong>‘{CONFIRM_WORD}’</strong>를 입력하세요
            </label>
            <div className="collect-confirm-row">
              <input
                id={ids.normalizeInput}
                className="collect-confirm-input"
                type="text"
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                placeholder={CONFIRM_WORD}
                autoComplete="off"
                spellCheck={false}
                aria-describedby={ids.normalizeWarn}
                disabled={running?.id === 'normalize'}
              />
              <button
                type="button"
                className="btn btn--danger"
                onClick={runNormalize}
                disabled={!armed}
                aria-disabled={busy || undefined}
                aria-busy={running?.id === 'normalize' || undefined}
                aria-describedby={ids.normalizeWarn}
              >
                {running?.id === 'normalize' ? `정규화 중… ${formatDuration(elapsed)}` : '정규화 실행'}
              </button>
            </div>
          </div>

          <TaskStatus
            id="normalize"
            running={running?.id === 'normalize'}
            elapsed={elapsed}
            record={lastRuns.normalize}
            lockedBy={lockedFor('normalize')}
            slowHint="전체 기사를 훑는 중이에요. 이 화면을 닫지 마세요."
          />
        </TaskCard>
      </section>
    </div>
  )
}
