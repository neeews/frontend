import { useEffect } from 'react'
import { visitsApi } from '../api/visits'

const STORAGE_KEY = 'lastVisitPingDate'

// 방문자 수 집계: "오늘 이미 셌는지" 판단은 프론트(localStorage)가 하고,
// 실제 합산은 백엔드가 한다. 같은 브라우저로 하루에 여러 번 들어와도 1회만 핑을 보낸다.
export default function VisitTracker() {
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    try {
      if (localStorage.getItem(STORAGE_KEY) === today) return
    } catch {
      return
    }
    visitsApi.ping()
      .then(() => {
        try { localStorage.setItem(STORAGE_KEY, today) } catch { /* 저장 실패는 무시 */ }
      })
      .catch(() => { /* 집계 실패는 화면에 영향 없이 무시 */ })
  }, [])

  return null
}
