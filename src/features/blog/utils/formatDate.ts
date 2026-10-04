const formatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatDate(date: Date | null): string {
  return date ? formatter.format(date) : 'Sin fecha'
}
