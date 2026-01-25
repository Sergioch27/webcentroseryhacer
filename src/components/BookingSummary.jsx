import { formatDate, formatTime, toPeso, addMinutes } from '../lib/dates'

export default function BookingSummary({ psicologo, servicio, fechaHoraIso }){
  if (!psicologo || !servicio || !fechaHoraIso) return null
  const fin = addMinutes(fechaHoraIso, servicio.duracionMin)
  return (
    <div className="card p-4">
      <h4 className="font-semibold mb-3">Resumen</h4>
      <div className="text-sm flex flex-col gap-1">
        <div><span className="text-surface-muted">Profesional:</span> {psicologo.nombre}</div>
        <div><span className="text-surface-muted">Servicio:</span> {servicio.modalidad} • {servicio.duracionMin} min</div>
        <div><span className="text-surface-muted">Fecha:</span> {formatDate(fechaHoraIso)} {formatTime(fechaHoraIso)}–{formatTime(fin)}</div>
        <div><span className="text-surface-muted">Precio:</span> {toPeso(servicio.precio)}</div>
      </div>
    </div>
  )
}

