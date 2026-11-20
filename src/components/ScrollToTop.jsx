import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// 화면 이동 때의 스크롤 위치를 앱이 직접 관리한다.
// - 새로 들어가는 화면(PUSH)은 맨 위에서 시작한다.
// - 뒤로/앞으로 가기(POP)는 그 화면을 떠날 때의 위치로 돌려놓는다.
//
// 브라우저 기본 복원(scrollRestoration: 'auto')에 맡기면, 돌아온 순간 메인은 아직 기사를 불러오는 중이라
// 페이지가 짧아 목표 위치까지 내려가지 못한다. 그 뒤 위쪽 영역이 채워지면 브라우저의 스크롤 고정(scroll anchoring)이
// 화면을 계속 밀어 내려서, 떠날 때보다 훨씬 아래(다른 구역)에 멈췄다. 그래서 복원을 끄고, 내용이 자라는 동안
// 목표 위치를 다시 맞춘다.

const STORAGE_KEY = 'scrollPositions'
const MAX_ENTRIES = 50
const RESTORE_TIMEOUT_MS = 4000 // 늦게 오는 응답까지 기다리는 최대 시간
const SETTLE_MS = 600           // 목표에 닿은 뒤에도 이만큼은 아래 내용이 늘어 밀리는지 지켜본다

function readPositions() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {} } catch { return {} }
}

function savePosition(key, y) {
  try {
    const positions = readPositions()
    delete positions[key] // 최근 것이 뒤로 가게 지웠다가 다시 넣는다
    positions[key] = Math.round(y)
    const keys = Object.keys(positions)
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) delete positions[old]
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
  } catch {
    // 저장소를 못 쓰면 복원 없이 맨 위에서 시작한다
  }
}

export default function ScrollToTop() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const prevPathnameRef = useRef(location.pathname)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  // 지금 화면의 위치를 계속 기록한다. 떠나는 순간에 읽으면 이미 다음 화면이 그려져 값이 틀어질 수 있다.
  useEffect(() => {
    const key = location.key
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => savePosition(key, window.scrollY))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [location.key])

  // 그리기 전에 위치를 정해야 이전 화면의 스크롤 위치가 한 번 보였다가 튀지 않는다.
  useLayoutEffect(() => {
    const pathChanged = prevPathnameRef.current !== location.pathname
    prevPathnameRef.current = location.pathname

    if (navigationType !== 'POP') {
      // 같은 화면 안에서 주소만 바꾸는 경우(카테고리·탭 전환 등 replace)는 보던 자리를 그대로 둔다
      if (pathChanged) window.scrollTo(0, 0)
      return
    }

    // 첫 진입·새로고침의 'default' 키는 다른 방문의 값과 겹칠 수 있어 복원하지 않는다
    if (location.key === 'default') return
    const target = readPositions()[location.key] ?? 0
    window.scrollTo(0, target)
    if (target === 0) return

    // 복원하는 동안은 스크롤 고정을 끈다. 다 불러오면 떠날 때와 같은 배치가 되므로 같은 y 가 같은 자리다.
    // 켜 두면 위쪽이 채워질 때마다 화면이 한 프레임씩 아래로 밀렸다가 다시 돌아와 튀어 보인다.
    const root = document.documentElement
    const prevAnchor = root.style.overflowAnchor
    root.style.overflowAnchor = 'none'

    // 내용이 늦게 와서 아직 목표까지 내려갈 수 없거나, 위쪽이 채워지며 밀리면 다시 맞춘다.
    // 사용자가 직접 스크롤하기 시작하면 그 뜻을 따르고 그만둔다.
    let stopped = false
    let reachedAt = 0
    const startedAt = performance.now()
    const stop = () => { stopped = true }
    const userEvents = ['wheel', 'touchstart', 'keydown', 'mousedown']
    userEvents.forEach(e => window.addEventListener(e, stop, { passive: true, once: true }))

    let frame = 0
    const finish = () => { root.style.overflowAnchor = prevAnchor }
    let lastHeight = root.scrollHeight
    const tick = () => {
      if (stopped) return finish()
      const now = performance.now()
      // 아직 내용이 늘고 있으면(늦게 온 영역) 안정됐다고 보지 않는다
      if (root.scrollHeight !== lastHeight) {
        lastHeight = root.scrollHeight
        reachedAt = 0
      }
      if (Math.abs(window.scrollY - target) > 1) {
        window.scrollTo(0, target)
        reachedAt = Math.abs(window.scrollY - target) <= 1 ? now : 0
      } else if (!reachedAt) {
        reachedAt = now
      }
      if (now - startedAt > RESTORE_TIMEOUT_MS || (reachedAt && now - reachedAt > SETTLE_MS)) return finish()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      finish()
      userEvents.forEach(e => window.removeEventListener(e, stop))
    }
  }, [location.key, location.pathname, navigationType])

  return null
}
