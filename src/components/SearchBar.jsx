import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, MapPin, Stethoscope, Video } from 'lucide-react'

const ESPECIALIDADES = ['Ansiedad','Estrés','Depresión','Pareja','Familia','Duelo','Autoestima','Trauma']
const MODALIDADES = [
  { value: 'online', label: 'Online (videollamada)' },
  { value: 'presencial', label: 'Presencial en box' },
]
const COMUNAS = ['Providencia','Ñuñoa','Santiago Centro']

export default function SearchBar(){
  const [params] = useSearchParams()
  const navigate = useNavigate()

  const onSubmit = (e) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const q = new URLSearchParams()
    ;['especialidad','modalidad','comuna'].forEach(k => {
      const v = fd.get(k)
      if (v) q.set(k, v)
    })
    navigate(`/psicologos${q.toString() ? `?${q.toString()}` : ''}`)
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end" aria-label="Buscar psicólogo">
      <div>
        <label htmlFor="sb-esp" className="flex items-center gap-1.5 text-xs font-semibold text-surface-muted mb-1">
          <Stethoscope size={13} className="text-brand" aria-hidden="true" />
          Especialidad
        </label>
        <select id="sb-esp" name="especialidad" defaultValue={params.get('especialidad')||''} className="input">
          <option value="">Todas las especialidades</option>
          {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="sb-mod" className="flex items-center gap-1.5 text-xs font-semibold text-surface-muted mb-1">
          <Video size={13} className="text-secondary" aria-hidden="true" />
          Modalidad
        </label>
        <select id="sb-mod" name="modalidad" defaultValue={params.get('modalidad')||''} className="input">
          <option value="">Online o presencial</option>
          {MODALIDADES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="sb-com" className="flex items-center gap-1.5 text-xs font-semibold text-surface-muted mb-1">
          <MapPin size={13} className="text-accent" aria-hidden="true" />
          Comuna
        </label>
        <select id="sb-com" name="comuna" defaultValue={params.get('comuna')||''} className="input">
          <option value="">Todas las comunas</option>
          {COMUNAS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <button type="submit" className="btn btn-brand w-full lg:w-auto px-6 h-[44px]">
        <Search size={16} aria-hidden="true" />
        <span>Buscar</span>
      </button>
    </form>
  )
}
