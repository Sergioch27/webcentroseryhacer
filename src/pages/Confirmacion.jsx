import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Api } from '../lib/api'
import { icsFromBooking, formatDate, formatTime } from '../lib/dates'

export default function Confirmacion(){
  const { reservaId } = useParams()
  const [reserva, setReserva] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    Api.getBooking(reservaId).then(setReserva).catch(e => setError(e.message||'Error'))
  }, [reservaId])

  if (error) return <div className="container py-10">{error}</div>
  if (!reserva) return <div className="container py-10 text-sm text-surface-muted">Cargando…</div>

  if (reserva.status !== 'confirmed') return <div className="container py-10">La reserva aún no está confirmada. Estado: {reserva.status}</div>

  const desc = `Reserva con ${reserva.psicologoNombre || ''}` + (reserva.meetingUrl ? `\nEnlace Zoom: ${reserva.meetingUrl}` : '')
  const loc = reserva.servicio?.modalidad === 'presencial' ? 'Consulta' : (reserva.meetingUrl ? 'Zoom' : 'Online')
  const ics = icsFromBooking({ title: 'Consulta psicológica', description: desc, location: loc, inicioIso: reserva.inicioIso, finIso: reserva.finIso })

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const icsUrl = URL.createObjectURL(blob)

  return (
    <div className="container py-10">
      <div className="card p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold mb-2">¡Reserva confirmada!</h1>
        <p className="text-surface-muted mb-6">Guarda el siguiente resumen de tu reserva.</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="text-surface-muted">Reserva</div><div className="font-mono">{reserva.id || reservaId}</div>
          <div className="text-surface-muted">Fecha</div><div>{formatDate(reserva.inicioIso)} {formatTime(reserva.inicioIso)}</div>
          <div className="text-surface-muted">Duración</div><div>{reserva.servicio?.duracionMin} min</div>
          <div className="text-surface-muted">Modalidad</div><div>{reserva.servicio?.modalidad}</div>
          {reserva.meetingUrl && (<><div className="text-surface-muted">Enlace</div><div><a className="text-brand hover:underline" href={reserva.meetingUrl} target="_blank" rel="noreferrer">Abrir Zoom</a></div></>)}
        </div>
        <div className="mt-6 flex gap-3">
          <a href={icsUrl} download={`reserva-${reservaId}.ics`} className="btn btn-outline">Agregar a calendario (.ics)</a>
          <Link to="/psicologos" className="btn btn-brand">Volver al directorio</Link>
        </div>
        <div className="mt-4 text-sm text-surface-muted">
          ¿Necesitas reprogramar o cancelar tu sesión? Coordínalo directamente con tu psicólogo con al menos 24 horas de anticipación.
        </div>
      </div>
    </div>
  )
}
