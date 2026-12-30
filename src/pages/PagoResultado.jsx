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
  CreditCard,
  ShieldCheck,
} from 'lucide-react'
import { Api, submitTransbankPostForm } from '../lib/api'
import { formatDate, formatTime, icsFromBooking, toPeso } from '../lib/dates'
import { safeHttpUrl } from '../lib/urlSafety'
import { showToast } from '../components/Toast'
import SeoHead from '../components/SeoHead'
import TariffBreakdown from '../components/TariffBreakdown'

const MAX_POLL_ATTEMPTS = 15

export default function PagoResultado(){
  const [params] = useSearchParams()
  const [state, setState] = useState('verifying') // verifying | confirmed | rejected | abandoned | expired | reconciliation | error
  const [message, setMessage] = useState('Verificando tu pago directamente con Transbank…')
  const [attemptNum, setAttemptNum] = useState(1)
  const [booking, setBooking] = useState(null)
  const [copied, setCopied] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [retryingPayment, setRetryingPayment] = useState(false)

  const reservaId = params.get('ref') || sessionStorage.getItem('patientPendingId') || ''
  const urlToken = params.get('t') || ''
  const effectiveToken = urlToken || (reservaId ? sessionStorage.getItem(`patientAccess:${reservaId}`) || '' : '')

  const verify = useCallback(async (attempt = 0) => {
    setAttemptNum(attempt + 1)
    if (!reservaId) {
      setState('error')
      setMessage('No encontramos una reserva pendiente en este enlace o navegador.')
      return 'done'
    }

    try {
      const data = await Api.verifyPayment(reservaId, urlToken || undefined)
      setBooking(data)

      const isFonasaBooking =
        data.tipoPago === 'fonasa' ||
        data.prevision === 'fonasa' ||
        data.bookingStatus === 'pendiente_validacion_fonasa' ||
        data.paymentStatus === 'pendiente_validacion_fonasa' ||
        data.status === 'pending_fonasa'

      if (isFonasaBooking && (data.bookingStatus === 'pendiente_validacion_fonasa' || data.paymentStatus === 'pendiente_validacion_fonasa' || data.status === 'pending_fonasa')) {
        sessionStorage.removeItem('syhBookingIdemp')
        sessionStorage.removeItem('patientRequest')
        setState('confirmed')
        setMessage(
          `Recibimos tu reserva y tu Bono FONASA${data.fonasaBonoFolio ? ` (Folio ${data.fonasaBonoFolio})` : ''}. Tu horario quedó resguardado y el profesional validará tu bono.`
        )
        return 'done'
      }

      if (data.status === 'confirmed' || ['confirmada', 'reprogramada'].includes(data.bookingStatus)) {
        sessionStorage.removeItem('syhBookingIdemp')
        sessionStorage.removeItem('patientRequest')
        setState('confirmed')
        setMessage(
          isFonasaBooking
            ? 'Tu Bono FONASA fue validado y tu hora quedó confirmada.'
            : 'Tu pago fue aprobado por Transbank y tu hora quedó confirmada.'
        )
        return 'done'
      }

      if (data.paymentStatus === 'rechazado') {
        setState('rejected')
        setMessage(data.payment?.reason || 'El pago fue rechazado por tu banco o Webpay. No se realizó ningún cargo y puedes reintentar ahora mismo.')
        return 'done'
      }

      if (data.paymentStatus === 'abandonado' || data.bookingStatus === 'cancelada') {
        setState('abandoned')
        setMessage(data.payment?.reason || 'El pago fue cancelado o abandonado antes de completarse. Puedes reintentar el pago si el horario sigue libre.')
        return 'done'
      }

      if (data.bookingStatus === 'expirada' || data.status === 'expired') {
        setState('expired')
        setMessage('El tiempo de reserva temporal expiró antes de completar el pago. Puedes reintentar si el horario sigue disponible o elegir otro.')
        return 'done'
      }

      if (data.paymentStatus === 'pendiente_conciliacion' || data.status === 'payment_review') {
        setState('reconciliation')
        setMessage(
          data.payment?.reason ||
          'Estamos conciliando el resultado de tu pago con Transbank. Tu horario permanece resguardado para evitar cualquier conflicto.'
        )
        return 'done'
      }

      if (attempt + 1 < MAX_POLL_ATTEMPTS) {
        setState('verifying')
        setMessage('Esperando confirmación final de Transbank…')
        return 'retry'
      }

      setState('reconciliation')
      setMessage('Aún no recibimos el cierre definitivo desde Transbank. Tu horario sigue resguardado; guarda tu código de referencia y vuelve a verificar.')
      return 'done'
    } catch (e) {
      setState('error')
      setMessage(e.message || 'No pudimos verificar tu pago por un error de comunicación temporal.')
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

  const handleRetryPayment = async () => {
    try {
      setRetryingPayment(true)
      const res = await Api.retryPayment(reservaId, effectiveToken || undefined)
      if (res?.payment?.url && res?.payment?.token) {
        submitTransbankPostForm(res.payment.url, res.payment.token)
        return
      }
      throw new Error('No se recibió el enlace de pago de Transbank.')
    } catch (err) {
      showToast(err.message || 'No se pudo iniciar el reintento de pago.', 'error')
    } finally {
      setRetryingPayment(false)
    }
  }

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
  const showPaymentRetryButton =
    ['rejected', 'abandoned', 'expired'].includes(state) &&
    booking?.canRetryPayment !== false &&
    Boolean(effectiveToken)

  return (
    <div className="container py-10 sm:py-14 max-w-3xl space-y-6">
      <SeoHead title="Resultado de tu reserva | Centro Ser y Hacer" noIndex />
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
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
                  {state === 'verifying' && 'Verificando tu pago…'}
                  {state === 'confirmed' && '¡Reserva confirmada!'}
                  {state === 'rejected' && 'Pago no autorizado'}
                  {state === 'abandoned' && 'Pago cancelado'}
                  {state === 'expired' && 'Reserva temporal expirada'}
                  {state === 'reconciliation' && 'Pago en conciliación'}
                  {state === 'error' && 'Error de verificación'}
                </h1>
                {state === 'verifying' && (
                  <span className="badge text-xs">Consulta {attemptNum}/{MAX_POLL_ATTEMPTS}</span>
                )}
              </div>
              <p role={state === 'error' || state === 'rejected' ? 'alert' : 'status'} className="text-sm text-surface-muted leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          {/* Resumen completo de la reserva y transacción */}
          {booking && (
            <dl className="grid sm:grid-cols-2 gap-4 rounded-2xl bg-[#EAF5F6]/80 border border-[#13B0B9]/35 p-5 text-sm">
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Código de orden</dt>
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
              {booking.tariffSummary?.adjustment > 0 && booking.tipoPago !== 'fonasa' ? (
                <div className="sm:col-span-2 rounded-xl bg-white/90 border border-[#13B0B9]/25 p-3.5">
                  <TariffBreakdown
                    quote={booking.tariffSummary}
                    compact
                    totalLabelOverride={
                      booking.paymentStatus === 'aprobado'
                        ? (booking.payment?.modo === 'INTEGRACION' ? 'Total pagado (Ambiente de pruebas)' : 'Total pagado')
                        : 'Total a pagar'
                    }
                  />
                </div>
              ) : (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Monto</dt>
                  <dd className="font-extrabold text-surface-fg mt-0.5">
                    {toPeso(booking.monto)}
                    {booking.payment?.modo === 'INTEGRACION' ? ' (Ambiente de pruebas)' : ''}
                  </dd>
                </div>
              )}
              {booking.payment?.authorizationCode && (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Código autorización Webpay</dt>
                  <dd className="font-mono font-bold text-surface-fg mt-0.5">{booking.payment.authorizationCode}</dd>
                </div>
              )}
              {booking.payment?.cardLast4 && (
                <div>
                  <dt className="text-xs font-semibold text-surface-muted">Tarjeta</dt>
                  <dd className="font-mono font-semibold text-surface-fg mt-0.5">•••• {booking.payment.cardLast4}</dd>
                </div>
              )}
            </dl>
          )}

          {/* Ficha de ingreso automática si es primera vez */}
          {state === 'confirmed' && safeHttpUrl(booking?.intakeUrl) && (
            <div className="rounded-2xl bg-[#F5F0FC] border-2 border-[#A168DE]/45 p-4 sm:p-5 space-y-2.5">
              <div className="text-sm font-extrabold text-[#552691]">
                Paso recomendado antes de tu primera consulta
              </div>
              <p className="text-xs sm:text-sm text-surface-muted leading-relaxed">
                Como es tu primera atención con <strong>{booking.psicologoNombre}</strong>, completa tu <strong>ficha de ingreso clínica</strong> para que tu psicólogo conozca tus antecedentes antes de la sesión.
              </p>
              <a
                href={safeHttpUrl(booking.intakeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn bg-[#7C3AED] text-white hover:bg-[#6D28D9] text-xs sm:text-sm"
              >
                Completar ficha de ingreso ahora
              </a>
            </div>
          )}

          {/* Enlace personal tipo RedSalud (sin contraseña) */}
          {state === 'confirmed' && effectiveToken && (
            <div className="rounded-2xl bg-[#EFE6FB]/60 border border-[#A168DE]/40 p-4 space-y-2.5">
              <div className="text-sm font-bold text-[#552691] flex items-center gap-1.5">
                <ShieldCheck size={16} aria-hidden="true" />
                Enlace privado para ver o reagendar tu hora (sin contraseña)
              </div>
              <p className="text-xs text-surface-muted">
                También enviamos este acceso a tu correo electrónico. Úsalo cuando quieras consultar tu cita o reagendar hasta 24 horas antes.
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

          {/* Acciones contextuales según resultado de Transbank */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {showPaymentRetryButton && (
              <button
                type="button"
                disabled={retryingPayment}
                onClick={handleRetryPayment}
                className="btn btn-brand"
              >
                <CreditCard size={16} aria-hidden="true" />
                {retryingPayment ? 'Abriendo Webpay…' : 'Reintentar pago ahora'}
              </button>
            )}

            {state === 'confirmed' && safeHttpUrl(booking?.meetingUrl) && (
              <a href={safeHttpUrl(booking.meetingUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-brand">
                <Video size={16} aria-hidden="true" />
                Abrir sala Google Meet
              </a>
            )}

            {state === 'confirmed' && safeHttpUrl(booking?.googleCalendarUrl) && (
              <a href={safeHttpUrl(booking.googleCalendarUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                <CalendarPlus size={16} aria-hidden="true" />
                Guardar en Google Calendar
              </a>
            )}

            {state === 'confirmed' && icsUrl && (
              <a href={icsUrl} download={`reserva-${booking.orderId || reservaId}.ics`} className="btn btn-outline">
                <CalendarPlus size={16} aria-hidden="true" />
                Descargar calendario (.ics)
              </a>
            )}

            {(state === 'reconciliation' || state === 'error') && reservaId && (
              <button type="button" onClick={() => { setState('verifying'); verify(0) }} className="btn btn-brand">
                <RefreshCw size={16} aria-hidden="true" />
                Volver a verificar con Transbank
              </button>
            )}

            {booking?.psicologoUid && ['rejected', 'abandoned', 'expired'].includes(state) && (
              <Link to={`/reservar/${booking.psicologoUid}`} className="btn btn-outline">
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

      {/* Documento DTE 41 (solo definitivo si environment === PRODUCCION && siiAccepted && deliveryReady) */}
      {state === 'confirmed' && draft && (() => {
        const isOfficialDte =
          (draft.environment === 'PRODUCCION' || draft.siiEnvironment === 'PRODUCCION') &&
          draft.siiAccepted === true &&
          draft.deliveryReady === true
        return (
          <section className={`card p-6 space-y-4 ${isOfficialDte ? 'border-emerald-300' : 'border-amber-300'}`}>
            {!isOfficialDte ? (
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-amber-950">
                <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs sm:text-sm">
                  <div className="font-extrabold tracking-wide uppercase">
                    {draft.watermark || 'BORRADOR — SIN VALIDEZ TRIBUTARIA'}
                  </div>
                  <p className="text-amber-900 mt-0.5">
                    Previsualización de Boleta Exenta (DTE 41) en entorno de certificación/pruebas sin validez tributaria definitiva.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 font-semibold">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" aria-hidden="true" />
                <span>Boleta Exenta Electrónica (DTE 41) aceptada por el SII{draft.folio ? ` · Folio N.º ${draft.folio}` : ''}.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-surface-fg text-sm">
                <FileText size={17} className="text-[#552691]" aria-hidden="true" />
                <span>
                  {draft.tipoNombre || 'Boleta Exenta'} (DTE 41) · {isOfficialDte && draft.folio ? `Folio ${draft.folio}` : `Ref ${draft.externalId}`}
                </span>
              </div>
              {draft.hasRemotePdf && (
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="btn btn-outline text-xs py-1.5 min-h-[36px]"
                >
                  <Download size={14} aria-hidden="true" />
                  {downloadingPdf ? 'Descargando…' : (isOfficialDte ? 'Descargar Boleta PDF' : 'Descargar PDF borrador')}
                </button>
              )}
            </div>

            {draft.items?.[0]?.descripcion && (
              <p className="text-xs text-surface-muted bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                {draft.items[0].descripcion}
              </p>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1">
              <div className="flex justify-between text-surface-muted">
                <span>IVA (Exento)</span>
                <span>{toPeso(0)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-surface-fg">
                <span>{isOfficialDte ? 'Total Boleta DTE 41' : 'Total borrador DTE 41'}</span>
                <span>{toPeso(draft.totales?.totalFinal || booking.monto)}</span>
              </div>
            </div>
          </section>
        )
      })()}
    </div>
  )
}
