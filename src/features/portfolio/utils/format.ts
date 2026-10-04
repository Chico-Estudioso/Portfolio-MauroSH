const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "2024-10" -> "oct 2024"; "2026" -> "2026"; vacío -> "" */
export function formatMonth(value: string): string {
  if (/^\d{4}$/.test(value)) return value
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return ''
  const [, year, month] = match
  return `${MONTHS[Number(month) - 1] ?? ''} ${year ?? ''}`.trim()
}

/** Rango para la línea de tiempo. end null = "Actualidad". */
export function formatRange(start: string, end: string | null): string {
  const from = formatMonth(start)
  const to = end === null ? 'Actualidad' : formatMonth(end)
  if (from && to) return `${from} – ${to}`
  return from || to
}

/** Normaliza una URL escrita a mano (sin protocolo -> https) y descarta esquemas peligrosos */
export function safeUrl(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const withProtocol = /^[a-z]+:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}
