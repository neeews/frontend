import { useState } from 'react'
import { Link } from 'react-router-dom'
import ArticleByline from '../ArticleByline'
import DeskFilter from './DeskFilter'
import { filterByDesk } from './filterByDesk'

const FILTERED_EMPTY = {
  news: '북마크한 뉴스 기사가 없어요.',
  ai: 'AI 기사는 아직 북마크하지 않았어요. AI 데스크 기사도 북마크하면 여기에 함께 모여요.',
}

// bookmarks: { status: 'loading' | 'done' | 'error', items }
// isReadAny: 이 브라우저 기록이나 서버 읽은 기록 중 하나라도 있으면 true — 제목을 흐리게 한다.
export default function BookmarksSection({ bookmarks, onRetry, isReadAny }) {
  const [desk, setDesk] = useState('all')
  const items = bookmarks.items
  const visible = filterByDesk(items, desk)

  return (
    <section className="mypage-section" id="mypage-bookmarks" aria-labelledby="mypage-bookmarks-title">
      <div className="mypage-section-head">
        <h2 className="mypage-section-title" id="mypage-bookmarks-title" tabIndex={-1}>
          북마크한 기사
          {bookmarks.status === 'done' && <span className="mypage-count">{items.length}</span>}
        </h2>
      </div>

      {bookmarks.status === 'loading' && <p className="mypage-state">불러오는 중...</p>}

      {bookmarks.status === 'error' && (
        <div className="mypage-state mypage-state--error">
          <p>북마크를 불러오지 못했어요.</p>
          <button type="button" className="text-btn" onClick={onRetry}>다시 불러오기</button>
        </div>
      )}

      {bookmarks.status === 'done' && items.length === 0 && (
        <p className="mypage-state">
          아직 북마크한 기사가 없어요. 기사 화면에서 북마크를 누르면 여기에 모여요.
        </p>
      )}

      {bookmarks.status === 'done' && items.length > 0 && (
        <>
          <DeskFilter articles={items} value={desk} onChange={setDesk} label="북마크 데스크로 거르기" />
          {visible.length === 0 ? (
            <p className="mypage-state">
              {FILTERED_EMPTY[desk]}
              {desk === 'ai' && <> <Link to="/ai" className="mypage-inline-link">AI 데스크 가기</Link></>}
            </p>
          ) : (
            <ul className="mypage-list">
              {visible.map(a => (
                <li key={a.id} className="mypage-row">
                  <article className="story mypage-story">
                    <h3 className="mypage-story-title">
                      <Link
                        to={`/articles/${a.id}`}
                        className={`story-link${isReadAny(a) ? ' title-read' : ''}`}
                      >
                        {a.title}
                      </Link>
                    </h3>
                    <ArticleByline article={a} linkCategory />
                  </article>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
