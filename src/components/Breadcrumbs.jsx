import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { buildAbsoluteUrl } from './SeoHead'

export function buildBreadcrumbJsonLd(items = []){
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.to ? { item: buildAbsoluteUrl(item.to) } : {}),
    })),
  }
}

export default function Breadcrumbs({ items = [] }){
  if (!items.length) return null
  return (
    <nav aria-label="Ruta de navegación" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-surface-muted">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && <ChevronRight size={14} className="text-slate-400 shrink-0" aria-hidden="true" />}
              {isLast || !item.to ? (
                <span className="font-semibold text-surface-fg truncate" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <Link to={item.to} className="hover:text-[#0E8C94] transition-colors truncate">
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
