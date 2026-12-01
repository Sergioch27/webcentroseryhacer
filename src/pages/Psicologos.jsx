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

function normalize(text = ''){
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export default function Psicologos(){
  const [params, setParams] = useSearchParams()
  const [searchText, setSearchText] = useState('')
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params])
  const { data = [], isLoading, error, refetch } = usePsychologists(filters)

  const update = (k, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v); else next.delete(k)
    setParams(next, { replace: true })
  }

  const clearAll = () => {
    setSearchText('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const filteredData = useMemo(() => {
    const q = normalize(searchText.trim())
    if (!q) return data
    return data.filter(p => {
      const haystack = normalize([
        p.nombre,
        p.bio,
        p.comuna,
        ...(p.especialidades || []),
        ...(p.enfoques || []),
      ].join(' '))
      return haystack.includes(q)
    })
  }, [data, searchText])

  const activeFilters = [
    filters.especialidad && { key: 'especialidad', label: `Especialidad: ${filters.especialidad}` },
    filters.modalidad && { key: 'modalidad', label: `Modalidad: ${filters.modalidad}` },
    filters.comuna && { key: 'comuna', label: `Comuna: ${filters.comuna}` },
  ].filter(Boolean)

  return (
    <div className="container py-8 sm:py-10">
      {/* Encabezado */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0E8C94]">Directorio clínico</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg mt-1">Psicólogos de Centro Ser y Hacer</h1>
          <p className="text-sm text-surface-muted mt-1">
            Filtra por especialidad, modalidad o comuna y revisa horarios en tiempo real.
          </p>
        </div>
        {!isLoading && !error && (
          <div className="text-sm font-medium text-surface-muted bg-white px-3.5 py-2 rounded-xl border border-surface-border self-start md:self-auto">
            <strong className="text-surface-fg">{filteredData.length}</strong>{' '}
            {filteredData.length === 1 ? 'profesional disponible' : 'profesionales disponibles'}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Panel de filtros */}
        <aside className="card p-5 lg:sticky lg:top-24 space-y-4" aria-label="Filtros de búsqueda">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-surface-fg flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-brand" aria-hidden="true" />
              Filtrar profesionales
            </h2>
            {(activeFilters.length > 0 || searchText) && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-[#0E8C94] hover:underline">
                Limpiar
              </button>
            )}
          </div>

          <div>
            <label htmlFor="f-search" className="label">Buscar por nombre o tema</label>
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="f-search"
                type="search"
                className="input pl-10"
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                placeholder="Ej. ansiedad, EMDR, nombre..."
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
                Mejor evaluados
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

        {/* Resultados */}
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
            <div className="grid md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="card p-5 space-y-4 animate-pulse" aria-hidden="true">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-2xl bg-slate-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                  <div className="h-12 bg-slate-100 rounded-xl" />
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
              <p className="text-base font-semibold text-surface-fg">No encontramos profesionales con esos criterios</p>
              <p className="text-sm text-surface-muted">Prueba quitando algún filtro para ver todos los horarios disponibles.</p>
              <button type="button" onClick={clearAll} className="btn btn-outline">Ver todos los psicólogos</button>
            </div>
          )}

          {!isLoading && !error && filteredData.length > 0 && (
            <div className="grid md:grid-cols-2 gap-5">
              {filteredData.map(p => <PsychCard key={p.id} p={p} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
