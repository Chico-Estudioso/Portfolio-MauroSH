import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface HostingSite {
  site: string
  [key: string]: unknown
}

const config = JSON.parse(
  readFileSync(new URL('../../firebase.json', import.meta.url), 'utf8'),
) as {
  hosting: HostingSite[]
}

describe('firebase.json · hosting', () => {
  it('publica en las dos direcciones', () => {
    expect(config.hosting.map((h) => h.site)).toEqual(['portfolio-maurosh', 'maurosh'])
  })

  // firebase.json no deja compartir configuración entre sitios: si se cambia una cabecera o la
  // reescritura en un bloque y no en el otro, las dos direcciones sirven cosas distintas.
  it('los bloques son idénticos salvo el nombre del sitio', () => {
    const [first, ...rest] = config.hosting.map(({ site: _site, ...block }) => block)
    for (const block of rest) expect(block).toEqual(first)
  })
})
