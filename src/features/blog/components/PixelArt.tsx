import { toRuns, type PixelMap } from './pixelMaps'

interface PixelArtProps {
  map: PixelMap
  className?: string
}

/** Siempre decorativo: oculto a lectores de pantalla */
export function PixelArt({ map, className }: PixelArtProps) {
  const width = Math.max(...map.map((r) => r.length))
  return (
    <svg
      className={['pixel-art', className].filter(Boolean).join(' ')}
      viewBox={`0 0 ${String(width)} ${String(map.length)}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {toRuns(map).map((r) => (
        <rect
          key={`${String(r.x)}-${String(r.y)}`}
          className={`pixel--${r.key}`}
          x={r.x}
          y={r.y}
          width={r.w}
          height={1}
        />
      ))}
    </svg>
  )
}
