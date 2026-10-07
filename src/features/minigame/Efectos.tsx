import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { openGate } from './gate'
import {
  center,
  contains,
  elementRect,
  glyphRange,
  glyphRect,
  hideRanges,
  locateTargets,
  textRange,
  textStyleOf,
  toPage,
  type PageRect,
  type Targets,
  type TextStyle,
} from './glyphs'
import { canGrab, CODE, initialState, isIdle, isSolved, reduce, type Digit } from './puzzleMachine'
import './minigame.css'

type Piece = 'oMauro' | 'key' | 'contact' | 'photo' | Digit

interface Drag {
  piece: Piece
  /** move: arrastrar · flip: volcar el 8 · photo: clic o levantar la foto */
  mode: 'move' | 'flip' | 'photo'
  startX: number
  startY: number
  x: number
  y: number
  /** Distancia del puntero a la esquina de la pieza al cogerla */
  offsetX: number
  offsetY: number
  box: PageRect
}

const RAISE_DISTANCE = 40
/** Alto del 8 respecto a una letra: las dos «o» se solapan para que se toquen */
const STACK = 1.48
const SLOT = { width: 52, height: 64, gap: 10 }
const LOCK = { width: 110, height: 56 }

/** Sitio de la foto SIN levantar (al subirla, su rectángulo cambia, pero el 4 sale donde estaba) */
const photoHome = new WeakMap<HTMLImageElement, PageRect>()
function photoRect(img: HTMLImageElement): PageRect {
  if (img.style.transform === '') photoHome.set(img, elementRect(img))
  return photoHome.get(img) ?? elementRect(img)
}

/** Dónde vive cada cosa del puzzle, medido de la página real (coordenadas de página) */
function layout(t: Targets) {
  const o = glyphRect(t.oSerrano)
  // El 8: dos «o» apiladas que se solapan un poco; la de abajo ocupa el sitio de la de Serrano
  const keyHome: PageRect = {
    left: o.left,
    top: o.top - o.height * (STACK - 1),
    width: o.width,
    height: o.height * STACK,
  }
  const card = elementRect(t.contactCard)
  const button = t.emailButton ? elementRect(t.emailButton) : null
  const zoneLeft = button ? button.left + button.width + 24 : card.left + card.width / 2
  const zone: PageRect = {
    left: zoneLeft,
    top: card.top,
    width: Math.max(card.left + card.width - zoneLeft - 16, 80),
    height: card.height,
  }
  const title = toPage(textRange(t.contactTitle).getBoundingClientRect())
  // «Contacto» queda a la derecha del botón del correo, a su altura
  const rowCenter = button ? button.top + button.height / 2 : card.top + card.height / 2
  const contactRest = { left: zone.left + 8, top: rowCenter - title.height / 2 }
  const lock: PageRect = {
    left: contactRest.left,
    top: contactRest.top + title.height + 12,
    width: LOCK.width,
    height: LOCK.height,
  }
  const slots: PageRect[] = CODE.map((_, i) => ({
    left: contactRest.left + title.width + 20 + i * (SLOT.width + SLOT.gap),
    top: contactRest.top + (title.height - SLOT.height) / 2,
    width: SLOT.width,
    height: SLOT.height,
  }))
  const photo = t.photo ? photoRect(t.photo) : null
  return { o, keyHome, zone, title, contactRest, lock, slots, photo }
}

type Layout = ReturnType<typeof layout>

/** Caja que ocupa la llave: el ∞ es el 8 girado 90° sobre su centro */
function keyBox(l: Layout, inf: boolean): PageRect {
  if (!inf) return l.keyHome
  const c = center(l.keyHome)
  return {
    left: c.x - l.keyHome.height / 2,
    top: c.y - l.keyHome.width / 2,
    width: l.keyHome.height,
    height: l.keyHome.width,
  }
}

function slotAt(l: Layout, x: number, y: number): number {
  return l.slots.findIndex((s) => contains(s, x, y, 10))
}

export default function Efectos() {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reduce, initialState)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [, setTick] = useState(0)
  const lastClient = useRef<{ x: number; y: number } | null>(null)

  // Los manejadores leen siempre lo último sin volver a registrarse
  const live = useRef({ state, drag })
  useLayoutEffect(() => {
    live.current = { state, drag }
  })

  const targets = locateTargets()
  const l = targets ? layout(targets) : null

  /** Qué pieza hay bajo el puntero (solo las que se pueden coger ahora) */
  const hitTest = useCallback((x: number, y: number) => {
    const t = locateTargets()
    if (!t) return null
    const lay = layout(t)
    const s = live.current.state
    const hit = (piece: Piece, box: PageRect, mode: Drag['mode'] = 'move') =>
      ({ piece, box, mode }) as const

    if (canGrab(s, 'key')) {
      const box = keyBox(lay, s.key === 'inf')
      if (contains(box, x, y, 4)) {
        return hit('key', box, s.key === '8' && y > center(box).y ? 'flip' : 'move')
      }
    }
    if (canGrab(s, '4') && lay.photo && contains(fourBox(lay.photo), x, y, 4)) {
      return hit('4', fourBox(lay.photo))
    }
    const glyphs: [Piece, Parameters<typeof glyphRect>[0]][] = [
      ['oMauro', t.oMauro],
      ['S', t.sSerrano],
      ['3', t.three],
    ]
    for (const [piece, glyph] of glyphs) {
      const box = glyphRect(glyph)
      if (canGrab(s, piece) && contains(box, x, y, 3)) return hit(piece, box)
    }
    if (canGrab(s, 'contact') && contains(lay.title, x, y, 4)) return hit('contact', lay.title)
    if (canGrab(s, 'photo') && lay.photo && contains(lay.photo, x, y)) {
      return hit('photo', lay.photo, 'photo')
    }
    return null
  }, [])

  // Ratón y Ctrl: todo el puzzle va con Ctrl pulsado; sin Ctrl, la página es la de siempre
  useEffect(() => {
    function pointerDown(e: PointerEvent) {
      if (e.button !== 0 || !e.ctrlKey || e.pointerType !== 'mouse') return
      const found = hitTest(e.pageX, e.pageY)
      if (!found) return
      e.preventDefault()
      e.stopPropagation()
      lastClient.current = { x: e.clientX, y: e.clientY }
      setDrag({
        ...found,
        startX: e.pageX,
        startY: e.pageY,
        x: e.pageX,
        y: e.pageY,
        offsetX: e.pageX - found.box.left,
        offsetY: e.pageY - found.box.top,
      })
    }

    function pointerMove(e: PointerEvent) {
      const d = live.current.drag
      if (!d) return
      if (!e.ctrlKey) {
        setDrag(null)
        dispatch({ type: 'ctrlReleased' })
        return
      }
      lastClient.current = { x: e.clientX, y: e.clientY }
      if (d.mode === 'photo' && e.pageY - d.startY < -RAISE_DISTANCE) {
        dispatch({ type: 'raisePhoto' })
        setDrag(null)
        return
      }
      setDrag({ ...d, x: e.pageX, y: e.pageY })
    }

    function pointerUp(e: PointerEvent) {
      const d = live.current.drag
      if (!d) return
      e.preventDefault()
      setDrag(null)
      lastClient.current = null
      const t = locateTargets()
      if (!t) return
      const lay = layout(t)
      // Centro de la pieza al soltarla
      const cx = e.pageX - d.offsetX + d.box.width / 2
      const cy = e.pageY - d.offsetY + d.box.height / 2

      switch (d.piece) {
        case 'oMauro': {
          // Encima de la «o» de Serrano, formando un 8
          const o = lay.o
          const onTarget =
            Math.abs(cx - (o.left + o.width / 2)) < o.width * 0.6 &&
            cy < o.top + o.height * 0.3 &&
            cy > o.top - o.height * 1.3
          dispatch({ type: 'dropO', onTarget })
          break
        }
        case 'key':
          if (d.mode === 'flip') {
            dispatch({ type: 'flip', passedS: e.pageX <= center(glyphRect(t.sSerrano)).x })
          } else if (live.current.state.contactMoved && contains(lay.lock, cx, cy, 24)) {
            dispatch({ type: 'dropKeyOnLock' })
          }
          break
        case 'contact':
          dispatch({ type: 'moveContact', onTarget: contains(lay.zone, cx, cy) })
          break
        case 'photo':
          if (Math.hypot(e.pageX - d.startX, e.pageY - d.startY) < 5) {
            dispatch({ type: 'photoClick' })
          }
          break
        case '3':
        case 'S':
        case '4': {
          const slot = slotAt(lay, cx, cy)
          if (slot >= 0 && live.current.state.unlocked) {
            dispatch({ type: 'dropDigit', digit: d.piece, slot })
          }
          break
        }
      }
    }

    function keyUp(e: KeyboardEvent) {
      if (e.key === 'Control' && live.current.drag) {
        setDrag(null)
        dispatch({ type: 'ctrlReleased' })
      }
    }

    // Ctrl+clic en Mac abre el menú contextual: aquí no, si es sobre una pieza
    function contextMenu(e: MouseEvent) {
      if (e.ctrlKey && (live.current.drag || hitTest(e.pageX, e.pageY))) e.preventDefault()
    }

    function resize() {
      setTick((n) => n + 1)
    }

    document.addEventListener('pointerdown', pointerDown, true)
    document.addEventListener('pointermove', pointerMove, true)
    document.addEventListener('pointerup', pointerUp, true)
    document.addEventListener('contextmenu', contextMenu, true)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('pointerdown', pointerDown, true)
      document.removeEventListener('pointermove', pointerMove, true)
      document.removeEventListener('pointerup', pointerUp, true)
      document.removeEventListener('contextmenu', contextMenu, true)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('resize', resize)
    }
  }, [hitTest])

  // Al arrastrar cerca del borde de la ventana, la página se desplaza sola
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    let frame = 0
    const step = () => {
      const c = lastClient.current
      if (c) {
        const edge = 70
        const dy = c.y < edge ? -14 : c.y > window.innerHeight - edge ? 14 : 0
        if (dy !== 0) {
          window.scrollBy(0, dy)
          setDrag((d) => (d ? { ...d, x: c.x + window.scrollX, y: c.y + window.scrollY } : d))
        }
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [dragging])

  // Un fallo: destello y todo vuelve a su sitio
  const flash = state.failed
  useEffect(() => {
    if (!state.failed) return
    const timer = setTimeout(() => {
      dispatch({ type: 'reset' })
    }, 600)
    return () => {
      clearTimeout(timer)
    }
  }, [state.failed])

  // Letras «fuera de su sitio»: invisibles en la página mientras su pieza está fuera
  const hideKey = [
    state.key,
    drag?.piece,
    state.contactMoved,
    state.slots.join(','),
    targets ? 'ok' : 'no',
  ].join('|')
  useEffect(() => {
    const t = locateTargets()
    if (!t) return
    const ranges: Range[] = []
    const s = live.current.state
    const d = live.current.drag
    if (s.key !== 'none' || d?.piece === 'oMauro') ranges.push(glyphRange(t.oMauro))
    if (s.key !== 'none') ranges.push(glyphRange(t.oSerrano))
    if (s.slots.includes('S') || d?.piece === 'S') ranges.push(glyphRange(t.sSerrano))
    if (s.slots.includes('3') || d?.piece === '3') ranges.push(glyphRange(t.three))
    if (s.contactMoved || d?.piece === 'contact') ranges.push(textRange(t.contactTitle))
    return hideRanges(ranges)
  }, [hideKey])

  // La foto sube (y al arrastrarla hacia arriba, se adelanta un poco)
  const photoLift = state.photoRaised
    ? -1
    : drag?.piece === 'photo'
      ? Math.min(0, drag.y - drag.startY)
      : 0
  useEffect(() => {
    const img = document.querySelector<HTMLImageElement>('img.hero__photo')
    if (!img || photoLift === 0) return
    img.style.transition = 'transform var(--duration-base) var(--easing-standard)'
    img.style.transform =
      photoLift === -1 ? 'translateY(-85%) rotate(-6deg)' : `translateY(${String(photoLift)}px)`
    return () => {
      img.style.transform = ''
      img.style.transition = ''
    }
  }, [photoLift])

  if (!targets || !l) return null
  if (isIdle(state) && !drag && !flash) return null

  const pieceAt = (piece: Piece, home: PageRect): PageRect =>
    drag?.piece === piece && drag.mode === 'move'
      ? { ...home, left: drag.x - drag.offsetX, top: drag.y - drag.offsetY }
      : home

  const nameStyle = textStyleOf(targets.oMauro.node)
  const children: ReactNode[] = []

  // «o» de Mauro en el aire
  if (drag?.piece === 'oMauro') {
    const box = pieceAt('oMauro', drag.box)
    children.push(
      <Glyph key="oMauro" box={box} style={nameStyle} lifted>
        {targets.oMauro.node.data[targets.oMauro.index]}
      </Glyph>,
    )
  }

  // La llave: 8 o ∞
  if (state.key !== 'none') {
    const inf = state.key === 'inf'
    const home = state.unlocked
      ? (() => {
          const c = center(l.lock)
          const box = keyBox(l, true)
          return { ...box, left: c.x - box.width / 2, top: c.y - box.height / 2 }
        })()
      : keyBox(l, inf)
    const moving = drag?.piece === 'key' && drag.mode === 'move'
    const box = moving ? pieceAt('key', home) : home
    // Volcando: gira según lo que se arrastra hacia la S
    let angle = inf ? 90 : 0
    if (drag?.piece === 'key' && drag.mode === 'flip') {
      const sx = center(glyphRect(targets.sSerrano)).x
      const progress = (drag.startX - drag.x) / Math.max(drag.startX - sx, 1)
      angle = Math.max(0, Math.min(1, progress)) * 90
    }
    children.push(
      <KeyPiece
        key="key"
        box={box}
        o={l.o}
        angle={angle}
        style={nameStyle}
        char={targets.oMauro.node.data[targets.oMauro.index] ?? 'o'}
        lifted={moving}
        glow={inf}
      />,
    )
  }

  // «Contacto» en su nuevo sitio (o en el aire)
  if (state.contactMoved || drag?.piece === 'contact') {
    const home = state.contactMoved
      ? { ...l.title, left: l.contactRest.left, top: l.contactRest.top }
      : l.title
    children.push(
      <Glyph
        key="contact"
        box={pieceAt('contact', home)}
        style={textStyleOf(targets.contactTitle)}
        lifted={drag?.piece === 'contact'}
      >
        {targets.contactTitle.textContent}
      </Glyph>,
    )
  }

  // Cerradura ∞ y huecos del código
  if (state.contactMoved) {
    children.push(<Lock key="lock" box={l.lock} open={state.unlocked} />)
  }
  if (state.unlocked) {
    l.slots.forEach((slot, i) => {
      children.push(<Slot key={`slot-${String(i)}`} box={slot} />)
    })
  }

  // Piezas del código: 3, S y 4
  const digitHome = (digit: Digit, rest: PageRect): PageRect => {
    const i = state.slots.indexOf(digit)
    if (i < 0) return pieceAt(digit, rest)
    const slot = l.slots[i] ?? rest
    return {
      ...rest,
      left: slot.left + (slot.width - rest.width) / 2,
      top: slot.top + (slot.height - rest.height) / 2,
    }
  }
  const digits: [Digit, PageRect, TextStyle, string][] = [
    ['3', glyphRect(targets.three), textStyleOf(targets.three.node), '3'],
    [
      'S',
      glyphRect(targets.sSerrano),
      nameStyle,
      targets.sSerrano.node.data[targets.sSerrano.index] ?? 'S',
    ],
  ]
  if (state.photoRaised && l.photo) digits.push(['4', fourBox(l.photo), nameStyle, '4'])
  for (const [digit, rest, style, char] of digits) {
    const placed = state.slots.includes(digit)
    const held = drag?.piece === digit
    if (!placed && !held && digit !== '4') continue
    // Ya en su hueco: con la letra del título y a la medida del hueco
    const slotStyle = placed ? { ...nameStyle, fontSize: `${String(SLOT.height * 0.75)}px` } : style
    children.push(
      <Glyph
        key={`d-${digit}`}
        box={digitHome(digit, placed ? { ...rest, width: SLOT.width, height: SLOT.height } : rest)}
        style={slotStyle}
        lifted={held}
        placed={placed}
      >
        {char}
      </Glyph>,
    )
  }

  if (isSolved(state)) {
    children.push(
      <button
        key="enter"
        type="button"
        className="puzzle-enter"
        style={{ left: l.lock.left, top: l.lock.top + l.lock.height + 16 }}
        onClick={() => {
          openGate()
          void navigate('/secreto/entrar')
        }}
      >
        Entrar
      </button>,
    )
  }

  return createPortal(
    <div className="puzzle-layer" aria-hidden={!isSolved(state)}>
      {children}
      {flash && <div className="puzzle-flash" />}
    </div>,
    document.body,
  )
}

/** Donde aparece el 4: en el sitio de la foto, cuando la foto sube */
function fourBox(photo: PageRect): PageRect {
  const size = photo.height * 0.6
  return {
    left: photo.left + (photo.width - size * 0.6) / 2,
    top: photo.top + (photo.height - size) / 2,
    width: size * 0.6,
    height: size,
  }
}

function boxStyle(box: PageRect): CSSProperties {
  return { left: box.left, top: box.top, width: box.width, height: box.height }
}

function Glyph({
  box,
  style,
  lifted = false,
  placed = false,
  children,
}: {
  box: PageRect
  style: TextStyle
  lifted?: boolean
  placed?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={`puzzle-piece${lifted ? ' is-lifted' : ''}${placed ? ' is-placed' : ''}`}
      style={{ ...(style as CSSProperties), ...boxStyle(box) }}
    >
      {children}
    </span>
  )
}

function KeyPiece({
  box,
  o,
  angle,
  style,
  char,
  lifted,
  glow,
}: {
  box: PageRect
  o: PageRect
  angle: number
  style: TextStyle
  char: string
  lifted: boolean
  glow: boolean
}) {
  // Siempre se dibuja como el 8 vertical y se gira: así el volcado es continuo
  const c = center(box)
  const eight: PageRect = {
    left: c.x - o.width / 2,
    top: c.y - (o.height * STACK) / 2,
    width: o.width,
    height: o.height * STACK,
  }
  return (
    <span
      className={`puzzle-key${lifted ? ' is-lifted' : ''}${glow ? ' is-infinite' : ''}`}
      style={{ ...boxStyle(eight), transform: `rotate(${String(angle)}deg)` }}
    >
      <span className="puzzle-key__o" style={{ ...(style as CSSProperties), height: o.height }}>
        {char}
      </span>
      <span className="puzzle-key__o" style={{ ...(style as CSSProperties), height: o.height }}>
        {char}
      </span>
    </span>
  )
}

function Lock({ box, open }: { box: PageRect; open: boolean }) {
  return (
    <svg
      className={`puzzle-lock${open ? ' is-open' : ''}`}
      style={boxStyle(box)}
      viewBox="0 0 110 56"
      aria-hidden="true"
    >
      <path
        d="M55 28 C 40 6, 10 6, 10 28 C 10 50, 40 50, 55 28 C 70 6, 100 6, 100 28 C 100 50, 70 50, 55 28 Z"
        fill="none"
        strokeWidth="4"
        strokeDasharray={open ? undefined : '6 6'}
      />
    </svg>
  )
}

function Slot({ box }: { box: PageRect }) {
  return <span className="puzzle-slot" style={boxStyle(box)} />
}
