import { useNavigate, useSearchParams } from 'react-router-dom'

const ESPECIALIDADES = ['Ansiedad','Estrés','Depresión','Pareja','Familia','Duelo','Autoestima']
const MODALIDADES = ['online','presencial']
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
    navigate(`/psicologos?${q.toString()}`)
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <select name="especialidad" defaultValue={params.get('especialidad')||''} className="input">
        <option value="">Especialidad</option>
        {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
      </select>
      <select name="modalidad" defaultValue={params.get('modalidad')||''} className="input">
        <option value="">Modalidad</option>
        {MODALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
      </select>
      <select name="comuna" defaultValue={params.get('comuna')||''} className="input">
        <option value="">Comuna</option>
        {COMUNAS.map(e => <option key={e} value={e}>{e}</option>)}
      </select>
      <button type="submit" className="btn btn-brand w-full">Buscar</button>
    </form>
  )
}

