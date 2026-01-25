import { Link } from 'react-router-dom'
import ReviewStars from './ReviewStars'
import { toPeso } from '../lib/dates'

export default function PsychCard({ p }){
  return (
    <div className="card p-4 flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <img src={p.fotoUrl} alt={p.nombre} className="h-16 w-16 rounded-full object-cover" />
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-surface">{p.nombre}</h3>
          <div className="text-sm text-surface-muted truncate">{p.enfoques?.join(', ')}</div>
          <ReviewStars value={p.ratingAvg||0} count={p.ratingCount||0} />
        </div>
        <div className="text-right">
          <div className="text-sm text-surface-muted">desde</div>
          <div className="text-lg font-semibold">{toPeso(p.precio_base)}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {p.modalidades?.map(m => <span key={m} className="badge">{m}</span>)}
        {p.especialidades?.slice(0,3).map(s => <span key={s} className="badge">{s}</span>)}
        <span className="badge">{p.comuna}</span>
      </div>
      <div className="flex items-center justify-end gap-3">
        <Link to={`/psicologos/${p.id}`} className="btn btn-outline">Ver perfil</Link>
        <Link to={`/reservar/${p.id}`} className="btn btn-brand">Reservar</Link>
      </div>
    </div>
  )
}

