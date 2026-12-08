import { useEffect, useRef } from 'react'

export function useKeys(handlers: Record<string, () => void>, enabled = true): void {
  const ref = useRef(handlers)
  ref.current = handlers
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const h = Object.hasOwn(ref.current, e.key) ? ref.current[e.key] : undefined
      if (!h) return
      e.preventDefault()
      h()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
