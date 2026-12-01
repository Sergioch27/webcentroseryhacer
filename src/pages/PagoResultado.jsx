import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  CalendarPlus,
  CalendarClock,
  Building2,
  Video,
  FileText,
  Copy,
  Check,
  Download,
} from 'lucide-react'
import { Api } from '../lib/api'
import { formatDate, formatTime, icsFromBooking, toPeso } from '../lib/dates'
import { showToast } from '../components/Toast'

export default function PagoResultado(){
  const [params] = useSearchParams()
  const [state, setState] = useState('verifying') // verifying | confirmed | rejected | abandoned | expired | reconciliation | error
  const [message, setMessage] = useState('Verificando tu pago directamente con Transbank…')
  const [booking, setBooking] = useState(null)
  const [copied, setCopied] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const reservaId = params.get('ref') || sessionStorage.getItem('patientPendingId') || ''
  const urlToken = params.get('t') || ''
  const effectiveToken = urlToken || (reservaId ? sessionStorage.getItem(`patientAccess:${reservaId}`) || '' : '')

  const verify = useCallback(async (attempt = 0) => {
    if (!reservaId) {
      setState('error')
      setMessage('No encontramos una reserva pendiente en este enlace o navegador.')
      return 'done'
    }

    try {
      const data = await Api.verifyPayment(reservaId, urlToken || undefined)
      setBooking(data)

      if (data.status === 'confirmed' || ['confirmada', 'reprogramada'].includes(data.bookingStatus)) {
        sessionStorage.removeItem('syhBookingIdemp')
        sessionStorage.removeItem('patientRequest')
        setState('confirmed')
        setMessage('Tu pago fue aprobado y tu hora quedó confirmada.')
        return 'done'
      }

      if (data.paymentStatus === 'rechazado') {
        setState('rejected')
        setMessage(data.payment?.reason || 'El pago fue rechazado por tu banco o Webpay. El horario fue liberado y no se realizó ningún cargo.')
        return 'done'
      }

      if (data.paymentStatus === 'abandonado' || data.bookingStatus === 'cancelada') {
        setState('abandoned')
        setMessage(data.payment?.reason || 'El pago fue cancelado o abandonado antes de completarse. El horario volvió a quedar disponible.')
        return 'done'
      }

      if (data.bookingStatus === 'expirada' || data.status === 'expired') {
        setState('expired')
        setMessage('El tiempo de reserva temporal expiró antes de completar el pago. Puedes elegir un nuevo horario.')
        return 'done'
      }

      if (data.paymentStatus === 'pendiente_conciliacion' || data.status === 'payment_review') {
        setState('reconciliation')
        setMessage(
          data.payment?.reason ||
          'Estamos conciliando el resultado de tu pago con Transbank. Tu horario permanece resguardado.'
        )
        return 'done'
      }

      if (attempt < 15) {
        setState('verifying')
        setMessage('Esperando confirmación final de Transbank…')
        return 'retry'
      }

      setState('reconciliation')
      setMessage('Aún no recibimos el cierre definitivo desde Transbank. Guarda tu código de referencia y vuelve a verificar en unos segundos.')
      return 'done'
    } catch (e) {
      setState('error')
      setMessage(e.message || 'No pudimos verificar tu pago por un error de comunicación.')
      return 'done'
    }
  }, [reservaId, urlToken])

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

  const managePath = effectiveToken
    ? `/gestionar/${encodeURIComponent(reservaId)}?t=${encodeURIComponent(effectiveToken)}`
    : `/gestionar/${encodeURIComponent(reservaId)}`
  const fullManageUrl = `${window.location.origin}${managePath}`

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullManageUrl)
      setCopied(true)
      showToast('Enlace personal de reserva copiado.', 'success')
      setTimeout(() => setCopied(false), 2500)
    } catch {
      showToast('No se pudo copiar el enlace.', 'error')
    }
  }

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true)
      const blobUrl = await Api.fetchDteDraftPdfBlobUrl(reservaId, effectiveToken || undefined)
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      showToast(err.message || 'No se pudo descargar el borrador PDF.', 'error')
    } finally {
      setDownloadingPdf(false)
    }
  }

  const icsUrl = booking?.inicioIso
    ? URL.createObjectURL(
        new Blob(
          [
            icsFromBooking({
              title: `Consulta psicológica · ${booking.psicologoNombre || 'Centro Ser y Hacer'}`,
              description: `Reserva ${booking.orderId || reservaId} con ${booking.psicologoNombre || ''}`,
              location: booking.servicio?.modalidad === 'presencial'
                ? (booking.ubicacion || booking.comuna || 'Consulta presencial Centro Ser y Hacer')
                : 'Online',
              inicioIso: booking.inicioIso,
              finIso: booking.finIso,
            }),
          ],
          { type: 'text/calendar;charset=utf-8' }
        )
      )
    : null

  const draft = booking?.dteDraft || null

  return (
    <div className="container py-10 sm:py-14 max-w-3xl space-y-6">
      {/* Estado principal + detalle de reserva */}
      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {state === 'verifying' && (
              <div className="h-14 w-14 rounded-2xl bg-[#DFF5F6] text-[#0D8E96] flex items-center justify-center shrink-0">
                <Loader2 size={28} className="animate-spin" aria-hidden="true" />
              </div>
            )}
            {state === 'confirmed' && (
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 size={28} aria-hidden="true" />
              </div>
            )}
            {(state === 'rejected' || state === 'error') && (
              <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <XCircle size={28} aria-hidden="true" />
              </div>
            )}
            {(state === 'abandoned' || state === 'expired') && (
              <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock size={28} aria-hidden="true" />
              </div>
            )}
            {state === 'reconciliation' && (
              <div className="h-14 w-14 rounded-2xl bg-[#EFE6FB] text-[#552691] flex items-center justify-center shrink-0">
                <AlertTriangle size={28} aria-hidden="true" />
              </div>
            )}

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
                {state === 'verifying' && 'Verificando tu pago…'}
                {state === 'confirmed' && '¡Reserva confirmada!'}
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
          </div>

          {/* Ficha completa de la reserva (se muestra siempre que exista booking) */}
          {booking && (
            <dl className="grid sm:grid-cols-2 gap-4 rounded-2xl bg-[#EAF5F6]/70 border border-[#13B0B9]/30 p-5 text-sm">
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Código de reserva</dt>
                <dd className="font-mono font-bold text-surface-fg mt-0.5">{booking.orderId || booking.id}</dd>
              </div>
              {booking.psicologoNombre && (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Profesional</dt>
                  <dd className="font-bold text-surface-fg mt-0.5">{booking.psicologoNombre}</dd>
                </div>
              )}
              {booking.pacienteNombre && (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Paciente</dt>
                  <dd className="font-bold text-surface-fg mt-0.5">{booking.pacienteNombre}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Fecha y hora (America/Santiago)</dt>
                <dd className="font-bold text-surface-fg capitalize mt-0.5">
                  {formatDate(booking.inicioIso)} · {formatTime(booking.inicioIso)}
                  {booking.finIso ? ` – ${formatTime(booking.finIso)}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Modalidad y duración</dt>
                <dd className="font-bold text-surface-fg capitalize mt-0.5 inline-flex items-center gap-1.5">
                  {booking.servicio?.modalidad === 'presencial'
                    ? <Building2 size={14} className="text-[#0D8E96]" aria-hidden="true" />
                    : <Video size={14} className="text-[#6F3FB0]" aria-hidden="true" />}
                  {booking.servicio?.modalidad} · {booking.servicio?.duracionMin} min
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Valor</dt>
                <dd className="font-extrabold text-surface-fg mt-0.5">
                  {toPeso(booking.monto)}
                  {booking.payment?.modo === 'INTEGRACION' ? ' (Pago de pruebas)' : ''}
                </dd>
              </div>
              {booking.payment?.authorizationCode && (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Código autorización Webpay</dt>
                  <dd className="font-mono font-bold text-surface-fg mt-0.5">{booking.payment.authorizationCode}</dd>
                </div>
              )}
            </dl>
          )}

          {/* Enlace personal tipo RedSalud (sin contraseña) */}
          {state === 'confirmed' && effectiveToken && (
            <div className="rounded-2xl bg-[#EFE6FB]/50 border border-[#A168DE]/35 p-4 space-y-2.5">
              <div className="text-sm font-bold text-[#552691]">
                Tu enlace personal para ver o reagendar esta hora (sin contraseña)
              </div>
              <p className="text-xs text-surface-muted">
                Guarda este enlace o revisa tu correo de confirmación: te permite ver tu cita o reagendarla en línea hasta 24 horas antes sin necesidad de crear cuenta.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Link to={managePath} className="btn btn-brand text-xs sm:text-sm">
                  <CalendarClock size={16} aria-hidden="true" />
                  Ver / Reagendar mi reserva
                </Link>
                <button type="button" onClick={handleCopyLink} className="btn btn-outline text-xs sm:text-sm">
                  {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  {copied ? 'Enlace copiado' : 'Copiar enlace personal'}
                </button>
              </div>
            </div>
          )}

          {/* Acciones */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {state === 'confirmed' && icsUrl && (
              <a href={icsUrl} download={`reserva-${booking.orderId || reservaId}.ics`} className="btn btn-outline">
                <CalendarPlus size={16} aria-hidden="true" />
                Agregar a calendario (.ics)
              </a>
            )}
            {(state === 'reconciliation' || state === 'error') && reservaId && (
              <button type="button" onClick={() => { setState('verifying'); verify(0) }} className="btn btn-brand">
                <RefreshCw size={16} aria-hidden="true" />
                Volver a verificar
              </button>
            )}
            {booking?.psicologoUid && ['rejected', 'abandoned', 'expired'].includes(state) && (
              <Link to={`/reservar/${booking.psicologoUid}`} className="btn btn-brand">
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

      {/* Borrador DTE 41 si la reserva fue confirmada */}
      {state === 'confirmed' && draft && (
        <section className="card p-6 space-y-4 border-amber-300">
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-amber-950">
            <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm">
              <div className="font-extrabold tracking-wide uppercase">
                {draft.watermark || 'BORRADOR — SIN VALIDEZ TRIBUTARIA'}
              </div>
              <p className="text-amber-900 mt-0.5">
                Previsualización de Boleta Exenta (DTE 41) en modo pruebas sin consumo de folios ni envío al SII.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-surface-fg text-sm">
              <FileText size={17} className="text-[#552691]" aria-hidden="true" />
              <span>{draft.tipoNombre || 'Boleta Exenta'} (DTE 41) · Ref {draft.externalId}</span>
            </div>
            {draft.hasRemotePdf && (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="btn btn-outline text-xs py-1.5 min-h-[36px]"
              >
                <Download size={14} aria-hidden="true" />
                {downloadingPdf ? 'Descargando…' : 'Descargar PDF borrador'}
              </button>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1">
            <div className="flex justify-between text-surface-muted">
              <span>IVA (Exento)</span>
              <span>{toPeso(0)}</span>
            </div>
            <div className="flex justify-between font-extrabold text-surface-fg">
              <span>Total borrador DTE 41</span>
              <span>{toPeso(draft.totales?.totalFinal || booking.monto)}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
