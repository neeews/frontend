import { formatShortDate, severity } from '../../utils/aiFormat'

// ── 모델 ──
// 'nvidia/MotionBricks' → author 'nvidia', name 'MotionBricks'. 백엔드가 둘 다 주지만 빠졌을 때는 id 에서 뽑는다.
export const modelAuthor = m => m?.author || m?.id?.split('/')[0] || ''
export const modelName = m => m?.name || m?.id?.split('/').pop() || ''

// ── 논문 ──
// arXiv id('2611.03360')일 때만 arXiv 원문으로 보낸다. HF 가 다른 형식의 id 를 줄 수도 있다.
export const arxivUrl = id => (/^\d{4}\.\d{4,5}$/.test(id ?? '') ? `https://arxiv.org/abs/${id}` : null)

// ── 개발 스택 ──
// 릴리스 태그 'jsoup-1.24.1' · 'v4.1.2' → '1.24.1' · '4.1.2'
export function releaseVersion(update) {
  const tag = (update?.title ?? '').trim()
  const project = (update?.project ?? '').toLowerCase()
  let version = tag
  if (project && version.toLowerCase().startsWith(`${project}-`)) version = version.slice(project.length + 1)
  version = version.replace(/^v(?=\d)/i, '')
  return version || tag
}

// 백엔드는 GitHub 의 prerelease 표시만 거르는데, Hibernate 는 베타에도 그 표시를 달지 않아 '8.0.0.Beta4' 가 섞여 온다.
const PRERELEASE = /(?:^|[.\-+_])(?:alpha|beta|rc|cr|m|milestone|preview|snapshot)\d*(?=$|[.\-+_])/i
export const isPrerelease = version => PRERELEASE.test(version ?? '')

// 심각도 높은 순 → 최신순
export const sortAdvisories = list => [...list].sort((a, b) =>
  severity(a.severity).rank - severity(b.severity).rank
  || String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')))

const versionParts = v => (v.match(/\d+/g) ?? []).map(Number)

function compareVersions(a, b) {
  const pa = versionParts(a)
  const pb = versionParts(b)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

// 범위의 아래쪽 끝 ('>= 2.19.0, <= 2.21.6' → '2.19.0', '< 1.23.2' → '0')
const lowerBound = range => range.match(/>=?\s*([^\s,]+)/)?.[1] ?? '0'

// 'jackson-databind >= 2.19.0, <= 2.21.6 → 2.21.7에서 수정 / …'
//   → [{ pkg, range, fixed: '2.21.7' | null }]  (null = 수정 버전 없음)
// GitHub 가 주는 순서가 뒤섞여 있어 버전이 낮은 범위부터 읽히게 정렬한다.
export function parseAffected(text) {
  if (!text) return []
  return text.split(' / ')
    .map(part => {
      const [left, right = ''] = part.split(' → ')
      const space = left.indexOf(' ')
      const pkg = space > 0 ? left.slice(0, space) : ''
      const range = space > 0 ? left.slice(space + 1).trim() : left.trim()
      const fixed = right.match(/^(.+?)에서 수정$/)?.[1]?.trim() ?? null
      return { pkg, range, fixed }
    })
    .filter(a => a.range)
    .sort((a, b) => a.pkg.localeCompare(b.pkg) || compareVersions(lowerBound(a.range), lowerBound(b.range)))
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 날짜별로 묶는다. 들어온 순서(최신순)를 그대로 지킨다.
export function groupByDay(updates) {
  const days = []
  const byKey = new Map()
  for (const update of updates) {
    const d = new Date(update.publishedAt)
    const valid = !Number.isNaN(d.getTime())
    const key = valid ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : 'unknown'
    let day = byKey.get(key)
    if (!day) {
      day = {
        key,
        label: valid ? formatShortDate(update.publishedAt) : '날짜 없음',
        weekday: valid ? WEEKDAYS[d.getDay()] : '',
        items: [],
      }
      byKey.set(key, day)
      days.push(day)
    }
    day.items.push(update)
  }
  return days
}
