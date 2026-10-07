/**
 * Localiza en la página las letras y elementos del puzzle SIN tocar el DOM: usa rangos de
 * texto (Range) para medir cada letra y la API de Custom Highlight para «esconderla» mientras
 * la pieza está fuera. Así, antes de pulsar Ctrl, el HTML es exactamente el de siempre.
 */

/** Una letra concreta dentro de un nodo de texto */
export interface Glyph {
  node: Text
  index: number
}

export interface PageRect {
  left: number
  top: number
  width: number
  height: number
}

export interface Targets {
  oMauro: Glyph
  oSerrano: Glyph
  sSerrano: Glyph
  three: Glyph
  contactTitle: HTMLElement
  contactCard: HTMLElement
  emailButton: HTMLElement | null
  photo: HTMLImageElement | null
}

/** Rectángulo en coordenadas de página (no se mueve al hacer scroll) */
export function toPage(rect: DOMRect): PageRect {
  return {
    left: rect.left + window.scrollX,
    top: rect.top + window.scrollY,
    width: rect.width,
    height: rect.height,
  }
}

export function glyphRange(glyph: Glyph): Range {
  const range = document.createRange()
  range.setStart(glyph.node, glyph.index)
  range.setEnd(glyph.node, glyph.index + 1)
  return range
}

export function glyphRect(glyph: Glyph): PageRect {
  return toPage(glyphRange(glyph).getBoundingClientRect())
}

export function elementRect(el: Element): PageRect {
  return toPage(el.getBoundingClientRect())
}

export function contains(rect: PageRect, x: number, y: number, pad = 0): boolean {
  return (
    x >= rect.left - pad &&
    x <= rect.left + rect.width + pad &&
    y >= rect.top - pad &&
    y <= rect.top + rect.height + pad
  )
}

export function center(rect: PageRect): { x: number; y: number } {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function firstText(el: Element | null): Text | null {
  if (!el) return null
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const node = walker.nextNode()
  return node instanceof Text ? node : null
}

/** Primer dígito «3» suelto (no parte de otro número) dentro de un elemento */
function findThree(root: Element | null): Glyph | null {
  if (!root) return null
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node instanceof Text)) continue
    const text = node.data
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '3' && !/\d/.test(text[i - 1] ?? '') && !/\d/.test(text[i + 1] ?? '')) {
        return { node, index: i }
      }
    }
  }
  return null
}

/** Busca todas las piezas; null si a la página le falta alguna (p. ej. sin «3» en Sobre mí) */
export function locateTargets(): Targets | null {
  const nameNode = firstText(document.querySelector('.hero__title'))
  const contactTitle = document.querySelector<HTMLElement>('#contacto-titulo')
  const contactCard = document.querySelector<HTMLElement>('#contacto .contact')
  const three = findThree(document.querySelector('#sobre-mi .about'))
  if (!nameNode || !contactTitle || !contactCard || !three) return null

  const name = nameNode.data.toLowerCase()
  const mauro = name.indexOf('mauro')
  const serrano = name.indexOf('serrano')
  if (mauro < 0 || serrano < 0) return null

  return {
    oMauro: { node: nameNode, index: mauro + 4 },
    sSerrano: { node: nameNode, index: serrano },
    oSerrano: { node: nameNode, index: serrano + 6 },
    three,
    contactTitle,
    contactCard,
    emailButton: contactCard.querySelector<HTMLElement>('a.button--primary'),
    photo: document.querySelector<HTMLImageElement>('img.hero__photo'),
  }
}

/** Estilo de texto que se copia a las piezas flotantes */
export interface TextStyle {
  fontFamily?: string
  fontSize?: string
  fontWeight?: string
  fontStyle?: string
  letterSpacing?: string
  textTransform?: CSSStyleDeclaration['textTransform']
  lineHeight?: string
  color?: string
  textShadow?: string
}

/** Estilo de texto de una letra, para que su pieza flotante sea idéntica */
export function textStyleOf(node: Node): TextStyle {
  const el = node instanceof Element ? node : node.parentElement
  if (!el) return {}
  const s = getComputedStyle(el)
  return {
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    fontWeight: s.fontWeight,
    fontStyle: s.fontStyle,
    letterSpacing: s.letterSpacing,
    textTransform: s.textTransform,
    lineHeight: s.lineHeight,
    color: s.color,
    textShadow: s.textShadow,
  }
}

const HIGHLIGHT = 'msh-fuera'

/** Hace invisibles estas letras (sin tocar el DOM). Devuelve cómo deshacerlo. */
export function hideRanges(ranges: Range[]): () => void {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return () => undefined
  if (ranges.length === 0) {
    CSS.highlights.delete(HIGHLIGHT)
    return () => undefined
  }
  CSS.highlights.set(HIGHLIGHT, new Highlight(...ranges))
  return () => {
    CSS.highlights.delete(HIGHLIGHT)
  }
}

export function textRange(el: Element): Range {
  const range = document.createRange()
  range.selectNodeContents(el)
  return range
}
