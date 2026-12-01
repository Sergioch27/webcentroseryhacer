import { Star } from 'lucide-react'

const SIZES = {
  sm: 14,
  md: 16,
  lg: 20,
}

export default function ReviewStars({ value = 0, count = 0, size = 'md', showCount = true, showEmpty = false }){
  const numeric = Number(value) || 0
  const total = Number(count) || 0
  const iconSize = SIZES[size] || SIZES.md

  if (total === 0 && !showEmpty) return null

  const label = total > 0
    ? `Valoración ${numeric.toFixed(1)} de 5 estrellas basada en ${total} ${total === 1 ? 'opinión' : 'opiniones'}`
    : 'Sin valoraciones aún'

  return (
    <div className="inline-flex items-center gap-1.5" role="img" aria-label={label}>
      <div className="inline-flex items-center gap-0.5 text-amber-500">
        {Array.from({ length: 5 }).map((_, i) => {
          const fillRatio = Math.max(0, Math.min(1, numeric - i))
          return (
            <span key={i} className="relative inline-block" style={{ width: iconSize, height: iconSize }}>
              <Star size={iconSize} className="text-slate-200" fill="currentColor" strokeWidth={1.5} />
              {fillRatio > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${Math.round(fillRatio * 100)}%` }}
                >
                  <Star size={iconSize} className="text-amber-400" fill="currentColor" strokeWidth={1.5} />
                </span>
              )}
            </span>
          )
        })}
      </div>
      {showCount && (
        <span className="text-xs font-semibold text-surface-fg">
          {total > 0 ? (
            <>
              {numeric.toFixed(1)}{' '}
              <span className="font-normal text-surface-muted">
                ({total} {total === 1 ? 'opinión' : 'opiniones'})
              </span>
            </>
          ) : (
            <span className="font-normal text-surface-muted">Sin opiniones aún</span>
          )}
        </span>
      )}
    </div>
  )
}
