import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** PC: 위 메뉴 · 띠 아래 남은 높이를 다 쓴다 (띠는 시연 · 동기화에 따라 있을 때도 없을 때도 있어 잰다) */
export function useFillHeight(on: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(56)
  useLayoutEffect(() => {
    const el = ref.current
    if (!on || !el) return
    const measure = () => setTop(Math.round(el.getBoundingClientRect().top + window.scrollY))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el.parentElement!)
    return () => ro.disconnect()
  }, [on])
  return { ref, style: on ? { height: `calc(100dvh - ${top}px)` } : undefined }
}

export function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(() => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)').matches : false))
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return desktop
}
