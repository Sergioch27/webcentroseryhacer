import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, AlertTriangle, XCircle, Clock, RefreshCw } from 'lucide-react'
import { Api } from '../lib/api'

export default function PagoResultado(){
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [state, setState] = useState('verifying') // verifying | rejected | abandoned | expired | reconciliation | error
  const [message, setMessage] = useState('Verificando tu pago directamente con Transbank…')
  const [orderRef, setOrderRef] = useState('')
  const [psychId, setPsychId] = useState('')

  const reservaId = params.get('ref') || sessionStorage.getItem('patientPendingId') || ''

  const verify = useCallback(async (attempt = 0) => {
    if (!reservaId) {
      setState('error')
      setMessage('No encontramos una reserva pendiente en este navegador.')
      return null
    }

    try {
      const booking = await Api.verifyPayment(reservaId)
      if (booking.orderId) setOrderRef(booking.orderId)
      if (booking.psicologoUid) setPsychId(booking.psicologoUid)

      if (booking.status === 'confirmed' || booking.bookingStatus === 'confirmada') {
        sessionStorage.removeItem('syhBookingIdemp')
        sessionStorage.removeItem('patientRequest')
        navigate(`/confirmacion/${reservaId}`, { replace: true })
        return 'done'
      }

      if (booking.paymentStatus === 'rechazado') {
        setState('rejected')
        setMessage(booking.payment?.reason || 'El pago fue rechazado por tu banco o Webpay. El horario fue liberado y no se realizó ningún cargo.')
        return 'done'
      }

      if (booking.paymentStatus === 'abandonado' || booking.bookingStatus === 'cancelada') {
        setState('abandoned')
        setMessage(booking.payment?.reason || 'El pago fue cancelado o abandonado antes de completarse. El horario volvió a quedar disponible.')
        return 'done'
      }

      if (booking.bookingStatus === 'expirada' || booking.status === 'expired') {
        setState('expired')
        setMessage('El tiempo de reserva temporal expiró antes de completar el pago. Puedes seleccionar un nuevo horario.')
        return 'done'
      }

      if (booking.paymentStatus === 'pendiente_conciliacion' || booking.status === 'payment_review') {
        setState('reconciliation')
        setMessage(
          booking.payment?.reason ||
          'Estamos conciliando el resultado de tu pago con Transbank. Tu horario permanece resguardado; puedes reintentar la verificación en unos segundos.'
        )
        return 'done'
      }

      if (attempt < 15) {
        setState('verifying')
        setMessage('Esperando confirmación final de Transbank…')
        return 'retry'
      }

      setState('reconciliation')
      setMessage('Aún no recibimos el cierre definitivo desde Transbank. Guarda tu código de referencia y vuelve a verificar en un momento.')
      return 'done'
    } catch (e) {
      setState('error')
      setMessage(e.message || 'No pudimos verificar tu pago por un error de comunicación.')
      return 'done'
    }
  }, [navigate, reservaId])

  useEffect(() => {
    let stopped = false
    let timer
    const run = async (attempt) => {
      const outcome = await verify(attempt)
      if (!stopped && outcome === 'retry') {
        timer = setTimeout(() => run(attempt + 1), 2500)
      }
    }
    run(0)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [verify])

  return (
    <div className="container py-14 sm:py-20">
      <div className="card p-6 sm:p-8 max-w-xl mx-auto text-center space-y-5">
        {state === 'verifying' && (
          <div className="h-14 w-14 rounded-2xl bg-brand/10 text-brand mx-auto flex items-center justify-center">
            <Loader2 size={28} className="animate-spin" aria-hidden="true" />
          </div>
        )}
        {(state === 'rejected' || state === 'error') && (
          <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center">
            <XCircle size={28} aria-hidden="true" />
          </div>
        )}
        {(state === 'abandoned' || state === 'expired') && (
          <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
            <Clock size={28} aria-hidden="true" />
          </div>
        )}
        {state === 'reconciliation' && (
          <div className="h-14 w-14 rounded-2xl bg-secondary/10 text-secondary mx-auto flex items-center justify-center">
            <AlertTriangle size={28} aria-hidden="true" />
          </div>
        )}

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
            {state === 'verifying' && 'Verificando tu pago'}
            {state === 'rejected' && 'Pago no autorizado'}
            {state === 'abandoned' && 'Pago cancelado'}
            {state === 'expired' && 'Reserva temporal expirada'}
            {state === 'reconciliation' && 'Pago en verificación'}
            {state === 'error' && 'No pudimos verificar tu reserva'}
          </h1>
          <p role={state === 'error' || state === 'rejected' ? 'alert' : 'status'} className="text-sm text-surface-muted leading-relaxed">
            {message}
          </p>
        </div>

        {orderRef && (
          <div className="rounded-xl bg-[#F7FAFA] border border-surface-border px-4 py-2.5 text-xs text-surface-muted inline-block">
            Código de referencia: <strong className="font-mono text-surface-fg">{orderRef}</strong>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {(state === 'reconciliation' || state === 'error') && reservaId && (
            <button
              type="button"
              onClick={() => { setState('verifying'); verify(0) }}
              className="btn btn-brand"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Volver a verificar
            </button>
          )}
          {psychId && state !== 'verifying' && (
            <Link to={`/reservar/${psychId}`} className="btn btn-brand">
              Elegir otro horario
            </Link>
          )}
          {state !== 'verifying' && (
            <Link to="/psicologos" className="btn btn-outline">
              Volver al directorio
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
