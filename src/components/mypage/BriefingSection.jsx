import { useState } from 'react'
import { articlesApi } from '../../api/articles'

// 브리핑 한 통에 담기는 것 (백엔드 BriefingService.compose 순서). desk 는 그 줄의 데스크 색.
const CONTENTS = [
  { desk: 'news', label: '오늘의 뉴스', detail: '주요 사건 7건' },
  { desk: 'ai', label: 'AI·개발', detail: '주요 기사 5건' },
  { desk: 'ai', label: '새로 나온 AI 모델', detail: '최근 24시간' },
  { desk: 'ai', label: '개발 스택', detail: '릴리스 · 보안 권고' },
]

// 발송은 매일 07:00(KST). 새벽에 구독하면 그날 아침 것부터 받는다.
function firstDeliveryWord() {
  try {
    const hour = Number(new Intl.DateTimeFormat('en-US', {
      hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Seoul',
    }).format(new Date()))
    return hour < 7 ? '오늘' : '내일'
  } catch {
    return '내일'
  }
}

// profile: { status: 'loading' | 'done' | 'error', data: UserResponse | null }
export default function BriefingSection({ profile, onRetry }) {
  // 서버가 돌려준(또는 저장 중인) 값. null 이면 프로필의 값을 그대로 쓴다.
  const [override, setOverride] = useState(null)
  // { state: 'idle' | 'saving' | 'saved' | 'error', subscribed }
  const [save, setSave] = useState({ state: 'idle' })

  const known = profile.status === 'done' && profile.data
  const subscribed = override ?? Boolean(profile.data?.briefingSubscribed)
  const saving = save.state === 'saving'
  const email = profile.data?.email

  const toggle = async () => {
    if (!known || saving) return
    const prev = subscribed
    const next = !prev
    setOverride(next)
    setSave({ state: 'saving' })
    try {
      const stored = await articlesApi.updateBriefing(next)
      setOverride(stored)
      setSave({ state: 'saved', subscribed: stored })
    } catch {
      setOverride(prev)
      setSave({ state: 'error', subscribed: next })
    }
  }

  let message = ''
  if (save.state === 'saving') message = '저장 중…'
  else if (save.state === 'saved') {
    message = save.subscribed
      ? `구독했어요. ${firstDeliveryWord()} 아침 7시부터 보내 드려요.`
      : '구독을 해지했어요. 이제 브리핑 메일을 보내지 않을게요.'
  } else if (save.state === 'error') {
    message = save.subscribed
      ? '구독하지 못했어요. 잠시 후 다시 눌러 주세요.'
      : '해지하지 못했어요. 잠시 후 다시 눌러 주세요.'
  }

  return (
    <section
      className={`mypage-briefing${known && subscribed ? ' is-on' : ''}`}
      id="mypage-briefing"
      aria-labelledby="mypage-briefing-title"
    >
      <div className="mypage-briefing-main">
        <div className="mypage-briefing-head">
          <h2 className="mypage-briefing-title" id="mypage-briefing-title" tabIndex={-1}>아침 브리핑</h2>
          {known && (
            <span className={`mypage-briefing-tag${subscribed ? ' is-on' : ''}`}>
              {subscribed ? '받는 중' : '받지 않음'}
            </span>
          )}
        </div>
        <p className="mypage-briefing-desc">
          매일 아침 7시, 어제 하루의 뉴스와 AI 소식을 메일 한 통으로 보내 드려요.
        </p>

        <dl className="mypage-briefing-to">
          <dt>받는 주소</dt>
          <dd>{email || (profile.status === 'loading' ? '확인하는 중…' : '—')}</dd>
        </dl>

        {profile.status === 'error' ? (
          <div className="mypage-briefing-fail">
            <p>구독 상태를 불러오지 못했어요.</p>
            <button type="button" className="text-btn" onClick={onRetry}>다시 불러오기</button>
          </div>
        ) : (
          <div className="mypage-switch-row">
            <span className="mypage-switch-label" id="mypage-briefing-switch-label">브리핑 메일 받기</span>
            <button
              type="button"
              role="switch"
              className="mypage-switch"
              aria-checked={known ? subscribed : false}
              aria-labelledby="mypage-briefing-switch-label"
              aria-describedby="mypage-briefing-status"
              // 프로필을 모를 땐 막고, 저장 중엔 초점이 사라지지 않게 aria 로만 막는다(중복은 toggle 이 막음)
              disabled={!known}
              aria-disabled={saving ? 'true' : undefined}
              aria-busy={saving ? 'true' : undefined}
              onClick={toggle}
            >
              <span className="mypage-switch-knob" aria-hidden="true" />
            </button>
            <span className="mypage-switch-state" aria-hidden="true">
              {!known ? '확인 중' : subscribed ? '켬' : '끔'}
            </span>
          </div>
        )}

        <p
          className={`mypage-briefing-status${save.state === 'error' ? ' is-error' : ''}${save.state === 'saved' ? ' is-ok' : ''}`}
          id="mypage-briefing-status"
          role="status"
        >
          {message}
        </p>

        <p className="mypage-briefing-note">
          메일 맨 아래 &lsquo;수신 거부&rsquo; 링크로도 언제든 끌 수 있어요.
        </p>
      </div>

      <figure className="mypage-letter">
        <figcaption className="mypage-letter-head">
          <strong>한 통에 담기는 것</strong>
          <span>매일 오전 7:00</span>
        </figcaption>
        <ul className="mypage-letter-list">
          {CONTENTS.map(c => (
            <li key={c.label} className={`mypage-letter-row mypage-letter-row--${c.desk}`}>
              <span className="mypage-letter-swatch" aria-hidden="true" />
              <span className="mypage-letter-label">
                <span className="sr-only">{c.desk === 'news' ? '뉴스 데스크: ' : 'AI 데스크: '}</span>
                {c.label}
              </span>
              <span className="mypage-letter-detail">{c.detail}</span>
            </li>
          ))}
        </ul>
        <p className="mypage-letter-legend" aria-hidden="true">
          <span className="mypage-letter-key mypage-letter-key--news">뉴스 데스크</span>
          <span className="mypage-letter-key mypage-letter-key--ai">AI 데스크</span>
        </p>
      </figure>
    </section>
  )
}
