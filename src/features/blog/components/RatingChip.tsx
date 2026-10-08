/** La nota de una ficha como una ficha de póker */
export function RatingChip({ rating, large = false }: { rating: number; large?: boolean }) {
  return (
    <span
      className={`rating-chip${large ? ' rating-chip--large' : ''}`}
      data-tier={rating >= 9 ? 'top' : rating >= 6 ? 'mid' : 'low'}
      role="img"
      aria-label={`Nota: ${String(rating)} de 10`}
    >
      {rating}
    </span>
  )
}
