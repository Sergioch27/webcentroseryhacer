import { Star } from 'lucide-react'

export default function ReviewStars({ value = 0, count = 0 }){
  const full = Math.round(value)
  return (
    <div className="flex items-center gap-1 text-amber-500">
      {Array.from({ length: 5 }).map((_,i) => (
        <Star key={i} size={16} fill={i < full ? 'currentColor' : 'transparent'} strokeWidth={1.5} />
      ))}
      <span className="ml-1 text-xs text-surface-muted">{value.toFixed(1)} ({count})</span>
    </div>
  )
}

