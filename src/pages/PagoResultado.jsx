import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Api } from '../lib/api'
import { sendBookingEmails } from '../lib/email'

export default function PagoResultado(){
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('procesando')
  const [error, setError] = useState('')

  useEffect(() => {
    const st = (params.get('status') || '').toUpperCase()
    setStatus(st || 'DESCONOCIDO')

    const pending = localStorage.getItem('pendingBooking')
    if (!pending) return
    const booking = JSON.parse(pending)

    if (st === 'APROBADO' || st === 'AUTHORIZED' || params.get('mock') === '1'){
      const proceed = async () => {
        // Create Zoom meeting post-pago si corresponde
        if ((import.meta.env.VITE_ZOOM_ENABLED === 'true') && booking?.servicio?.modalidad === 'online' && !booking.meetingUrl){
          try {
            const zm = await Api.createZoomMeeting({ topic: `Sesión`, startIso: booking.inicioIso, durationMin: booking.servicio.duracionMin })
            booking.meetingUrl = zm.joinUrl
          } catch {}
        }
        const profPromise = Api.getPsychologist(booking.psicologoUid).catch(() => null)
        const res = await Api.createBooking(booking)
        const psicologo = await profPromise
        const fullBooking = {
          ...booking,
          id: res.reservaId,
          reservaId: res.reservaId,
          psicologoNombre: booking?.psicologoNombre || psicologo?.nombre,
        }
        void sendBookingEmails({ booking: fullBooking, psicologo })
          .catch(err => console.warn('sendBookingEmails error', err))
        localStorage.removeItem('pendingBooking')
        navigate(`/confirmacion/${res.reservaId}`)
      }
      proceed().catch(e => setError(e.message || 'Error al crear la reserva'))
    }
  }, [params, navigate])

  return (
    <div className="container py-16">
      <div className="card p-6 max-w-xl mx-auto text-center">
        <h1 className="text-2xl font-semibold mb-2">Resultado del pago</h1>
        <p className="text-surface-muted mb-4">Estado: <span className="font-medium text-surface">{status}</span></p>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <p className="text-sm text-surface-muted">Si el pago fue aprobado, te redirigiremos a la confirmación de tu reserva.</p>
      </div>
    </div>
  )
}
