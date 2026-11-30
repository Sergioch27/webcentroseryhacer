import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePsychologists } from '../hooks/usePsychologists'
import PsychCard from '../components/PsychCard'

const ESPECIALIDADES = ['Ansiedad','Estrés','Depresión','Pareja','Familia','Duelo','Autoestima']
const MODALIDADES = ['online','presencial']
const COMUNAS = ['Providencia','Ñuñoa','Santiago Centro']

export default function Psicologos(){
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params])
  const { data = [], isLoading, error, refetch } = usePsychologists(filters)

  const update = (k,v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k,v); else next.delete(k)
    setParams(next, { replace: true })
  }

  return (
    <div className="container py-10">
      <h1 className="text-2xl font-semibold mb-4">Directorio de psicólogos</h1>
      <div className="grid md:grid-cols-[260px_1fr] gap-6">
        <aside className="card p-4 h-max sticky top-20">
          <div className="mb-3">
            <div className="label">Especialidad</div>
            <select className="input" value={filters.especialidad||''} onChange={e=>update('especialidad', e.target.value)}>
              <option value="">Todas</option>
              {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div className="mb-3">
            <div className="label">Modalidad</div>
            <select className="input" value={filters.modalidad||''} onChange={e=>update('modalidad', e.target.value)}>
              <option value="">Todas</option>
              {MODALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div className="mb-3">
            <div className="label">Comuna</div>
            <select className="input" value={filters.comuna||''} onChange={e=>update('comuna', e.target.value)}>
              <option value="">Todas</option>
              {COMUNAS.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div className="mb-1 label">Ordenar por</div>
          <div className="flex gap-2">
            <button onClick={()=>update('orden','rating')} className={`btn ${filters.orden==='rating'?'btn-brand':'btn-outline'}`}>Rating</button>
            <button onClick={()=>update('orden','precio')} className={`btn ${filters.orden==='precio'?'btn-brand':'btn-outline'}`}>Precio</button>
          </div>
        </aside>
        <section>
          {isLoading && <div className="text-sm text-surface-muted">Cargando…</div>}
          {error && !isLoading && (
            <div role="alert" className="card p-4 border border-red-200 bg-red-50 text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>No se pudo cargar el listado de psicólogos: {error.message || 'Error de conexión'}</div>
              <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
            </div>
          )}
          {!isLoading && !error && data.length === 0 && (
            <div className="text-sm text-surface-muted">No se encontraron profesionales con los filtros seleccionados.</div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            {data.map(p => <PsychCard key={p.id} p={p} />)}
          </div>
        </section>
      </div>
    </div>
  )
}
