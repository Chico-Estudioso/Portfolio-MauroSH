/**
 * Dibujo pixel art a partir de un mapa de texto: cada carácter es un píxel y "." es vacío.
 * Los colores salen de clases CSS (`pixel--<letra>`) que usan tokens del tema.
 */
export type PixelMap = readonly string[]

interface Run {
  x: number
  y: number
  w: number
  key: string
}

/** Junta píxeles seguidos del mismo color en un solo rectángulo (menos nodos en el DOM) */
export function toRuns(map: PixelMap): Run[] {
  const runs: Run[] = []
  map.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const key = row.charAt(x)
      let w = 1
      while (row.charAt(x + w) === key) w++
      if (key !== '.') runs.push({ x, y, w, key })
      x += w
    }
  })
  return runs
}

/*
 * Dibujos propios (no copian ningún arte existente).
 * Letras: K borde · W cara de la carta · P morado chillón · G verde Joker · N verde neón
 * S piel · B tinta · R rosa · L lavanda claro · Y paja/rayo · p morado claro
 */

/** Joker de Mauro: gorro de bufón morado y verde, sonrisa y gorguera */
export const JOKER_FRONT: PixelMap = [
  'KKKKKKKKKKKKKKKKKK',
  'KWWWWWWWWWWWWWWWWK',
  'KWPWWWWWWWWWWWWWWK',
  'KWWWNWWWWWWWWNWWWK',
  'KWWWPPWWWWWWGGWWWK',
  'KWWWWPPPWWGGGWWWWK',
  'KWWWWPPPPGGGGWWWWK',
  'KWWWPPPPPGGGGGWWWK',
  'KWWNNNNNNNNNNNNWWK',
  'KWWNSSSSSSSSSSNWWK',
  'KWWNSBBSSSSBBSNWWK',
  'KWWNSBBSSSSBBSNWWK',
  'KWWWSSSSRRSSSSWWWK',
  'KWWWRSSSSSSSSRWWWK',
  'KWWWSBSSSSSSBSWWWK',
  'KWWWSSBBBBBBSSWWWK',
  'KWWWWSSLLLLSSWWWWK',
  'KWWWWWSSSSSSWWWWWK',
  'KWWWWWWPPPPWWWWWWK',
  'KWWWPGPGPGPGPGWWWK',
  'KWWGPGPGPGPGPGPWWK',
  'KWWWWWWWWWWWWWWWWK',
  'KWWWWWWWWWWWWWWWWK',
  'KWWWWWWWWWWWWWPWWK',
  'KWWWWWWWWWWWWWWWWK',
  'KKKKKKKKKKKKKKKKKK',
]

/** Dorso de la carta: rombos morados y verdes */
export const JOKER_BACK: PixelMap = [
  'KKKKKKKKKKKKKKKKKK',
  'KPPPPPPPPPPPPPPPPK',
  'KPGPPPGPPPGPPPGPPK',
  'KGGGPGGGPGGGPGGGPK',
  'KPGPPPGPPPGPPPGPPK',
  'KPPPPPPPPPPPPPPPPK',
  'KPPPGPPPGPPPGPPPGK',
  'KPPGGGPGGGPGGGPGGK',
  'KPPPGPPPGPPPGPPPGK',
  'KPPPPPPPPPPPPPPPPK',
  'KPGPPPGPPPGPPPGPPK',
  'KGGGPGGGPGGGPGGGPK',
  'KPGPPPGPPNNPPPGPPK',
  'KPPPPPPPNNNNPPPPPK',
  'KPPPGPPPPNNPPPPPGK',
  'KPPGGGPGGGPGGGPGGK',
  'KPPPGPPPGPPPGPPPGK',
  'KPPPPPPPPPPPPPPPPK',
  'KPGPPPGPPPGPPPGPPK',
  'KGGGPGGGPGGGPGGGPK',
  'KPGPPPGPPPGPPPGPPK',
  'KPPPPPPPPPPPPPPPPK',
  'KPPPGPPPGPPPGPPPGK',
  'KPPGGGPGGGPGGGPGGK',
  'KPPPGPPPGPPPGPPPGK',
  'KKKKKKKKKKKKKKKKKK',
]

/** Pico de minero */
export const PICKAXE: PixelMap = [
  '..NNNNNN..',
  '.NN....NN.',
  'N...pp...N',
  '....pp....',
  '....pp....',
  '....pp....',
  '....pp....',
  '....pp....',
]

/** Sombrero de paja */
export const STRAW_HAT: PixelMap = [
  '....YYYY....',
  '...YYYYYY...',
  '...RRRRRR...',
  'YYYYYYYYYYYY',
  '.YYYYYYYYYY.',
]

/** Rayo eléctrico */
export const BOLT: PixelMap = [
  '....YYY.',
  '...YYY..',
  '..YYY...',
  '.YYYYYY.',
  '....YYY.',
  '...YYY..',
  '..YY....',
  '.Y......',
]
