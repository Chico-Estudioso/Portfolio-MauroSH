/**
 * Confeti de fichas y palos (DOM + CSS, sin librerías). No hace nada con
 * `prefers-reduced-motion: reduce`.
 */
const PIECES = ['🃏', '💜', '♠', '♥', '♦', '♣', '🔥']

function reducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function celebrate(size: 'small' | 'big' = 'small'): void {
  if (typeof document === 'undefined' || reducedMotion()) return
  const layer = document.createElement('div')
  layer.className = 'confetti'
  layer.setAttribute('aria-hidden', 'true')
  const count = size === 'big' ? 36 : 14
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span')
    piece.className = 'confetti__piece'
    piece.textContent = PIECES[i % PIECES.length] ?? '🃏'
    piece.style.setProperty('--x', `${String(Math.round(Math.random() * 100))}vw`)
    piece.style.setProperty('--drift', `${String(Math.round(Math.random() * 160 - 80))}px`)
    piece.style.setProperty('--spin', `${String(Math.round(Math.random() * 720 - 360))}deg`)
    piece.style.setProperty('--delay', `${String(Math.round(Math.random() * 400))}ms`)
    layer.append(piece)
  }
  document.body.append(layer)
  window.setTimeout(() => {
    layer.remove()
  }, 2600)
}
