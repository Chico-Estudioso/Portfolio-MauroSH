/** "¡Hola, Señor Joker!" -> "hola-senor-joker" */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}

/** Normaliza una lista de tags escrita como "anime, Naruto ,  anime" */
export function parseTags(raw: string, max: number): string[] {
  const tags = raw
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0 && t.length <= 30)
  return [...new Set(tags)].slice(0, max)
}
