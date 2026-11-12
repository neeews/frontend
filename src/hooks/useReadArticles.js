import { useState, useCallback } from 'react'
import { getReadArticleIds, markArticleRead, forgetArticleRead, clearReadArticles } from '../utils/readArticles'

export function useReadArticles() {
  const [readIds, setReadIds] = useState(getReadArticleIds)

  const isRead = useCallback(id => readIds.has(id), [readIds])

  const markRead = useCallback(id => {
    setReadIds(markArticleRead(id))
  }, [])

  // 읽은 기록에서 지운다 (이 브라우저의 기록만. 서버 기록은 articlesApi.removeReadHistory 로 따로 지운다)
  const forget = useCallback(id => {
    setReadIds(new Set(forgetArticleRead(id)))
  }, [])

  const forgetAll = useCallback(() => {
    setReadIds(clearReadArticles())
  }, [])

  return { isRead, markRead, forget, forgetAll }
}
