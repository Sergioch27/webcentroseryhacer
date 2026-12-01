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
} from 'lucide-react'
import { Api } from '../lib/api'
import SlotPicker from '../components/SlotPicker'
import { formatDate, formatTime, icsFromBooking, toPeso } from '../lib/dates'
import { showToast } from '../components/Toast'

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
        <div role="alert" className="card p-6 text-center space-y-4 border-red-200 bg-red-50">
          <h1 className="text-xl font-bold text-red-900">Enlace de gestión no disponible</h1>
          <p className="text-sm text-red-800">{error || 'No encontramos esta reserva.'}</p>
          <Link to="/psicologos" className="btn btn-outline">Volver al directorio</Link>
        </div>
      </div>
    )
  }

  const isCancelled = booking.bookingStatus === 'cancelada'
  const isRescheduled = booking.bookingStatus === 'reprogramada'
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
      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          {/* Cabecera con estado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                {isCancelled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 text-red-700 px-3 py-1">
                    <XCircle size={13} aria-hidden="true" /> Reserva cancelada
                  </span>
                ) : isRescheduled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6FB] border border-[#A168DE]/40 text-[#552691] px-3 py-1">
                    <CalendarClock size={13} aria-hidden="true" /> Hora reagendada y confirmada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1">
                    <CheckCircle2 size={13} aria-hidden="true" /> Reserva confirmada
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
                Gestión de tu consulta
              </h1>
              <p className="text-sm text-surface-muted">
                Acceso directo sin contraseña mediante tu enlace seguro de Centro Ser y Hacer.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-surface-muted block">Código</span>
              <span className="font-mono text-sm font-bold text-surface-fg">{booking.orderId || booking.id}</span>
            </div>
          </div>

          {/* Detalles de la cita */}
          <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 rounded-2xl bg-[#EAF5F6]/70 border border-[#13B0B9]/30 p-5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Profesional</dt>
              <dd className="font-bold text-surface-fg mt-0.5">{booking.psicologoNombre || 'Psicólogo asignado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Fecha y hora (America/Santiago)</dt>
              <dd className="font-bold text-surface-fg capitalize mt-0.5">
                {formatDate(booking.inicioIso)} · {formatTime(booking.inicioIso)}
                {booking.finIso ? ` – ${formatTime(booking.finIso)}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Modalidad</dt>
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
            <div>
              <dt className="text-xs font-semibold text-surface-muted">Monto pagado</dt>
              <dd className="font-extrabold text-surface-fg mt-0.5">{toPeso(booking.monto)}</dd>
            </div>
            {booking.ubicacion && booking.servicio?.modalidad === 'presencial' && (
              <div>
                <dt className="text-xs font-semibold text-surface-muted">Ubicación</dt>
                <dd className="font-semibold text-surface-fg mt-0.5">{booking.ubicacion}</dd>
              </div>
            )}
          </dl>

          {/* Barra de acciones principales */}
          {!isCancelled && (
            <div className="flex flex-wrap items-center gap-3">
              {booking.canReschedule && (
                <button
                  type="button"
                  onClick={() => { setShowReschedule(v => !v); setConfirmCancel(false) }}
                  className="btn btn-brand"
                >
                  <CalendarClock size={16} aria-hidden="true" />
                  {showReschedule ? 'Cerrar calendario' : 'Reagendar mi hora'}
                </button>
              )}
              {icsUrl && (
                <a href={icsUrl} download={`reserva-${booking.orderId || reservaId}.ics`} className="btn btn-outline">
                  <CalendarPlus size={16} aria-hidden="true" />
                  Agregar a calendario (.ics)
                </a>
              )}
              {booking.canCancel && (
                <button
                  type="button"
                  onClick={() => { setConfirmCancel(v => !v); setShowReschedule(false) }}
                  className="btn btn-outline text-red-700 border-red-300 hover:bg-red-50 hover:border-red-400"
                >
                  Cancelar reserva
                </button>
              )}
            </div>
          )}

          {/* Aviso de política 24 h si ya está dentro de la ventana */}
          {!isCancelled && !booking.canReschedule && (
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
                Al cancelar, el horario quedará liberado inmediatamente y se notificará a tu psicólogo.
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

          {/* Panel interactivo de reagendamiento */}
          {showReschedule && booking.canReschedule && (
            <div className="rounded-2xl border-2 border-[#0D8E96]/40 bg-white p-5 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-surface-fg">Elige una nueva fecha y hora</h2>
                <p className="text-xs sm:text-sm text-surface-muted">
                  Tu pago ya confirmado se mantiene válido para el nuevo horario que elijas con {booking.psicologoNombre}.
                </p>
              </div>
              <SlotPicker
                psicologoUid={booking.psicologoUid}
                servicio={booking.servicio}
                value={selectedNewIso}
                onChange={setSelectedNewIso}
              />
              {selectedNewIso && (
                <div className="rounded-xl bg-[#DFF5F6] border border-[#13B0B9]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-surface-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-[#0D8E96]" aria-hidden="true" />
              Enlace privado único · No compartas esta URL con terceros
            </span>
            <Link to="/psicologos" className="font-bold text-[#0B7C84] hover:underline">
              Ver otros psicólogos
            </Link>
          </div>
        </div>
      </div>

      {/* Borrador DTE 41 */}
      {draft && (
        <section className="card p-6 space-y-4 border-amber-300">
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-amber-950">
            <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm">
              <div className="font-extrabold tracking-wide uppercase">
                {draft.watermark || 'BORRADOR — SIN VALIDEZ TRIBUTARIA'}
              </div>
              <p className="text-amber-900 mt-0.5">
                Previsualización de Boleta Exenta (DTE 41) en modo pruebas sin consumo de folios.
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
                disabled={busyAction === 'pdf'}
                onClick={handleDownloadPdf}
                className="btn btn-outline text-xs py-1.5 min-h-[36px]"
              >
                <Download size={14} aria-hidden="true" />
                {busyAction === 'pdf' ? 'Descargando…' : 'Descargar PDF borrador'}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
