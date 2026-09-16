import { BASE } from './client'

export const visitsApi = {
  // 로그인 여부와 무관하게 누구나 호출하는 공개 엔드포인트라 인증 헤더가 필요 없다.
  ping: () => fetch(`${BASE}/visits/ping`, { method: 'POST' }),
}
