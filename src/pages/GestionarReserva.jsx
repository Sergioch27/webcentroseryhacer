import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  CalendarClock,
  CalendarPlus,
  XCircle,
  Building2,
  Video,
  Clock,
  AlertTriangle,
  FileText,
  Download,
  ShieldCheck,
  CreditCard,
  History,
  Lock,
} from 'lucide-react'
import { Api, submitTransbankPostForm } from '../lib/api'
import SlotPicker from '../components/SlotPicker'
import { formatDate, formatTime, icsFromBooking, toPeso } from '../lib/dates'
import { safeHttpUrl } from '../lib/urlSafety'
import { showToast } from '../components/Toast'
import SeoHead from '../components/SeoHead'
import TariffBreakdown from '../components/TariffBreakdown'

export default function GestionarReserva(){
  const { reservaId } = useParams()
  const [params] = useSearchParams()
  const urlToken = params.get('t') || ''
  const initialAction = params.get('accion') || ''

  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showReschedule, setShowReschedule] = useState(initialAction === 'reagendar')
  const [selectedNewIso, setSelectedNewIso] = useState(null)
  const [busyAction, setBusyAction] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await Api.getBooking(reservaId, urlToken || undefined)
      setBooking(data)
    } catch (e) {
      setError(e.message || 'No pudimos cargar tu reserva.')
    } finally {
      setLoading(false)
    }
  }, [reservaId, urlToken])

  useEffect(() => { load() }, [load])

  const handleConfirmReschedule = async () => {
    if (!selectedNewIso) {
      showToast('Selecciona un nuevo día y horario en el calendario.', 'error')
      return
    }
    try {
      setBusyAction('reschedule')
      const updated = await Api.rescheduleBooking(reservaId, selectedNewIso, urlToken || undefined)
      setBooking(updated)
      setShowReschedule(false)
      setSelectedNewIso(null)
      showToast('¡Tu hora fue reagendada con éxito! Enviamos el detalle a tu correo.', 'success')
    } catch (e) {
      showToast(e.message || 'No se pudo reagendar la hora.', 'error')
    } finally {
      setBusyAction('')
    }
  }

  const handleConfirmCancel = async () => {
    try {
      setBusyAction('cancel')
      const updated = await Api.cancelWebBooking(reservaId, 'Cancelada por el paciente desde el enlace de gestión.', urlToken || undefined)
      setBooking(updated)
      setConfirmCancel(false)
      setShowReschedule(false)
      showToast('Tu reserva fue cancelada y el horario quedó liberado.', 'success')
    } catch (e) {
      showToast(e.message || 'No se pudo cancelar la reserva.', 'error')
    } finally {
      setBusyAction('')
    }
  }

  const handleRetryPayment = async () => {
    try {
      setBusyAction('retry-payment')
      const res = await Api.retryPayment(reservaId, urlToken || undefined)
      if (res?.payment?.url && res?.payment?.token) {
        submitTransbankPostForm(res.payment.url, res.payment.token)
        return
      }
      throw new Error('No se recibió el enlace de pago de Transbank.')
    } catch (e) {
      showToast(e.message || 'No se pudo iniciar el reintento de pago.', 'error')
    } finally {
      setBusyAction('')
    }
  }

  const handleDownloadPdf = async () => {
    try {
      setBusyAction('pdf')
      const blobUrl = await Api.fetchDteDraftPdfBlobUrl(reservaId, urlToken || undefined)
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
    } catch (e) {
      showToast(e.message || 'No se pudo descargar el borrador PDF.', 'error')
    } finally {
      setBusyAction('')
    }
  }

  if (loading) {
    return (
      <div className="container py-14 max-w-3xl">
        <div className="card p-8 animate-pulse space-y-4">
          <div className="h-7 bg-slate-200 rounded w-1/2" />
          <div className="h-32 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="container py-14 max-w-xl">
        <div role="alert" className="card p-6 sm:p-8 text-center space-y-4 border-red-200 bg-white">
          <div className="h-12 w-12 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center">
            <Lock size={22} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-surface-fg">Enlace de gestión protegido</h1>
          <p className="text-sm text-surface-muted leading-relaxed">
            {error || 'No encontramos esta reserva o el enlace no incluye su clave de acceso privada.'}
          </p>
          <p className="text-xs text-surface-muted">
            Por tu privacidad clínica, abre esta página directamente desde los botones <strong>«Ver mi reserva»</strong> o <strong>«Reagendar mi hora»</strong> de tu correo de confirmación.
          </p>
          <Link to="/psicologos" className="btn btn-brand">Volver al directorio</Link>
        </div>
      </div>
    )
  }

  const isCancelled = booking.bookingStatus === 'cancelada'
  const isRescheduled = booking.bookingStatus === 'reprogramada'
  const isConfirmed = booking.bookingStatus === 'confirmada' || isRescheduled
  const isPendingPayment = booking.bookingStatus === 'pendiente_pago' || booking.bookingStatus === 'expirada'
  const draft = booking.dteDraft || null

  const icsUrl = booking.inicioIso
    ? URL.createObjectURL(
        new Blob(
          [
            icsFromBooking({
              title: `Consulta psicológica · ${booking.psicologoNombre || 'Centro Ser y Hacer'}`,
              description: `Reserva ${booking.orderId || reservaId}`,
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

  return (
    <div className="container py-10 sm:py-14 max-w-4xl space-y-6">
      <SeoHead title="Gestionar mi reserva | Centro Ser y Hacer" noIndex />
      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          {/* Cabecera con sello de acceso verificado */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DFF5F6] border border-[#13B0B9]/40 text-[#07595F] px-3 py-1">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Acceso privado verificado
                </span>
                {isCancelled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 text-red-700 px-3 py-1">
                    <XCircle size={13} aria-hidden="true" /> Cancelada
                  </span>
                ) : isRescheduled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6FB] border border-[#A168DE]/40 text-[#552691] px-3 py-1">
                    <CalendarClock size={13} aria-hidden="true" /> Hora reagendada
                  </span>
                ) : isConfirmed ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1">
                    <CheckCircle2 size={13} aria-hidden="true" /> Confirmada y pagada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 px-3 py-1">
                    <Clock size={13} aria-hidden="true" /> Pendiente de pago
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
                Gestión de tu consulta
              </h1>
              <p className="text-sm text-surface-muted">
                Revisa tu cita, descarga el comprobante o reagenda tu horario sin necesidad de crear cuenta ni contraseña.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-left sm:text-right shrink-0">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-surface-muted block">Código de orden</span>
              <span className="font-mono text-sm font-bold text-surface-fg">{booking.orderId || booking.id}</span>
            </div>
          </div>

          {/* Ficha de cita */}
          <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 rounded-2xl bg-[#EAF5F6]/80 border border-[#13B0B9]/35 p-5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Profesional</dt>
              <dd className="font-bold text-surface-fg mt-0.5">{booking.psicologoNombre || 'Psicólogo asignado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Fecha y hora (America/Santiago)</dt>
              <dd className="font-bold text-[#07595F] capitalize mt-0.5">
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
            {booking.pacienteNombre && (
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Paciente</dt>
                <dd className="font-bold text-surface-fg mt-0.5">{booking.pacienteNombre}</dd>
              </div>
            )}
            {booking.tariffSummary?.adjustment > 0 && booking.tipoPago !== 'fonasa' ? (
              <div className="sm:col-span-2 lg:col-span-3 rounded-xl bg-white/90 border border-[#13B0B9]/25 p-3.5">
                <TariffBreakdown
                  quote={booking.tariffSummary}
                  compact
                  totalLabelOverride={booking.paymentStatus === 'aprobado' ? 'Total pagado' : 'Total a pagar'}
                />
              </div>
            ) : (
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Monto</dt>
                <dd className="font-extrabold text-surface-fg mt-0.5">
                  {toPeso(booking.monto)}
                  {booking.paymentStatus === 'aprobado' ? ' (Pagado)' : ''}
                </dd>
              </div>
            )}
            {booking.ubicacion && booking.servicio?.modalidad === 'presencial' && (
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Ubicación</dt>
                <dd className="font-semibold text-surface-fg mt-0.5">{booking.ubicacion}</dd>
              </div>
            )}
            {booking.payment?.authorizationCode && (
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Autorización Webpay</dt>
                <dd className="font-mono font-bold text-surface-fg mt-0.5">{booking.payment.authorizationCode}</dd>
              </div>
            )}
          </dl>

          {/* Ficha de ingreso si es paciente de primera vez */}
          {isConfirmed && safeHttpUrl(booking.intakeUrl) && (
            <div className="rounded-2xl bg-[#F5F0FC] border-2 border-[#A168DE]/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-extrabold text-[#552691]">Ficha de ingreso clínica (primera vez)</div>
                <p className="text-xs text-surface-muted">
                  Completa tu ficha antes de la consulta para que {booking.psicologoNombre} prepare tu sesión.
                </p>
              </div>
              <a
                href={safeHttpUrl(booking.intakeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn bg-[#7C3AED] text-white hover:bg-[#6D28D9] text-xs sm:text-sm shrink-0"
              >
                Completar ficha de ingreso
              </a>
            </div>
          )}

          {/* Acciones */}
          <div className="flex flex-wrap items-center gap-3">
            {isConfirmed && safeHttpUrl(booking.meetingUrl) && (
              <a href={safeHttpUrl(booking.meetingUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-brand">
                <Video size={16} aria-hidden="true" />
                Unirse a Google Meet
              </a>
            )}

            {booking.canRetryPayment && (isPendingPayment || isCancelled) && (
              <button
                type="button"
                disabled={busyAction === 'retry-payment'}
                onClick={handleRetryPayment}
                className="btn btn-brand"
              >
                <CreditCard size={16} aria-hidden="true" />
                {busyAction === 'retry-payment' ? 'Abriendo Webpay…' : 'Completar o reintentar pago'}
              </button>
            )}

            {isConfirmed && booking.canReschedule && (
              <button
                type="button"
                onClick={() => { setShowReschedule(v => !v); setConfirmCancel(false) }}
                className="btn btn-brand"
              >
                <CalendarClock size={16} aria-hidden="true" />
                {showReschedule ? 'Cerrar calendario' : 'Reagendar mi hora'}
              </button>
            )}

            {isConfirmed && safeHttpUrl(booking.googleCalendarUrl) && (
              <a href={safeHttpUrl(booking.googleCalendarUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                <CalendarPlus size={16} aria-hidden="true" />
                Guardar en Google Calendar
              </a>
            )}

            {isConfirmed && icsUrl && (
              <a href={icsUrl} download={`reserva-${booking.orderId || reservaId}.ics`} className="btn btn-outline">
                <CalendarPlus size={16} aria-hidden="true" />
                Descargar (.ics)
              </a>
            )}

            {isConfirmed && booking.canCancel && (
              <button
                type="button"
                onClick={() => { setConfirmCancel(v => !v); setShowReschedule(false) }}
                className="btn btn-outline text-red-700 border-red-300 hover:bg-red-50 hover:border-red-400"
              >
                Cancelar reserva
              </button>
            )}
          </div>

          {/* Aviso de política 24 h */}
          {isConfirmed && !booking.canReschedule && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
              <Clock size={17} className="text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Faltan menos de <strong>{booking.rescheduleMinHours || 24} horas</strong> para tu consulta, por lo que los cambios en línea ya no están disponibles. Coordina directamente con tu psicólogo.
              </span>
            </div>
          )}

          {/* Confirmación de cancelación */}
          {confirmCancel && (
            <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-5 space-y-3">
              <div className="font-bold text-red-900">¿Confirmas que deseas cancelar esta hora?</div>
              <p className="text-xs sm:text-sm text-red-800">
                Al cancelar, el horario quedará liberado inmediatamente y notificaremos a tu psicólogo.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction === 'cancel'}
                  onClick={handleConfirmCancel}
                  className="btn bg-red-700 text-white hover:bg-red-800"
                >
                  {busyAction === 'cancel' ? 'Cancelando…' : 'Sí, cancelar reserva'}
                </button>
                <button type="button" onClick={() => setConfirmCancel(false)} className="btn btn-outline">
                  Volver
                </button>
              </div>
            </div>
          )}

          {/* Reagendamiento interactivo */}
          {showReschedule && booking.canReschedule && (
            <div className="rounded-2xl border-2 border-[#0D8E96]/45 bg-white p-5 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-surface-fg">Elige una nueva fecha y hora</h2>
                <p className="text-xs sm:text-sm text-surface-muted">
                  Tu pago ya confirmado se mantiene válido para el nuevo horario con {booking.psicologoNombre}.
                </p>
              </div>
              <SlotPicker
                psicologoUid={booking.psicologoUid}
                servicio={booking.servicio}
                value={selectedNewIso}
                onChange={setSelectedNewIso}
              />
              {selectedNewIso && (
                <div className="rounded-xl bg-[#DFF5F6] border border-[#13B0B9]/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-sm text-[#07595F]">
                    Nuevo horario seleccionado:{' '}
                    <strong className="capitalize">{formatDate(selectedNewIso)} a las {formatTime(selectedNewIso)}</strong>
                  </div>
                  <button
                    type="button"
                    disabled={busyAction === 'reschedule'}
                    onClick={handleConfirmReschedule}
                    className="btn btn-brand shrink-0"
                  >
                    {busyAction === 'reschedule' ? 'Guardando cambio…' : 'Confirmar nuevo horario'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Historial resumido */}
          {booking.timeline?.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide text-surface-muted flex items-center gap-1.5">
                <History size={14} className="text-[#0D8E96]" aria-hidden="true" />
                Historial de tu reserva
              </div>
              <ul className="space-y-1.5 text-xs text-surface-muted">
                {booking.timeline.map((ev, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0D8E96] mt-1.5 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="text-surface-fg capitalize">{ev.to.replace(/_/g, ' ')}</strong>
                      {ev.reason ? ` — ${ev.reason}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-surface-muted">
            <span className="inline-flex items-center gap-1.5">
              <Lock size={14} className="text-[#0D8E96]" aria-hidden="true" />
              Enlace privado único · No compartas esta URL con terceros
            </span>
            <Link to="/psicologos" className="font-bold text-[#0B7C84] hover:underline">
              Ver directorio de psicólogos
            </Link>
          </div>
        </div>
      </div>

      {/* Documento DTE 41 (solo definitivo si environment === PRODUCCION && siiAccepted && deliveryReady) */}
      {draft && (() => {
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
                  disabled={busyAction === 'pdf'}
                  onClick={handleDownloadPdf}
                  className="btn btn-outline text-xs py-1.5 min-h-[36px]"
                >
                  <Download size={14} aria-hidden="true" />
                  {busyAction === 'pdf' ? 'Descargando…' : (isOfficialDte ? 'Descargar Boleta PDF' : 'Descargar PDF borrador')}
                </button>
              )}
            </div>
            {draft.items?.[0]?.descripcion && (
              <p className="text-xs text-surface-muted bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                {draft.items[0].descripcion}
              </p>
            )}
          </section>
        )
      })()}
    </div>
  )
}
