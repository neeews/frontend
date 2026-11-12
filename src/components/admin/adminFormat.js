// 관리자 패널(수집 관리·아침 브리핑)이 함께 쓰는 표시용 함수
import { NEWS_CATEGORIES, isAiCategory } from '../../constants/desks'

const numberFormat = new Intl.NumberFormat('ko-KR')

export const formatNumber = n => numberFormat.format(Number(n) || 0)

// 42000 → '42초', 72000 → '1분 12초'
export function formatDuration(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000))
  if (total < 60) return `${total}초`
  const m = Math.floor(total / 60)
  const s = total % 60
  return s ? `${m}분 ${s}초` : `${m}분`
}

// 기록 시각(ms) → '11.12 14:32'. 오늘인지 비교하려면 렌더 중 현재 시각이 필요해 날짜를 늘 붙인다.
export function formatRunTime(ms, { seconds = false } = {}) {
  if (!ms) return ''
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ''
  const pad = v => String(v).padStart(2, '0')
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}${seconds ? `:${pad(d.getSeconds())}` : ''}`
  return `${d.getMonth() + 1}.${d.getDate()} ${time}`
}

export const toIso = ms => (ms ? new Date(ms).toISOString() : undefined)

// 백엔드는 처리 못 한 예외를 모두 500 '서버에 연결할 수 없습니다.'로 감싼다.
// 그 문구만 띄우면 무엇을 확인해야 할지 알 수 없어, 상태코드로 원인을 갈라 다음 행동을 함께 알려 준다.
// options.serverHint: 500 일 때 작업별로 따로 보여 줄 안내 (예: SMTP 설정)
// options.badRequestHint: 400 일 때 안내 (예: 없는 매체 이름)
export function describeAdminError(err, { serverHint, badRequestHint } = {}) {
  const status = typeof err?.status === 'number' ? err.status : null
  const message = err?.message || '요청이 실패했어요.'

  if (status === 401 || status === 403) {
    return {
      status,
      error: `권한이 없어요 (${status})`,
      hint: '관리자 계정으로 로그인했는지 확인하세요. 로그인이 만료됐다면 다시 로그인한 뒤 시도하세요.',
    }
  }
  if (status === 400) {
    return { status, error: `요청이 거절됐어요 (400)`, hint: badRequestHint ?? message }
  }
  if (status === 500) {
    return {
      status,
      error: '서버에서 작업이 실패했어요 (500)',
      hint: serverHint ?? "서버 로그에서 '처리되지 않은 예외 발생'을 찾아 원인을 확인하세요.",
    }
  }
  if (status === 502 || status === 503 || status === 504) {
    return {
      status,
      error: `응답을 받지 못했어요 (${status})`,
      hint: '작업이 오래 걸려 중간 서버가 연결을 끊었을 수 있어요. 서버에서는 계속 진행 중일 수 있으니 몇 분 뒤 결과를 확인하세요.',
    }
  }
  if (status) return { status, error: `${message} (${status})`, hint: null }

  // 상태코드가 없으면 응답 자체를 못 받은 것 — 토큰 재발급 실패(client.js)도 여기로 온다.
  if (message.includes('인증이 만료')) {
    return { status: null, error: message, hint: null }
  }
  return {
    status: null,
    error: '서버에 연결하지 못했어요',
    hint: '네트워크 상태를 확인하고, 헬스체크 메뉴에서 서버가 살아 있는지 보세요.',
  }
}

// ── 카테고리 분포 ──
const NEWS_SET = new Set(NEWS_CATEGORIES.filter(c => c !== '전체'))

// '종합'은 수집 중단 매체(연합·동아·경향 종합판, 백엔드 NewsSource category '종합')의 기존 기사 값이다.
// /rss/normalize-categories 는 CATEGORY_MAP 에 없는 값을 매체 기본 카테고리로 되돌리므로 '종합'은 그대로 남는다
// (오히려 그 매체의 '사설'·'인물일반' 같은 값이 '종합'으로 바뀐다). 그래서 정규화 대상과 따로 센다.
const LEGACY_CATEGORIES = new Set(['종합'])

// 7개 뉴스 분야·AI/개발·legacy('종합') 밖의 값('(null)', '정치일반' 같은 옛 세부 카테고리)이 정규화 대상이다.
export function categoryKind(category) {
  if (NEWS_SET.has(category)) return 'news'
  if (isAiCategory(category)) return 'ai'
  if (LEGACY_CATEGORIES.has(category)) return 'legacy'
  return 'odd'
}

export function summarizeStats(list) {
  const rows = (list ?? []).map(r => ({ category: r?.category ?? '(null)', count: Number(r?.count) || 0 }))
  const total = rows.reduce((sum, r) => sum + r.count, 0)
  const odd = rows.filter(r => categoryKind(r.category) === 'odd')
  const legacy = rows.filter(r => categoryKind(r.category) === 'legacy')
  return {
    rows,
    total,
    max: rows.reduce((m, r) => Math.max(m, r.count), 0),
    oddValues: odd.length,
    oddCount: odd.reduce((sum, r) => sum + r.count, 0),
    legacyCount: legacy.reduce((sum, r) => sum + r.count, 0),
  }
}
