import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { articlesApi } from '../../api/articles'
import ArticleByline from '../ArticleByline'
import DeskFilter from './DeskFilter'
import { filterByDesk } from './filterByDesk'

const HISTORY_LIMIT = 50 // 백엔드 ArticleReadService.RECENT_HISTORY_LIMIT

const FILTERED_EMPTY = {
  news: '최근 읽은 뉴스 기사가 없어요.',
  ai: '최근 읽은 AI 기사가 없어요.',
}

// history: { status: 'loading' | 'done' | 'error', items, total }
// 기록을 지우면 서버(article_reads)와 이 브라우저(readArticleIds)를 함께 지워야 제목이 다시 진하게 보인다.
// 목록은 먼저 지워 보이고(낙관적), 브라우저 기록은 서버가 지웠다고 답한 뒤에 지운다 — 실패하면 목록만 되돌리면 된다.
export default function ReadHistorySection({ history, setHistory, onRetry, forget, forgetAll }) {
  const [desk, setDesk] = useState('all')
  const [notice, setNotice] = useState({ text: '', error: false })
  const listRef = useRef(null)
  const titleRef = useRef(null)

  const items = history.items
  const visible = filterByDesk(items, desk)

  const focusAfterRemoval = (nextId) => {
    requestAnimationFrame(() => {
      const target = nextId != null
        ? listRef.current?.querySelector(`[data-history-id="${nextId}"]`)
        : null
      ;(target ?? titleRef.current)?.focus()
    })
  }

  const removeOne = async (article) => {
    const index = items.findIndex(a => a.id === article.id)
    if (index < 0) return
    // 지운 줄의 다음(없으면 앞) 항목으로 초점을 옮긴다. 보이는 목록 기준이다.
    const vIndex = visible.findIndex(a => a.id === article.id)
    const neighbor = visible[vIndex + 1] ?? visible[vIndex - 1]
    setHistory(h => ({ ...h, items: h.items.filter(a => a.id !== article.id) }))
    setNotice({ text: '', error: false })
    focusAfterRemoval(neighbor?.id)
    try {
      await articlesApi.removeReadHistory(article.id)
      forget(article.id)
      setNotice({ text: `‘${article.title}’ 기록을 지웠어요.`, error: false })
    } catch {
      setHistory(h => {
        if (h.items.some(a => a.id === article.id)) return h
        const restored = [...h.items]
        restored.splice(Math.min(index, restored.length), 0, article)
        return { ...h, items: restored }
      })
      setNotice({ text: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.', error: true })
    }
  }

  const removeAll = async () => {
    if (!window.confirm('읽은 기록을 모두 지울까요?\n이 브라우저에 남은 기록도 함께 지워져, 읽었던 기사 제목이 다시 진하게 보여요.')) return
    const snapshot = items
    setHistory(h => ({ ...h, items: [] }))
    setNotice({ text: '', error: false })
    focusAfterRemoval(null)
    try {
      await articlesApi.clearReadHistory()
      forgetAll()
      setNotice({ text: '읽은 기록을 모두 지웠어요.', error: false })
    } catch {
      setHistory(h => ({ ...h, items: h.items.length ? h.items : snapshot }))
      setNotice({ text: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.', error: true })
    }
  }

  return (
    <section className="mypage-section" id="mypage-history" aria-labelledby="mypage-history-title">
      <div className="mypage-section-head">
        <h2 className="mypage-section-title" id="mypage-history-title" ref={titleRef} tabIndex={-1}>
          최근 읽은 기사
          {history.status === 'done' && <span className="mypage-count">{items.length}</span>}
        </h2>
        {history.status === 'done' && items.length > 0 && (
          <button type="button" className="text-btn mypage-clear-btn" onClick={removeAll}>
            기록 모두 지우기
          </button>
        )}
      </div>
      <p className="mypage-section-desc">
        로그인한 상태로 읽은 기사 최근 {HISTORY_LIMIT}건이에요. 기록에서 지우면 이 브라우저에서도 안 읽은 기사로 돌아가요.
      </p>

      {history.status === 'loading' && <p className="mypage-state">불러오는 중...</p>}

      {history.status === 'error' && (
        <div className="mypage-state mypage-state--error">
          <p>읽은 기록을 불러오지 못했어요.</p>
          <button type="button" className="text-btn" onClick={onRetry}>다시 불러오기</button>
        </div>
      )}

      {history.status === 'done' && items.length === 0 && (
        <p className="mypage-state">
          아직 읽은 기록이 없어요. 로그인한 상태로 기사를 열면 여기에 남아요.
        </p>
      )}

      {history.status === 'done' && items.length > 0 && (
        <>
          <DeskFilter articles={items} value={desk} onChange={setDesk} label="읽은 기사 데스크로 거르기" />
          {visible.length === 0 ? (
            <p className="mypage-state">{FILTERED_EMPTY[desk]}</p>
          ) : (
            <ul className="mypage-list" ref={listRef}>
              {visible.map(a => (
                <li key={a.id} className="mypage-row mypage-row--removable">
                  <article className="story mypage-story">
                    <h3 className="mypage-story-title">
                      <Link to={`/articles/${a.id}`} className="story-link">{a.title}</Link>
                    </h3>
                    <ArticleByline article={a} linkCategory />
                  </article>
                  <button
                    type="button"
                    className="mypage-remove-btn"
                    data-history-id={a.id}
                    aria-label={`‘${a.title}’ 기록에서 지우기`}
                    title="기록에서 지우기"
                    onClick={() => removeOne(a)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {history.total >= HISTORY_LIMIT && (
            <p className="mypage-list-note">최근 {HISTORY_LIMIT}건까지만 보여요.</p>
          )}
        </>
      )}

      <p className={`mypage-notice${notice.error ? ' is-error' : ''}`} role="status">{notice.text}</p>
    </section>
  )
}
