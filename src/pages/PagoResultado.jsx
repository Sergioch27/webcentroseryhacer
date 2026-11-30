import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Api } from '../lib/api'

export default function PagoResultado(){
  const navigate = useNavigate()
  const [status, setStatus] = useState('Verificando pago y reserva…')
  const [error, setError] = useState('')
  useEffect(() => {
    let stopped = false
    let timer
    let attempts = 0
    const id = sessionStorage.getItem('patientPendingId')
    if (!id) { setError('No encontramos una reserva pendiente en este navegador.'); return }
    const check = async () => {
      try {
        const booking = await Api.getBooking(id)
        if (stopped) return
        if (booking.status === 'confirmed') {
          sessionStorage.removeItem('patientRequest')
          navigate(`/confirmacion/${id}`, { replace: true })
          return
        }
        const labels = { held: 'Esperando confirmación del pago.', expired: 'La prerreserva venció.', cancelled: 'La reserva fue cancelada.', payment_review: 'Pago recibido. El Centro debe revisar la disponibilidad antes de confirmar.' }
        setStatus(labels[booking.status] || 'Reserva en revisión.')
        if (booking.status === 'held' && ++attempts < 30) timer = setTimeout(check, 2000)
      } catch (e) { if (!stopped) setError(e.message) }
    }
    check()
    return () => { stopped = true; clearTimeout(timer) }
  }, [navigate])
  return <div className="container py-16"><div className="card p-6 max-w-xl mx-auto text-center">
    <h1 className="text-2xl font-semibold mb-2">Resultado del pago</h1>
    <p role="status">{status}</p>
    {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}
  </div></div>
}
