export const BASE = import.meta.env.VITE_API_BASE_URL ?? ''

export function jsonHeaders(options = {}) {
  return { 'Content-Type': 'application/json', ...options.headers }
}

export function authHeaders(options = {}) {
  const accessToken = localStorage.getItem('accessToken')
  return {
    ...jsonHeaders(options),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  }
}

// as: 'json'(기본) | 'text' — 브리핑 미리보기처럼 HTML 을 그대로 돌려주는 API 는 'text' 로 받는다.
export async function parseResponse(res, as = 'json') {
  if (!res.ok) {
    const text = await res.text()
    // 서버가 본문 없이 상태코드만 주면 statusText 도 비어 있어 메시지가 빈 문자열이 된다.
    // 빈 메시지는 호출부의 `error &&` 검사를 통과하지 못해 오류가 조용히 사라진다.
    let message = res.statusText || `요청 실패 (HTTP ${res.status})`
    if (text) {
      try { message = JSON.parse(text).message ?? message } catch { message = text }
    }
    const error = new Error(message)
    // 백엔드는 처리 못 한 예외를 모두 '서버에 연결할 수 없습니다.'(500)로 감싸서, 원인을 가르려면 상태코드가 필요하다.
    error.status = res.status
    throw error
  }
  if (res.status === 204) return null
  const text = await res.text()
  if (as === 'text') return text
  if (!text) return null
  try { return JSON.parse(text) } catch { return null }
}

function clearSession() {
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('user')
  window.dispatchEvent(new Event('auth:logout'))
}

// 백엔드는 재발급할 때 쓴 refresh token 을 지운다(rotation). 동시에 만료를 만난 요청들이
// 각자 재발급하면 두 번째부터는 이미 지워진 토큰을 내밀어 실패하고 멀쩡한 사용자가 로그아웃된다.
// 그래서 진행 중인 재발급이 있으면 새로 보내지 않고 그 결과를 같이 기다린다.
let refreshing = null

// true: 재발급 성공 / false: 서버가 거절(토큰 만료·무효) / throw: 네트워크 오류
function refreshTokens() {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = localStorage.getItem('refreshToken')
      if (!refreshToken) return false
      const res = await fetch(`${BASE}/auth/token/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (!res.ok) return false
      const data = await res.json()
      localStorage.setItem('accessToken', data.accessToken)
      localStorage.setItem('refreshToken', data.refreshToken)
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user))
      window.dispatchEvent(new CustomEvent('auth:token-refreshed', { detail: data }))
      return true
    })().finally(() => { refreshing = null })
  }
  return refreshing
}

// 인증 헤더를 붙여 요청하고, 401/403 이면 토큰을 재발급한 뒤 한 번 재시도한다.
// (백엔드 Spring Security가 인증 만료 시 401이 아닌 403을 반환함)
// options.as: 'json'(기본) | 'text' — 응답을 어떻게 읽을지. fetch 에는 넘기지 않는다.
export async function authRequest(path, options = {}, retry = true) {
  const { as = 'json', ...fetchOptions } = options
  const usedToken = localStorage.getItem('accessToken')
  const res = await fetch(`${BASE}${path}`, { ...fetchOptions, headers: authHeaders(fetchOptions) })

  if ((res.status === 401 || res.status === 403) && retry) {
    // 응답을 기다리는 사이 다른 요청이 이미 재발급을 끝냈다면 새 토큰으로 다시 보내기만 한다.
    const currentToken = localStorage.getItem('accessToken')
    if (currentToken && currentToken !== usedToken) return authRequest(path, options, false)

    let refreshed
    try {
      refreshed = await refreshTokens()
    } catch {
      // 서버에 닿지 못한 것이지 토큰이 만료된 게 아니므로 로그아웃시키지 않는다.
      throw new Error('서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.')
    }
    if (refreshed) return authRequest(path, options, false)

    clearSession()
    throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.')
  }

  return parseResponse(res, as)
}
