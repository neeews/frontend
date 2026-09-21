import { useEffect } from 'react'
import { visitsApi } from '../api/visits'

const STORAGE_KEY = 'lastVisitPingDate'
// 백엔드가 한국 날짜로 합산하므로 같은 경계로 하루를 나눈다 (한국은 서머타임이 없어 +9시간 고정).
const KST_OFFSET_MS = 9 * 60 * 60 * 1000

// 방문자 수 집계: "오늘 이미 셌는지" 판단은 프론트(localStorage)가 하고,
// 실제 합산은 백엔드가 한다. 같은 브라우저로 하루에 여러 번 들어와도 1회만 핑을 보낸다.
export default function VisitTracker() {
  useEffect(() => {
    const today = new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 10)
    try {
      if (localStorage.getItem(STORAGE_KEY) === today) return
    } catch {
      return
    }
    visitsApi.ping()
      .then(res => {
        // fetch는 4xx·5xx에도 resolve된다. 실패한 핑을 센 것으로 기록하면 그날은 다시 보내지 않는다.
        if (!res.ok) return
        try { localStorage.setItem(STORAGE_KEY, today) } catch { /* 저장 실패는 무시 */ }
      })
      .catch(() => { /* 집계 실패는 화면에 영향 없이 무시 */ })
  }, [])

  return null
}
