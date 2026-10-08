import { useEffect, useRef, useState } from 'react'

const DURATION = 600

/** Número que sube contando hasta su valor (al instante con movimiento reducido) */
export function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = from.current
    from.current = value
    if (start === value) return
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const t = reduced ? 1 : Math.min(1, (now - began) / DURATION)
      setShown(Math.round(start + (value - start) * t))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [value])

  return <>{shown}</>
}
