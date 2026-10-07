import { describe, expect, it } from 'vitest'
import {
  canGrab,
  initialState,
  isIdle,
  isSolved,
  PHOTO_CLICKS,
  reduce,
  type PuzzleEvent,
  type PuzzleState,
} from './puzzleMachine'

const run = (events: PuzzleEvent[], from: PuzzleState = initialState) => events.reduce(reduce, from)

const clicks = (n: number): PuzzleEvent[] =>
  Array.from({ length: n }, () => ({ type: 'photoClick' }) as const)

/** Hasta la cerradura abierta */
const UNLOCKED: PuzzleEvent[] = [
  { type: 'dropO', onTarget: true },
  { type: 'flip', passedS: true },
  { type: 'moveContact', onTarget: true },
  { type: 'dropKeyOnLock' },
]

describe('puzzle: camino completo', () => {
  it('8 → ∞ → cerradura → 3 · S · 4 lo resuelve', () => {
    const state = run([
      ...UNLOCKED,
      { type: 'dropDigit', digit: '3', slot: 0 },
      { type: 'dropDigit', digit: 'S', slot: 1 },
      ...clicks(PHOTO_CLICKS),
      { type: 'raisePhoto' },
      { type: 'dropDigit', digit: '4', slot: 2 },
    ])
    expect(isSolved(state)).toBe(true)
    expect(state.failed).toBe(false)
  })

  it('la foto se puede preparar antes de abrir la cerradura', () => {
    const state = run([
      ...clicks(PHOTO_CLICKS),
      { type: 'raisePhoto' },
      ...UNLOCKED,
      { type: 'dropDigit', digit: '4', slot: 2 },
      { type: 'dropDigit', digit: '3', slot: 0 },
      { type: 'dropDigit', digit: 'S', slot: 1 },
    ])
    expect(isSolved(state)).toBe(true)
  })
})

describe('puzzle: lo que NO penaliza', () => {
  it('soltar la «o» fuera del sitio, no llegar a la S o dejar Contacto fuera', () => {
    const state = run([
      { type: 'dropO', onTarget: false },
      { type: 'dropO', onTarget: true },
      { type: 'flip', passedS: false },
      { type: 'moveContact', onTarget: false },
    ])
    expect(state.failed).toBe(false)
    expect(state.key).toBe('8')
    expect(state.contactMoved).toBe(false)
  })

  it('llevar la llave a la cerradura antes de que exista no hace nada', () => {
    const state = run([{ type: 'dropO', onTarget: true }, { type: 'dropKeyOnLock' }])
    expect(state.failed).toBe(false)
    expect(state.unlocked).toBe(false)
  })
})

describe('puzzle: fallos que reinician todo', () => {
  it('la llave en forma de 8 en la cerradura', () => {
    const state = run([
      { type: 'dropO', onTarget: true },
      { type: 'moveContact', onTarget: true },
      { type: 'dropKeyOnLock' },
    ])
    expect(state.failed).toBe(true)
    expect(state.key).toBe('none')
    expect(state.contactMoved).toBe(false)
  })

  it.each([PHOTO_CLICKS - 1, PHOTO_CLICKS + 1, 0])('levantar la foto con %i clics', (n) => {
    const state = run([...UNLOCKED, ...clicks(n), { type: 'raisePhoto' }])
    expect(state.failed).toBe(true)
    expect(state.unlocked).toBe(false)
  })

  it('soltar Ctrl a mitad de un movimiento', () => {
    const state = run([...UNLOCKED, { type: 'ctrlReleased' }])
    expect(state.failed).toBe(true)
    expect(state.unlocked).toBe(false)
  })

  it('una pieza en el hueco equivocado', () => {
    const state = run([...UNLOCKED, { type: 'dropDigit', digit: 'S', slot: 0 }])
    expect(state.failed).toBe(true)
    expect(state.slots).toEqual([null, null, null])
  })

  it('tras un fallo no se puede seguir hasta reiniciar', () => {
    const failed = run([...UNLOCKED, { type: 'dropDigit', digit: '4', slot: 0 }])
    expect(run([{ type: 'dropO', onTarget: true }], failed).key).toBe('none')
    expect(run([{ type: 'reset' }], failed)).toEqual(initialState)
  })
})

describe('canGrab', () => {
  it('al principio solo se puede coger la «o», Contacto y la foto', () => {
    expect(canGrab(initialState, 'oMauro')).toBe(true)
    expect(canGrab(initialState, 'contact')).toBe(true)
    expect(canGrab(initialState, 'photo')).toBe(true)
    expect(canGrab(initialState, 'key')).toBe(false)
    expect(canGrab(initialState, '3')).toBe(false)
    expect(canGrab(initialState, 'S')).toBe(false)
  })

  it('las piezas del código solo con la cerradura abierta; el 4 además con la foto levantada', () => {
    const unlocked = run(UNLOCKED)
    expect(canGrab(unlocked, '3')).toBe(true)
    expect(canGrab(unlocked, 'S')).toBe(true)
    expect(canGrab(unlocked, '4')).toBe(false)
    const raised = run([...clicks(PHOTO_CLICKS), { type: 'raisePhoto' }], unlocked)
    expect(canGrab(raised, '4')).toBe(true)
  })

  it('una pieza ya colocada no se vuelve a coger', () => {
    const state = run([...UNLOCKED, { type: 'dropDigit', digit: '3', slot: 0 }])
    expect(canGrab(state, '3')).toBe(false)
  })
})

describe('isIdle', () => {
  it('solo sin partida empezada', () => {
    expect(isIdle(initialState)).toBe(true)
    expect(isIdle(run([{ type: 'photoClick' }]))).toBe(false)
    expect(isIdle(run([{ type: 'dropO', onTarget: true }]))).toBe(false)
  })
})
