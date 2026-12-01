import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X, ArrowUpDown } from 'lucide-react'
import { usePsychologists } from '../hooks/usePsychologists'
import PsychCard from '../components/PsychCard'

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
const PAGE_SIZE = 10

function normalize(text = ''){
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export default function Psicologos(){
  const [params, setParams] = useSearchParams()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params])

  const apiFilters = useMemo(() => {
    const out = {}
    if (filters.especialidad) out.especialidad = filters.especialidad
    if (filters.modalidad) out.modalidad = filters.modalidad
    if (filters.comuna) out.comuna = filters.comuna
    if (filters.orden === 'rating' || filters.orden === 'precio') out.orden = filters.orden
    return out
  }, [filters])

  const { data = [], isLoading, error, refetch } = usePsychologists(apiFilters)

  const update = (k, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v); else next.delete(k)
    setParams(next, { replace: true })
    setVisibleCount(PAGE_SIZE)
  }

  const clearAll = () => {
    setParams(new URLSearchParams(), { replace: true })
    setVisibleCount(PAGE_SIZE)
  }

  // Enfoques disponibles dinámicamente desde los perfiles reales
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

  const paginatedData = filteredData.slice(0, visibleCount)

  const activeFilters = [
    filters.q && { key: 'q', label: `Búsqueda: "${filters.q}"` },
    filters.especialidad && { key: 'especialidad', label: `Especialidad: ${filters.especialidad}` },
    filters.enfoque && { key: 'enfoque', label: `Enfoque: ${filters.enfoque}` },
    filters.modalidad && { key: 'modalidad', label: `Modalidad: ${filters.modalidad}` },
    filters.comuna && { key: 'comuna', label: `Comuna: ${filters.comuna}` },
    filters.precioMax && { key: 'precioMax', label: `Hasta $${Number(filters.precioMax).toLocaleString('es-CL')}` },
  ].filter(Boolean)

  return (
    <div className="container py-8 sm:py-10">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0E8C94]">Directorio clínico</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-surface-fg mt-1">Encuentra a tu psicólogo</h1>
          <p className="text-sm text-surface-muted mt-1">
            Compara perfiles, consulta los horarios libres de los próximos días y reserva en un clic.
          </p>
        </div>
        {!isLoading && !error && (
          <div className="text-sm font-medium text-surface-muted bg-white px-3.5 py-2 rounded-xl border border-surface-border self-start md:self-auto">
            <strong className="text-surface-fg">{filteredData.length}</strong>{' '}
            {filteredData.length === 1 ? 'profesional disponible' : 'profesionales disponibles'}
          </div>
        )}
      </div>

      <div className="grid xl:grid-cols-[270px_1fr] gap-6 items-start">
        {/* Panel lateral de filtros persistidos en URL */}
        <aside className="card p-5 xl:sticky xl:top-24 space-y-4" aria-label="Filtros de búsqueda">
          <div className="flex items-center justify-between">
            <h2 className="font-sans font-bold text-sm text-surface-fg flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-brand" aria-hidden="true" />
              Filtrar profesionales
            </h2>
            {activeFilters.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-[#0E8C94] hover:underline">
                Limpiar
              </button>
            )}
          </div>

          <div>
            <label htmlFor="f-search" className="label">Nombre, especialidad o motivo</label>
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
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

          <div className="pt-2 border-t border-surface-border">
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

        {/* Listado horizontal con calendario compacto de 3 días */}
        <section className="space-y-4">
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => update(f.key, '')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 text-[#0B7A81] border border-brand/20 px-3 py-1 text-xs font-semibold hover:bg-brand/20 transition"
                >
                  <span>{f.label}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {isLoading && (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="card p-6 grid lg:grid-cols-[1.15fr_0.85fr] gap-6 animate-pulse" aria-hidden="true">
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-2xl bg-slate-200" />
                      <div className="flex-1 space-y-2">
                        <div className="h-5 bg-slate-200 rounded w-2/3" />
                        <div className="h-3 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="h-12 bg-slate-100 rounded-xl" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-36 bg-slate-100 rounded-xl" />
                    <div className="h-36 bg-slate-100 rounded-xl" />
                    <div className="h-36 bg-slate-100 rounded-xl" />
                  </div>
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
            <div className="space-y-4">
              {paginatedData.map(p => (
                <PsychCard key={p.id} p={p} variant="horizontal" />
              ))}
              {visibleCount < filteredData.length && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                    className="btn btn-outline px-6"
                  >
                    Cargar más profesionales ({filteredData.length - visibleCount} restantes)
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
