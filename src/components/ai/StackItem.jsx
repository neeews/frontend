import { EXTERNAL, formatShortDate } from '../../utils/aiFormat'
import { isPrerelease, parseAffected, releaseVersion } from './format'
import ExternalMark from './ExternalMark'
import SeverityBadge from './SeverityBadge'

// 개발 스택 소식 한 건 (보안 권고 | 릴리스). 행 전체가 GitHub 로 간다.
// variant: 'compact'(AI 홈 오른쪽 열) | 'full'(개발 스택 화면)
export default function StackItem({ update, variant = 'full', level = 3 }) {
  const Heading = level === 4 ? 'h4' : 'h3'
  const props = { update, Heading }
  if (update.type === 'ADVISORY') {
    return variant === 'compact' ? <AdvisoryCompact {...props} /> : <AdvisoryFull {...props} />
  }
  return variant === 'compact' ? <ReleaseCompact {...props} /> : <ReleaseFull {...props} />
}

function PrereleaseChip({ version }) {
  if (!isPrerelease(version)) return null
  return <span className="ai-chip ai-chip--quiet">프리릴리스</span>
}

function AdvisoryCompact({ update, Heading }) {
  return (
    <article className="story ai-sitem">
      <p className="ai-sitem-head">
        <SeverityBadge value={update.severity} />
        {update.identifier && <span className="ai-sitem-id ai-mono">{update.identifier}</span>}
        {/* 제목이 두 줄에서 잘리므로 ↗ 는 윗줄 끝에 둔다 */}
        <span className="ai-ext ai-ext--end" aria-hidden="true">{'↗︎'}</span>
      </p>
      <p className="ai-sitem-project">{update.project}</p>
      <Heading className="ai-sitem-title">
        <a className="story-link" href={update.url} {...EXTERNAL}>
          <span lang="en">{update.title?.trim()}</span><ExternalMark visual={false} />
        </a>
      </Heading>
    </article>
  )
}

function ReleaseCompact({ update, Heading }) {
  const version = releaseVersion(update)
  return (
    <article className="story ai-sitem ai-sitem--release">
      <Heading className="ai-sitem-release">
        <a className="story-link" href={update.url} {...EXTERNAL}>
          <span className="ai-sitem-name">{update.project}</span>{' '}
          <span className="ai-sitem-version ai-mono">{version}</span>
          <ExternalMark />
        </a>
        <PrereleaseChip version={version} />
      </Heading>
      <span className="ai-sitem-date ai-mono">{formatShortDate(update.publishedAt)}</span>
    </article>
  )
}

function AdvisoryFull({ update, Heading }) {
  const affected = parseAffected(update.affected)
  // 한 패키지만 걸린 권고는 위에 굵게 쓴 project 와 같아 줄마다 되풀이하지 않는다
  const samePackage = affected.length > 0 && affected.every(a => a.pkg === update.project)

  return (
    <article className="story ai-srow">
      <p className="ai-srow-head">
        <SeverityBadge value={update.severity} />
        {update.identifier && <span className="ai-srow-id ai-mono">{update.identifier}</span>}
        <span className="ai-srow-project">{update.project}</span>
      </p>
      <Heading className="ai-srow-title">
        <a className="story-link" href={update.url} {...EXTERNAL}>
          <span lang="en">{update.title?.trim()}</span><ExternalMark />
        </a>
      </Heading>
      {affected.length > 0 && (
        <ul className="ai-affected" aria-label="영향받는 버전">
          {affected.map(a => (
            <li key={`${a.pkg} ${a.range}`}>
              {!samePackage && a.pkg && <span className="ai-affected-pkg">{a.pkg}</span>}
              <span className="ai-affected-range">{a.range}</span>
              <span aria-hidden="true"> → </span>
              {a.fixed
                ? <span><span className="sr-only">, </span><strong className="ai-affected-fix">{a.fixed}</strong>에서 수정</span>
                : <strong className="ai-affected-nofix"><span className="sr-only">, </span>수정 버전 없음</strong>}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

function ReleaseFull({ update, Heading }) {
  const version = releaseVersion(update)
  return (
    <article className="story ai-srow ai-srow--release">
      <span className="ai-chip ai-chip--marker">릴리스</span>
      <Heading className="ai-srow-release">
        <a className="story-link" href={update.url} {...EXTERNAL}>
          <span className="ai-srow-project">{update.project}</span>{' '}
          <span className="ai-srow-version ai-mono">{version}</span>
          <ExternalMark />
        </a>
      </Heading>
      <PrereleaseChip version={version} />
    </article>
  )
}
