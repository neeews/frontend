import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useAuth } from '../context/AuthContext'

export function useBookmark(articleId, initialState = false) {
  const [isBookmarked, setIsBookmarked] = useState(initialState)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { isLoggedIn } = useAuth()

  // 관련 기사로 이동하면 컴포넌트가 그대로 재사용된다. initialState 만 보면 두 기사가 둘 다
  // false 일 때 이전 기사에서 토글한 값이 남으므로, 기사 id 가 바뀌어도 다시 맞춘다 (렌더 중 조정).
  const [synced, setSynced] = useState({ articleId, initialState })
  if (synced.articleId !== articleId || synced.initialState !== initialState) {
    setSynced({ articleId, initialState })
    setIsBookmarked(initialState)
  }

  const toggle = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    setLoading(true)
    try {
      if (isBookmarked) {
        await articlesApi.removeBookmark(articleId)
      } else {
        await articlesApi.addBookmark(articleId)
      }
      setIsBookmarked(b => !b)
    } catch {
      // silent fail
    } finally {
      setLoading(false)
    }
  }

  return { isBookmarked, toggle, loading }
}
