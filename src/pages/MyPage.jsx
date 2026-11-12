import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useAuth } from '../context/AuthContext'
import { useReadArticles } from '../hooks/useReadArticles'
import { NEWS_CATEGORIES } from '../constants/desks'
import { wasRead } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import MyPageToc from '../components/mypage/MyPageToc'
import BriefingSection from '../components/mypage/BriefingSection'
import BookmarksSection from '../components/mypage/BookmarksSection'
import ReadHistorySection from '../components/mypage/ReadHistorySection'
import '../styles/mypage.css'

// 관심 분야는 뉴스 데스크 분야만 ('전체' 제외). AI 소식은 AI 데스크에 따로 있다.
const NEWS_FIELDS = NEWS_CATEGORIES.filter(c => c !== '전체')
const INTERESTS_KEY = 'interestCategories'

function loadInterests() {
  try {
    const saved = JSON.parse(localStorage.getItem(INTERESTS_KEY) || '[]')
    // MainPage 와 같은 규칙: 고른 순서는 지키고, 예전 값이나 AI/개발은 버린다.
    return Array.isArray(saved) ? [...new Set(saved)].filter(c => NEWS_FIELDS.includes(c)) : []
  } catch {
    return []
  }
}

const LOADING = { status: 'loading', data: null, items: [] }

const fetchHistory = () =>
  articlesApi.getReadHistory().then(items => ({ status: 'done', items, total: items.length }))

const formatJoined = (createdAt) => {
  const d = new Date(createdAt)
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 가입`
}

export default function MyPage() {
  const navigate = useNavigate()
  const { user: ctxUser, logout } = useAuth()
  const { isRead, forget, forgetAll } = useReadArticles()

  // 로그인 때 저장한 user 는 브리핑 구독 상태가 바뀌어도 갱신되지 않아, 화면에 들어올 때마다 새로 읽는다.
  // ctxUser 는 응답이 오기 전 자리를 채우는 데만 쓴다.
  const [profile, setProfile] = useState(LOADING)
  const [bookmarks, setBookmarks] = useState(LOADING)
  const [history, setHistory] = useState(LOADING)

  const [interests, setInterests] = useState(loadInterests)
  const [interestNotice, setInterestNotice] = useState({ text: '', error: false })

  const [suggestionTitle, setSuggestionTitle] = useState('')
  const [suggestionContent, setSuggestionContent] = useState('')
  const [suggestionStatus, setSuggestionStatus] = useState('idle')

  // 첫 상태가 이미 'loading' 이라 effect 안에서는 결과만 넣는다.
  useEffect(() => {
    let cancelled = false
    articlesApi.getProfile()
      .then(data => { if (!cancelled) setProfile({ status: 'done', data }) })
      .catch(() => { if (!cancelled) setProfile({ status: 'error', data: null }) })
    articlesApi.getMyBookmarks()
      .then(items => { if (!cancelled) setBookmarks({ status: 'done', items }) })
      .catch(() => { if (!cancelled) setBookmarks({ status: 'error', items: [] }) })
    fetchHistory()
      .then(next => { if (!cancelled) setHistory(next) })
      .catch(() => { if (!cancelled) setHistory({ status: 'error', items: [], total: 0 }) })
    return () => { cancelled = true }
  }, [])

  const retryProfile = () => {
    setProfile(LOADING)
    articlesApi.getProfile()
      .then(data => setProfile({ status: 'done', data }))
      .catch(() => setProfile({ status: 'error', data: null }))
  }

  const retryBookmarks = () => {
    setBookmarks(LOADING)
    articlesApi.getMyBookmarks()
      .then(items => setBookmarks({ status: 'done', items }))
      .catch(() => setBookmarks({ status: 'error', items: [] }))
  }

  const retryHistory = () => {
    setHistory(LOADING)
    fetchHistory()
      .then(setHistory)
      .catch(() => setHistory({ status: 'error', items: [], total: 0 }))
  }

  // 서버 읽은 기록에 있는 북마크도 흐리게. 기록을 지우면 이 집합에서도 빠져 바로 진해진다.
  const historyIds = useMemo(() => new Set(history.items.map(a => a.id)), [history.items])
  const isReadAny = useCallback(
    article => wasRead(article, isRead) || historyIds.has(article?.id),
    [isRead, historyIds],
  )

  const user = profile.data ?? ctxUser

  const toggleInterest = (cat) => {
    setInterests(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat])
    setInterestNotice({ text: '', error: false })
  }

  const saveInterests = () => {
    try {
      localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests))
      setInterestNotice({
        text: interests.length
          ? `저장했어요. 메인에서 ${interests.length}개 분야를 모아 보여 드려요.`
          : '저장했어요. 고른 분야가 없어 메인에서 모든 분야를 보여 드려요.',
        error: false,
      })
    } catch {
      setInterestNotice({ text: '이 브라우저에 저장하지 못했어요. 사생활 보호 모드라면 꺼 주세요.', error: true })
    }
  }

  const submitSuggestion = async (e) => {
    e.preventDefault()
    if (!suggestionTitle.trim() || !suggestionContent.trim()) return
    setSuggestionStatus('submitting')
    try {
      await articlesApi.submitSuggestion(suggestionTitle.trim(), suggestionContent.trim())
      setSuggestionTitle('')
      setSuggestionContent('')
      setSuggestionStatus('submitted')
      setTimeout(() => setSuggestionStatus(s => (s === 'submitted' ? 'idle' : s)), 2500)
    } catch {
      setSuggestionStatus('error')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const deleteAccount = async () => {
    if (!window.confirm('정말로 탈퇴하시겠습니까? 북마크·읽은 기록·건의 내역이 모두 지워지고, 되돌릴 수 없습니다.')) return
    try {
      await articlesApi.deleteMe()
    } catch (err) {
      // 탈퇴가 안 됐는데 로그아웃시키면 사용자는 탈퇴된 줄 안다.
      window.alert(err.message || '회원 탈퇴에 실패했습니다. 잠시 후 다시 시도해주세요.')
      return
    }
    await logout()
    navigate('/')
  }

  const suggestionReady = suggestionTitle.trim() && suggestionContent.trim()

  return (
    <div className="mypage">
      <SiteHeader />

      <div className="mypage-body">
        <MyPageToc />

        <main className="mypage-content">
          <button type="button" className="back-btn" onClick={() => navigate(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            뒤로
          </button>

          <section className="mypage-profile" aria-label="내 정보">
            <div className="mypage-avatar" aria-hidden="true">
              {user?.name?.trim()?.[0]?.toUpperCase() ?? ''}
            </div>
            <div className="mypage-profile-info">
              <h1 className="mypage-name">
                {user?.name || (profile.status === 'loading' ? '불러오는 중…' : '내 정보')}
                {user?.role === 'ROLE_ADMIN' && <span className="mypage-role">관리자</span>}
              </h1>
              {user?.email && <p className="mypage-email">{user.email}</p>}
              {user?.createdAt && formatJoined(user.createdAt) && (
                <p className="mypage-joined">{formatJoined(user.createdAt)}</p>
              )}
            </div>
          </section>

          <BriefingSection profile={profile} onRetry={retryProfile} />

          <section className="mypage-section" id="mypage-interests" aria-labelledby="mypage-interests-title">
            <div className="mypage-section-head">
              <h2 className="mypage-section-title" id="mypage-interests-title" tabIndex={-1}>관심 분야</h2>
            </div>
            <p className="mypage-section-desc">
              고른 분야만 메인의 &lsquo;분야별 주요 기사&rsquo;에 모아 보여드려요. AI 소식은 AI 데스크에 따로 있어요.
            </p>
            <div className="mypage-interests" role="group" aria-label="관심 분야 고르기">
              {NEWS_FIELDS.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`mypage-interest${interests.includes(cat) ? ' selected' : ''}`}
                  aria-pressed={interests.includes(cat)}
                  onClick={() => toggleInterest(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="mypage-save-row">
              <button type="button" className="btn" onClick={saveInterests}>관심 분야 저장</button>
              <p className={`mypage-notice${interestNotice.error ? ' is-error' : ''}`} role="status">
                {interestNotice.text}
              </p>
            </div>
          </section>

          <BookmarksSection bookmarks={bookmarks} onRetry={retryBookmarks} isReadAny={isReadAny} />

          <ReadHistorySection
            history={history}
            setHistory={setHistory}
            onRetry={retryHistory}
            forget={forget}
            forgetAll={forgetAll}
          />

          <section className="mypage-section" id="mypage-suggestion" aria-labelledby="mypage-suggestion-title">
            <div className="mypage-section-head">
              <h2 className="mypage-section-title" id="mypage-suggestion-title" tabIndex={-1}>건의하기</h2>
            </div>
            <p className="mypage-section-desc">불편한 점이나 바라는 기능을 알려 주세요. 관리자가 직접 읽어요.</p>
            <form onSubmit={submitSuggestion} className="mypage-suggestion">
              <label htmlFor="mypage-suggestion-title-input" className="sr-only">제목</label>
              <input
                id="mypage-suggestion-title-input"
                type="text"
                placeholder="제목"
                value={suggestionTitle}
                onChange={e => setSuggestionTitle(e.target.value)}
                className="mypage-field"
                maxLength={100}
              />
              <label htmlFor="mypage-suggestion-content-input" className="sr-only">내용</label>
              <textarea
                id="mypage-suggestion-content-input"
                placeholder="내용을 입력해 주세요"
                value={suggestionContent}
                onChange={e => setSuggestionContent(e.target.value)}
                className="mypage-field mypage-field--area"
                rows={5}
              />
              <div className="mypage-save-row">
                <button
                  type="submit"
                  className="btn"
                  disabled={suggestionStatus === 'submitting' || !suggestionReady}
                >
                  {suggestionStatus === 'submitting' ? '보내는 중...' : '건의 보내기'}
                </button>
                <p
                  className={`mypage-notice${suggestionStatus === 'error' ? ' is-error' : ''}`}
                  role="status"
                >
                  {suggestionStatus === 'submitted' && '보냈어요. 소중한 의견 고마워요.'}
                  {suggestionStatus === 'error' && '건의를 보내지 못했어요. 잠시 후 다시 보내 주세요.'}
                </p>
              </div>
            </form>
          </section>

          <section className="mypage-section mypage-account" id="mypage-account" aria-labelledby="mypage-account-title">
            <div className="mypage-section-head">
              <h2 className="mypage-section-title" id="mypage-account-title" tabIndex={-1}>계정</h2>
            </div>
            <div className="mypage-actions">
              {user?.role === 'ROLE_ADMIN' && (
                <button type="button" className="btn btn--line" onClick={() => navigate('/admin')}>관리자 페이지</button>
              )}
              <button type="button" className="btn btn--line" onClick={handleLogout}>로그아웃</button>
              <button type="button" className="btn btn--danger" onClick={deleteAccount}>회원 탈퇴</button>
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  )
}
