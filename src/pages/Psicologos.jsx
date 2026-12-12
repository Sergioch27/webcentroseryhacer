import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  LayoutList,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { usePsychologists } from '../hooks/usePsychologists'
import PsychCard from '../components/PsychCard'
import TimezoneBanner from '../components/TimezoneBanner'
import SeoHead, { buildAbsoluteUrl } from '../components/SeoHead'
import Breadcrumbs, { buildBreadcrumbJsonLd } from '../components/Breadcrumbs'
import { getPsychologistPath } from '../lib/slugs'

const ESPECIALIDADES = ['Ansiedad','Estrés','Depresión','Pareja','Familia','Duelo','Autoestima','Trauma']
const MODALIDADES = [
  { value: 'online', label: 'Online' },
  { value: 'presencial', label: 'Presencial' },
]
const COMUNAS = ['Providencia','Ñuñoa','Santiago Centro']
const PRECIOS_MAX = [
  { value: '35000', label: 'Hasta $35.000' },
  { value: '45000', label: 'Hasta $45.000' },
  { value: '60000', label: 'Hasta $60.000' },
]
const PAGE_SIZES = [6, 12, 24]

function normalize(text = ''){
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function getPageNumbers(current, total){
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = [1]
  if (current > 3) pages.push('…')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) pages.push(p)
  if (current < total - 2) pages.push('…')
  pages.push(total)
  return pages
}

export default function Psicologos(){
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params])

  const viewMode = filters.vista === 'tarjetas' ? 'tarjetas' : 'lista'
  const pageSize = PAGE_SIZES.includes(Number(filters.porPagina)) ? Number(filters.porPagina) : 6
  const requestedPage = Math.max(1, Number.parseInt(filters.page || '1', 10) || 1)

  const apiFilters = useMemo(() => {
    const out = {}
    if (filters.especialidad) out.especialidad = filters.especialidad
    if (filters.modalidad) out.modalidad = filters.modalidad
    if (filters.comuna) out.comuna = filters.comuna
    if (filters.orden === 'rating' || filters.orden === 'precio') out.orden = filters.orden
    return out
  }, [filters])

  const { data = [], isLoading, error, refetch } = usePsychologists(apiFilters)

  const update = (k, v, { resetPage = true } = {}) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, String(v)); else next.delete(k)
    if (resetPage && k !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const goToPage = (pageNum) => {
    const next = new URLSearchParams(params)
    if (pageNum <= 1) next.delete('page')
    else next.set('page', String(pageNum))
    setParams(next, { replace: false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearAll = () => {
    const next = new URLSearchParams()
    if (filters.vista) next.set('vista', filters.vista)
    if (filters.porPagina) next.set('porPagina', filters.porPagina)
    setParams(next, { replace: true })
  }

  const availableEnfoques = useMemo(() => {
    const set = new Set()
    for (const p of data){
      for (const e of p.enfoques || []){
        if (String(e || '').trim()) set.add(String(e).trim())
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [data])

  const filteredData = useMemo(() => {
    let list = data.slice()
    const q = normalize((filters.q || '').trim())
    const enfoque = normalize(filters.enfoque || '')
    const precioMax = Number(filters.precioMax || 0)

    if (q) {
      list = list.filter(p => {
        const haystack = normalize([
          p.nombre,
          p.titulo,
          p.formacion,
          p.bio,
          p.comuna,
          ...(p.especialidades || []),
          ...(p.enfoques || []),
        ].join(' '))
        return haystack.includes(q)
      })
    }
    if (enfoque) {
      list = list.filter(p => (p.enfoques || []).some(e => normalize(e) === enfoque))
    }
    if (precioMax > 0) {
      list = list.filter(p => {
        const minP = Math.min(
          ...(p.duraciones || []).map(d => Number(d.precio ?? p.precio_base ?? 0)).filter(n => n > 0),
          Number(p.precio_base || Infinity)
        )
        return Number.isFinite(minP) && minP <= precioMax
      })
    }
    return list
  }, [data, filters.q, filters.enfoque, filters.precioMax])

  const totalItems = filteredData.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(requestedPage, totalPages)

  useEffect(() => {
    if (!isLoading && requestedPage > totalPages) {
      const next = new URLSearchParams(params)
      if (totalPages <= 1) next.delete('page')
      else next.set('page', String(totalPages))
      setParams(next, { replace: true })
    }
  }, [isLoading, requestedPage, totalPages, params, setParams])

  const startIndex = (currentPage - 1) * pageSize
  const paginatedData = filteredData.slice(startIndex, startIndex + pageSize)
  const showingFrom = totalItems === 0 ? 0 : startIndex + 1
  const showingTo = Math.min(startIndex + pageSize, totalItems)
  const pageNumbers = useMemo(() => getPageNumbers(currentPage, totalPages), [currentPage, totalPages])

  const activeFilters = [
    filters.q && { key: 'q', label: `Búsqueda: "${filters.q}"` },
    filters.especialidad && { key: 'especialidad', label: `Especialidad: ${filters.especialidad}` },
    filters.enfoque && { key: 'enfoque', label: `Enfoque: ${filters.enfoque}` },
    filters.modalidad && { key: 'modalidad', label: `Modalidad: ${filters.modalidad}` },
    filters.comuna && { key: 'comuna', label: `Comuna: ${filters.comuna}` },
    filters.precioMax && { key: 'precioMax', label: `Hasta $${Number(filters.precioMax).toLocaleString('es-CL')}` },
  ].filter(Boolean)

  const hasDynamicFilters = Boolean(
    filters.q || filters.especialidad || filters.modalidad || filters.comuna || filters.enfoque || filters.precioMax || filters.page > 1
  )
  const dirBreadcrumbs = [
    { label: 'Inicio', to: '/' },
    { label: 'Psicólogos' },
  ]
  const directoryJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Directorio de Psicólogos en Providencia y Online – Centro Ser y Hacer',
      url: buildAbsoluteUrl('/psicologos'),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: filteredData.length,
        itemListElement: filteredData.slice(0, 20).map((prof, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: prof.nombre,
          url: buildAbsoluteUrl(getPsychologistPath(prof)),
        })),
      },
    },
    buildBreadcrumbJsonLd(dirBreadcrumbs),
  ]

  return (
    <div className="container py-8 sm:py-10">
      <SeoHead
        title="Psicólogos en Providencia y Online | Directorio Clínico – Centro Ser y Hacer"
        description="Explora y compara psicólogos clínicos en Providencia, Santiago y atención online en todo Chile. Filtra por especialidad, enfoque, modalidad presencial u online y FONASA o Isapre."
        keywords={[
          'directorio de psicólogos Chile',
          'psicólogos en Providencia',
          'psicólogo online Chile',
          'agendar hora psicólogo',
          'psicólogo clínico Santiago',
          'psicólogo FONASA',
          'psicólogo reembolso Isapre',
          ...Array.from(new Set(filteredData.flatMap((prof) => prof.especialidades || []))).slice(0, 8),
        ]}
        canonicalPath="/psicologos"
        noIndex={hasDynamicFilters}
        jsonLd={directoryJsonLd}
      />
      <Breadcrumbs items={dirBreadcrumbs} />
      {/* Encabezado y barra de vista / conteo */}
      <div className="mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0B7C84]">Directorio clínico</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-surface-fg mt-1">Encuentra a tu psicólogo</h1>
          <p className="text-sm text-surface-muted mt-1">
            Compara perfiles, cambia entre vista de lista con agenda o tarjetas y reserva en un clic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isLoading && !error && (
            <div className="text-xs sm:text-sm font-semibold text-surface-muted bg-white px-3.5 py-2.5 rounded-xl border border-slate-300 shadow-sm">
              {totalItems > 0 ? (
                <>
                  Mostrando <strong className="text-surface-fg">{showingFrom}–{showingTo}</strong> de{' '}
                  <strong className="text-surface-fg">{totalItems}</strong>{' '}
                  {totalItems === 1 ? 'profesional' : 'profesionales'}
                </>
              ) : (
                '0 profesionales'
              )}
            </div>
          )}

          {/* Selector de vista Lista / Tarjetas */}
          <div
            className="inline-flex items-center rounded-xl bg-white p-1 border border-slate-300 shadow-sm"
            role="group"
            aria-label="Cambiar modo de visualización"
          >
            <button
              type="button"
              onClick={() => update('vista', 'lista', { resetPage: false })}
              aria-pressed={viewMode === 'lista'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] ${
                viewMode === 'lista'
                  ? 'bg-[#0D8E96] text-white shadow-sm'
                  : 'text-surface-muted hover:text-surface-fg hover:bg-slate-100'
              }`}
            >
              <LayoutList size={16} aria-hidden="true" />
              <span>Lista</span>
            </button>
            <button
              type="button"
              onClick={() => update('vista', 'tarjetas', { resetPage: false })}
              aria-pressed={viewMode === 'tarjetas'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] ${
                viewMode === 'tarjetas'
                  ? 'bg-[#0D8E96] text-white shadow-sm'
                  : 'text-surface-muted hover:text-surface-fg hover:bg-slate-100'
              }`}
            >
              <LayoutGrid size={16} aria-hidden="true" />
              <span>Tarjetas</span>
            </button>
          </div>
        </div>
      </div>

      <TimezoneBanner />

      <div className="grid xl:grid-cols-[270px_1fr] gap-6 items-start">
        {/* Panel lateral de filtros */}
        <aside className="card p-5 xl:sticky xl:top-24 space-y-4" aria-label="Filtros de búsqueda">
          <div className="flex items-center justify-between">
            <h2 className="font-sans font-bold text-sm text-surface-fg flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-[#0D8E96]" aria-hidden="true" />
              Filtrar profesionales
            </h2>
            {activeFilters.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs font-bold text-[#0B7C84] hover:underline">
                Limpiar
              </button>
            )}
          </div>

          <div>
            <label htmlFor="f-search" className="label">Nombre, especialidad o motivo</label>
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="f-search"
                type="search"
                className="input pl-10"
                value={filters.q || ''}
                onChange={e => update('q', e.target.value)}
                placeholder="Ej. ansiedad, EMDR, trauma..."
              />
            </div>
          </div>

          <div>
            <label htmlFor="f-esp" className="label">Especialidad</label>
            <select id="f-esp" className="input" value={filters.especialidad || ''} onChange={e => update('especialidad', e.target.value)}>
              <option value="">Todas</option>
              {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>

          {availableEnfoques.length > 0 && (
            <div>
              <label htmlFor="f-enfoque" className="label">Enfoque terapéutico</label>
              <select id="f-enfoque" className="input" value={filters.enfoque || ''} onChange={e => update('enfoque', e.target.value)}>
                <option value="">Todos los enfoques</option>
                {availableEnfoques.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="f-mod" className="label">Modalidad</label>
            <select id="f-mod" className="input" value={filters.modalidad || ''} onChange={e => update('modalidad', e.target.value)}>
              <option value="">Online y presencial</option>
              {MODALIDADES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="f-com" className="label">Comuna</label>
            <select id="f-com" className="input" value={filters.comuna || ''} onChange={e => update('comuna', e.target.value)}>
              <option value="">Todas</option>
              {COMUNAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="f-precio" className="label">Rango de valor</label>
            <select id="f-precio" className="input" value={filters.precioMax || ''} onChange={e => update('precioMax', e.target.value)}>
              <option value="">Cualquier valor</option>
              {PRECIOS_MAX.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="f-perpage" className="label">Resultados por página</label>
            <select
              id="f-perpage"
              className="input"
              value={String(pageSize)}
              onChange={e => update('porPagina', e.target.value)}
            >
              {PAGE_SIZES.map(n => (
                <option key={n} value={String(n)}>{n} por página</option>
              ))}
            </select>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <div className="label flex items-center gap-1.5">
              <ArrowUpDown size={14} className="text-surface-muted" aria-hidden="true" />
              Ordenar por
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => update('orden', 'rating')}
                aria-pressed={filters.orden === 'rating'}
                className={`btn text-xs py-2 ${filters.orden === 'rating' ? 'btn-brand' : 'btn-outline'}`}
              >
                Relevancia
              </button>
              <button
                type="button"
                onClick={() => update('orden', 'precio')}
                aria-pressed={filters.orden === 'precio'}
                className={`btn text-xs py-2 ${filters.orden === 'precio' ? 'btn-brand' : 'btn-outline'}`}
              >
                Menor valor
              </button>
            </div>
          </div>
        </aside>

        {/* Resultados + Paginación */}
        <section className="space-y-5">
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => update(f.key, '')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#DFF5F6] text-[#07595F] border border-[#13B0B9]/40 px-3 py-1 text-xs font-bold hover:bg-[#CBECEF] transition"
                >
                  <span>{f.label}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {isLoading && (
            <div className={viewMode === 'tarjetas' ? 'grid md:grid-cols-2 2xl:grid-cols-3 gap-5' : 'space-y-4'}>
              {[1, 2, 3].map(i => (
                <div key={i} className="card p-6 space-y-4 animate-pulse" aria-hidden="true">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-2xl bg-slate-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-slate-200 rounded w-2/3" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                  <div className="h-24 bg-slate-100 rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {error && !isLoading && (
            <div role="alert" className="card p-5 border-red-200 bg-red-50 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>No se pudo cargar el listado de psicólogos: {error.message || 'Error de conexión'}</div>
              <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
            </div>
          )}

          {!isLoading && !error && filteredData.length === 0 && (
            <div className="card p-8 text-center space-y-3">
              <p className="text-base font-bold text-surface-fg">No encontramos profesionales con esos criterios</p>
              <p className="text-sm text-surface-muted">Prueba ajustando los filtros para explorar toda nuestra agenda disponible.</p>
              <button type="button" onClick={clearAll} className="btn btn-outline">Ver todos los psicólogos</button>
            </div>
          )}

          {!isLoading && !error && paginatedData.length > 0 && (
            <>
              {viewMode === 'tarjetas' ? (
                <div className="grid md:grid-cols-2 2xl:grid-cols-3 gap-5">
                  {paginatedData.map(p => (
                    <PsychCard key={p.id} p={p} variant="vertical" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {paginatedData.map(p => (
                    <PsychCard key={p.id} p={p} variant="horizontal" />
                  ))}
                </div>
              )}

              {/* Controles de paginación accesibles */}
              {totalPages > 1 && (
                <nav
                  aria-label="Paginación de psicólogos"
                  className="card p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                  <div className="text-xs sm:text-sm font-semibold text-surface-muted">
                    Página <strong className="text-surface-fg">{currentPage}</strong> de{' '}
                    <strong className="text-surface-fg">{totalPages}</strong>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => goToPage(currentPage - 1)}
                      className="btn btn-outline px-3 py-2 text-xs sm:text-sm min-h-[40px]"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                      <span>Anterior</span>
                    </button>

                    {pageNumbers.map((item, idx) =>
                      item === '…' ? (
                        <span key={`sep-${idx}`} className="px-2 text-surface-muted font-bold select-none" aria-hidden="true">
                          …
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => goToPage(item)}
                          aria-current={item === currentPage ? 'page' : undefined}
                          className={`min-w-[40px] min-h-[40px] px-3 rounded-xl text-sm font-bold border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] ${
                            item === currentPage
                              ? 'bg-[#0D8E96] text-white border-[#0D8E96] shadow-sm'
                              : 'bg-white text-surface-fg border-slate-300 hover:border-[#0D8E96] hover:text-[#07595F]'
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => goToPage(currentPage + 1)}
                      className="btn btn-outline px-3 py-2 text-xs sm:text-sm min-h-[40px]"
                    >
                      <span>Siguiente</span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
