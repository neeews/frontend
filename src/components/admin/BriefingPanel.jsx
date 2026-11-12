import { useEffect, useId, useState } from 'react'
import { adminApi } from '../../api/admin'
import { useAuth } from '../../context/AuthContext'
import { describeAdminError, formatRunTime, toIso } from './adminFormat'

const WIDTHS = [
  { key: 'desktop', label: '데스크톱', px: 600 },
  { key: 'mobile', label: '모바일', px: 375 },
]

// 백엔드 BriefingService.compose 가 담는 네 묶음. 묶음마다 기사가 없으면 메일에서 빠진다.
const CONTENTS = [
  { desk: 'news', text: '오늘의 뉴스 주요 사건', detail: '상위 7건' },
  { desk: 'ai', text: 'AI·개발 주요 기사', detail: '최근 24시간 5건' },
  { desk: 'ai', text: '새로 나온 AI 모델', detail: '최근 24시간' },
  { desk: 'ai', text: '개발 스택 릴리스·보안 권고', detail: '최근 24시간' },
]

const SMTP_HINT = '서버의 SMTP 설정을 확인하세요. BRIEFING_MAIL_USERNAME / BRIEFING_MAIL_PASSWORD(비어 있으면 MAIL_USERNAME / MAIL_PASSWORD)가 맞는지, 앱 비밀번호가 만료되지 않았는지 보세요.'

// 백엔드 BriefingRenderer 의 메일 제목 'neeews 아침 브리핑 · 11월 12일 (목)' 을 같은 규칙으로 만든다.
function mailSubject(ms) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short' })
      .formatToParts(new Date(ms))
      .map(p => [p.type, p.value]),
  )
  return `neeews 아침 브리핑 · ${parts.month}월 ${parts.day}일 (${parts.weekday})`
}

// 백엔드는 <div> 조각만 준다. 문서로 감싸 기본 여백·문자셋을 메일 앱과 비슷하게 맞추고,
// <base target="_blank"> 로 링크가 iframe 안에서 다른 사이트를 열지 않게 한다(sandbox 라 새 창도 막힌다).
function toDocument(html) {
  if (/<html[\s>]/i.test(html)) return html
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<base target="_blank"></head><body style="margin:0;background:#fff;">'
    + html
    + '</body></html>'
}

export default function BriefingPanel() {
  const { user } = useAuth()
  const email = user?.email ?? ''
  const uid = useId()

  // ── 미리보기 ── 어느 요청의 결과인지 담아 두고, 로딩은 렌더 중에 판단한다.
  const [previewRequest, setPreviewRequest] = useState(0)
  const [preview, setPreview] = useState(null) // { request, html, at, error }
  const [width, setWidth] = useState('desktop')

  useEffect(() => {
    let cancelled = false
    adminApi.getBriefingPreview()
      .then(html => {
        if (!cancelled) setPreview({ request: previewRequest, html: html ?? '', at: Date.now(), error: null })
      })
      .catch(err => {
        if (!cancelled) {
          setPreview(prev => ({
            request: previewRequest,
            html: prev?.html ?? null,
            at: prev?.at ?? null,
            error: describeAdminError(err),
          }))
        }
      })
    return () => { cancelled = true }
  }, [previewRequest])

  const previewLoading = preview?.request !== previewRequest
  const hasPreview = typeof preview?.html === 'string' && preview.html.trim() !== ''
  const frameWidth = WIDTHS.find(w => w.key === width)?.px ?? 600

  // ── 테스트 발송 ──
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState(null) // { ok, sentTo, at } | { ok:false, error, hint, at }

  const handleSendTest = async () => {
    if (sending) return
    const target = email || '내 계정 이메일'
    if (!window.confirm(`실제 메일이 한 통 나가요.\n받는 주소: ${target}\n\n보낼까요?`)) return
    setSending(true)
    try {
      const res = await adminApi.sendBriefingTest()
      setSendResult({ ok: true, sentTo: res?.sentTo || email, at: Date.now() })
    } catch (err) {
      setSendResult({ ok: false, ...describeAdminError(err, { serverHint: SMTP_HINT }), at: Date.now() })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="briefing-panel">
      {/* ── 안내 ── */}
      <section className="admin-section" aria-labelledby={`${uid}-about`}>
        <div className="admin-section-header briefing-header">
          <h2 id={`${uid}-about`}>아침 브리핑</h2>
          <span className="briefing-schedule">
            <span className="briefing-schedule-time">07:00</span> 매일 · 한국 시간
          </span>
        </div>

        <dl className="briefing-facts">
          <div className="briefing-fact">
            <dt>보내는 때</dt>
            <dd>매일 아침 7시(Asia/Seoul), 브리핑을 구독한 회원에게 한 통씩 보내요. 회원은 마이페이지에서 켜고 끌 수 있어요.</dd>
          </div>
          <div className="briefing-fact">
            <dt>자동 발송 조건</dt>
            <dd>
              서버 설정 <code className="briefing-code">BRIEFING_ENABLED=true</code>일 때만 스케줄이 돌아요.
              기본값은 꺼져 있고, 이 화면에서는 켜져 있는지 알 수 없어요. 서버 환경 변수를 확인하세요.
            </dd>
          </div>
          <div className="briefing-fact">
            <dt>담는 내용</dt>
            <dd>
              <ul className="briefing-contents">
                {CONTENTS.map(item => (
                  <li key={item.text}>
                    <span className={`briefing-desk briefing-desk--${item.desk}`} aria-hidden="true" />
                    <span className="briefing-contents-text">{item.text}</span>
                    <span className="briefing-contents-detail">{item.detail}</span>
                  </li>
                ))}
              </ul>
              <p className="briefing-fact-note">뉴스 데스크와 AI 데스크 소식을 한 통에 담아요. 기사가 없는 묶음은 메일에서 빠져요.</p>
            </dd>
          </div>
          <div className="briefing-fact">
            <dt>수신 거부</dt>
            <dd>실제 발송 메일 하단의 ‘수신 거부’ 링크는 로그인 없이 동작해요. 미리보기와 테스트 메일에는 이 링크가 빠져 있어요.</dd>
          </div>
        </dl>
      </section>

      {/* ── 미리보기 ── */}
      <section className="admin-section" aria-labelledby={`${uid}-preview`} aria-busy={previewLoading}>
        <div className="admin-section-header briefing-header">
          <h2 id={`${uid}-preview`}>메일 미리보기</h2>
          {/* 누른 버튼을 disabled 로 바꾸면 키보드 초점이 사라진다. 진행 중은 aria 로 알리고 중복 요청은 onClick 에서 거른다. */}
          <button
            type="button"
            className="btn-retry briefing-small-btn"
            onClick={() => {
              if (previewLoading) return
              setPreviewRequest(n => n + 1)
            }}
            aria-disabled={previewLoading || undefined}
            aria-busy={previewLoading || undefined}
          >
            {previewLoading ? '만드는 중...' : '미리보기 새로 만들기'}
          </button>
        </div>

        <p className="briefing-lead">지금 시각 기준 최근 24시간 치로 새로 만들어요. 내일 아침 메일과 내용이 다를 수 있어요.</p>

        <div className="briefing-toolbar">
          <div className="briefing-width" role="group" aria-label="미리보기 폭">
            {WIDTHS.map(w => (
              <button
                key={w.key}
                type="button"
                className={width === w.key ? 'briefing-width-btn active' : 'briefing-width-btn'}
                aria-pressed={width === w.key}
                onClick={() => setWidth(w.key)}
              >
                {w.label} <span className="briefing-mono">{w.px}px</span>
              </button>
            ))}
          </div>
          <p className="briefing-made" role="status" aria-live="polite">
            {previewLoading
              ? '미리보기를 만드는 중이에요...'
              : preview?.at
                ? <><time dateTime={toIso(preview.at)}>{formatRunTime(preview.at, { seconds: true })}</time>에 만듦</>
                : ''}
          </p>
        </div>

        {preview?.error && !previewLoading && (
          <div className="briefing-alert" role="alert">
            <p className="briefing-alert-main">
              {hasPreview ? '새 미리보기를 만들지 못했어요. 아래는 이전에 만든 미리보기예요.' : '미리보기를 만들지 못했어요.'}
            </p>
            <p className="briefing-alert-sub">
              {preview.error.error}{preview.error.hint ? ` — ${preview.error.hint}` : ''}
            </p>
            <button type="button" className="text-btn" onClick={() => setPreviewRequest(n => n + 1)}>다시 시도</button>
          </div>
        )}

        {hasPreview && preview.at && (
          <p className="briefing-subject">
            <span className="briefing-subject-label">제목</span>
            <span className="briefing-subject-text">{mailSubject(preview.at)}</span>
          </p>
        )}

        <div className={previewLoading && hasPreview ? 'briefing-stage is-stale' : 'briefing-stage'}>
          {hasPreview ? (
            <iframe
              className="briefing-frame"
              title="아침 브리핑 메일 미리보기"
              sandbox=""
              srcDoc={toDocument(preview.html)}
              style={{ width: `${frameWidth}px` }}
            />
          ) : (
            <div className="briefing-stage-empty" style={{ width: `${frameWidth}px` }}>
              {previewLoading
                ? '미리보기를 만드는 중이에요...'
                : preview?.error
                  ? '보여 줄 미리보기가 없어요.'
                  : '메일 본문이 비어 있어요. 최근 24시간에 담을 소식이 없었을 수 있어요.'}
            </div>
          )}
        </div>
        <p className="briefing-frame-note">미리보기 안의 링크와 스크립트는 동작하지 않아요. 링크가 맞는지는 테스트 메일로 확인하세요.</p>
      </section>

      {/* ── 테스트 발송 ── */}
      <section className="admin-section" aria-labelledby={`${uid}-test`}>
        <div className="admin-section-header briefing-header">
          <h2 id={`${uid}-test`}>테스트 발송</h2>
        </div>
        <div className="briefing-test">
          <div className="briefing-test-text">
            <p className="briefing-lead">
              실제 발송 경로(SMTP)로 내 주소에 한 통 보내요. 미리보기로는 알 수 없는 발신 계정·스팸 분류·메일 앱 표시를 확인할 때 쓰세요.
            </p>
            <p className="briefing-to">
              <span className="briefing-to-label">받는 주소</span>
              <span className="briefing-to-value">{email || '로그인한 관리자 계정 이메일'}</span>
            </p>
          </div>
          <button
            type="button"
            className="btn briefing-send-btn"
            onClick={handleSendTest}
            aria-disabled={sending || undefined}
            aria-busy={sending || undefined}
          >
            {sending ? '보내는 중…' : '나에게 테스트 메일 보내기'}
          </button>
        </div>

        <div role="status" aria-live="polite" className="briefing-send-live">
          {sendResult && (
            <div className={sendResult.ok ? 'briefing-send-result' : 'briefing-send-result briefing-send-result--error'}>
              <p className="briefing-send-meta">
                <span className="briefing-send-label">{sendResult.ok ? '보냄' : '실패'}</span>
                <time dateTime={toIso(sendResult.at)}>{formatRunTime(sendResult.at)}</time>
              </p>
              {sendResult.ok ? (
                <p className="briefing-send-main">
                  <strong className="briefing-send-to">{sendResult.sentTo}</strong> 주소로 보냈어요. 몇 분 안에 오지 않으면 스팸함도 확인하세요.
                </p>
              ) : (
                <>
                  <p className="briefing-send-main">{sendResult.error}</p>
                  {sendResult.hint && <p className="briefing-send-hint">{sendResult.hint}</p>}
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
