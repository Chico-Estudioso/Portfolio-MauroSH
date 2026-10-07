/**
 * Lógica del puzzle de la puerta secreta, sin DOM: estado + evento → nuevo estado.
 * La solución completa está en README.md de esta carpeta.
 *
 * Fallos que reinician TODO: llevar la llave a la cerradura cuando aún es un 8, levantar la
 * foto sin el número exacto de clics, poner una pieza en el hueco que no es y soltar Ctrl a
 * mitad de un movimiento (entre un paso y otro sí se puede soltar).
 * Lo demás (soltar una pieza fuera de sitio) solo devuelve esa pieza, sin penalizar.
 */

export const PHOTO_CLICKS = 33

/** Piezas del código, en orden: hueco 1, 2 y 3 */
export const CODE = ['3', 'S', '4'] as const
export type Digit = (typeof CODE)[number]

export interface PuzzleState {
  /** Forma de la llave: sin formar, 8 (dos «o» juntas) o ∞ (el 8 volcado) */
  key: 'none' | '8' | 'inf'
  /** El título «Contacto» ya está en el hueco junto al correo (aparece la cerradura) */
  contactMoved: boolean
  /** La llave ∞ está en la cerradura (aparecen los huecos del código) */
  unlocked: boolean
  photoClicks: number
  /** La foto se ha levantado y deja ver el 4 */
  photoRaised: boolean
  slots: [Digit | null, Digit | null, Digit | null]
  /** Vuelta al principio por un fallo (la capa anima la vuelta y luego limpia) */
  failed: boolean
}

export type PuzzleEvent =
  | { type: 'dropO'; onTarget: boolean }
  | { type: 'flip'; passedS: boolean }
  | { type: 'moveContact'; onTarget: boolean }
  | { type: 'dropKeyOnLock' }
  | { type: 'photoClick' }
  | { type: 'raisePhoto' }
  | { type: 'dropDigit'; digit: Digit; slot: number }
  | { type: 'ctrlReleased' }
  | { type: 'reset' }

export const initialState: PuzzleState = {
  key: 'none',
  contactMoved: false,
  unlocked: false,
  photoClicks: 0,
  photoRaised: false,
  slots: [null, null, null],
  failed: false,
}

const fail = (): PuzzleState => ({ ...initialState, failed: true })

export function reduce(state: PuzzleState, event: PuzzleEvent): PuzzleState {
  if (event.type === 'reset') return initialState
  if (state.failed) return state

  switch (event.type) {
    // Soltar Ctrl con una pieza agarrada rompe el puzzle
    case 'ctrlReleased':
      return fail()

    case 'dropO':
      // Encajar la «o» cuesta: si no cae encima, simplemente vuelve
      return state.key === 'none' && event.onTarget ? { ...state, key: '8' } : state

    case 'flip':
      return state.key === '8' && event.passedS ? { ...state, key: 'inf' } : state

    case 'moveContact':
      return !state.contactMoved && event.onTarget ? { ...state, contactMoved: true } : state

    case 'dropKeyOnLock':
      if (!state.contactMoved || state.unlocked || state.key === 'none') return state
      // Solo abre la llave en forma de ∞; el 8 rompe el puzzle
      return state.key === 'inf' ? { ...state, unlocked: true } : fail()

    case 'photoClick':
      return state.photoRaised ? state : { ...state, photoClicks: state.photoClicks + 1 }

    case 'raisePhoto':
      if (state.photoRaised) return state
      return state.photoClicks === PHOTO_CLICKS ? { ...state, photoRaised: true } : fail()

    case 'dropDigit': {
      if (!state.unlocked || event.slot < 0 || event.slot > 2) return state
      if (state.slots.includes(event.digit)) return state
      if (CODE[event.slot] !== event.digit) return fail()
      const slots: PuzzleState['slots'] = [...state.slots]
      slots[event.slot] = event.digit
      return { ...state, slots }
    }
  }
}

/** ¿Se puede coger esta pieza ahora? (si no, el clic no hace nada: no hay pistas) */
export function canGrab(
  state: PuzzleState,
  piece: 'oMauro' | 'key' | 'contact' | 'photo' | Digit,
): boolean {
  if (state.failed) return false
  switch (piece) {
    case 'oMauro':
      return state.key === 'none'
    case 'key':
      return state.key !== 'none' && !state.unlocked
    case 'contact':
      return !state.contactMoved
    case 'photo':
      return !state.photoRaised
    case '3':
    case 'S':
      return state.unlocked && !state.slots.includes(piece)
    case '4':
      return state.unlocked && state.photoRaised && !state.slots.includes('4')
  }
}

export function isSolved(state: PuzzleState): boolean {
  return state.slots.every((digit, i) => digit === CODE[i])
}

/** ¿Hay partida en curso? (si no, la capa no pinta nada y la página queda intacta) */
export function isIdle(state: PuzzleState): boolean {
  return state.key === 'none' && !state.contactMoved && state.photoClicks === 0 && !state.failed
}
