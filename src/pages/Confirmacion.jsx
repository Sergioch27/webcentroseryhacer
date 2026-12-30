import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  CheckCircle2,
  CalendarPlus,
  Building2,
  Video,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Clock,
} from 'lucide-react'
import { Api } from '../lib/api'
import { icsFromBooking, formatDate, formatTime, toPeso } from '../lib/dates'
import TariffBreakdown from '../components/TariffBreakdown'

export default function Confirmacion(){
  const { reservaId } = useParams()
  const [reserva, setReserva] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Api.getBooking(reservaId)
      .then(setReserva)
      .catch(e => setError(e.message || 'No se pudo cargar la confirmación.'))
  }, [reservaId])

  if (error) {
    return (
      <div className="container py-14">
        <div role="alert" className="card p-6 max-w-xl mx-auto text-center space-y-4 border-red-200 bg-red-50">
          <div className="text-red-800 text-sm font-medium">{error}</div>
          <Link to="/psicologos" className="btn btn-outline">Volver al directorio</Link>
        </div>
      </div>
    )
  }

  if (!reserva) {
    return <div className="container py-14 text-center text-sm text-surface-muted">Cargando confirmación…</div>
  }

  if (reserva.status !== 'confirmed' && reserva.bookingStatus !== 'confirmada') {
    return (
      <div className="container py-14">
        <div className="card p-6 max-w-xl mx-auto text-center space-y-3">
          <h1 className="text-2xl font-bold text-surface-fg">Reserva en proceso</h1>
          <p className="text-sm text-surface-muted">
            La reserva aún no está confirmada. Estado actual: <strong className="text-surface-fg">{reserva.bookingStatus || reserva.status}</strong>
          </p>
          <Link to={`/pago/resultado?ref=${encodeURIComponent(reservaId)}`} className="btn btn-brand">
            Verificar estado del pago
          </Link>
        </div>
      </div>
    )
  }

  const desc = `Reserva con ${reserva.psicologoNombre || 'Centro Ser y Hacer'}` + (reserva.meetingUrl ? `\nEnlace Zoom: ${reserva.meetingUrl}` : '')
  const loc = reserva.servicio?.modalidad === 'presencial'
    ? (reserva.ubicacion || reserva.comuna || 'Consulta presencial Centro Ser y Hacer')
    : (reserva.meetingUrl ? 'Zoom' : 'Online')
  const ics = icsFromBooking({
    title: `Consulta psicológica · ${reserva.psicologoNombre || 'Centro Ser y Hacer'}`,
    description: desc,
    location: loc,
    inicioIso: reserva.inicioIso,
    finIso: reserva.finIso,
  })
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const icsUrl = URL.createObjectURL(blob)
  const draft = reserva.dteDraft || null

  return (
    <div className="container py-10 sm:py-14 space-y-6 max-w-3xl">
      {/* Tarjeta principal de confirmación */}
      <div className="card p-6 sm:p-8 space-y-6 border-emerald-200/80">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={26} aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Pago aprobado y hora confirmada</span>
            <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg mt-0.5">¡Tu reserva está confirmada!</h1>
            <p className="text-sm text-surface-muted mt-1">
              Guarda este comprobante. Tu psicólogo ya fue notificado de la sesión.
            </p>
          </div>
        </div>

        <dl className="grid sm:grid-cols-2 gap-4 rounded-2xl bg-[#F7FAFA] border border-surface-border/80 p-5 text-sm">
          <div>
            <dt className="text-xs text-surface-muted">Código de reserva</dt>
            <dd className="font-mono font-bold text-surface-fg mt-0.5">{reserva.orderId || reserva.id || reservaId}</dd>
          </div>
          {reserva.psicologoNombre && (
            <div>
              <dt className="text-xs text-surface-muted">Profesional</dt>
              <dd className="font-bold text-surface-fg mt-0.5">{reserva.psicologoNombre}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-surface-muted flex items-center gap-1">
              <Clock size={12} className="text-brand" aria-hidden="true" />
              Fecha y hora (America/Santiago)
            </dt>
            <dd className="font-bold text-surface-fg capitalize mt-0.5">
              {formatDate(reserva.inicioIso)} · {formatTime(reserva.inicioIso)}
              {reserva.finIso ? ` – ${formatTime(reserva.finIso)}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-surface-muted">Modalidad y duración</dt>
            <dd className="font-bold text-surface-fg capitalize mt-0.5 inline-flex items-center gap-1.5">
              {reserva.servicio?.modalidad === 'presencial'
                ? <Building2 size={14} className="text-brand" aria-hidden="true" />
                : <Video size={14} className="text-secondary" aria-hidden="true" />}
              {reserva.servicio?.modalidad} · {reserva.servicio?.duracionMin} min
            </dd>
          </div>
          {reserva.tariffSummary?.adjustment > 0 && reserva.tipoPago !== 'fonasa' ? (
            <div className="sm:col-span-2 rounded-xl bg-white border border-surface-border p-3.5">
              <TariffBreakdown
                quote={reserva.tariffSummary}
                compact
                totalLabelOverride="Total pagado"
              />
            </div>
          ) : reserva.monto > 0 ? (
            <div>
              <dt className="text-xs text-surface-muted">Monto pagado</dt>
              <dd className="font-extrabold text-surface-fg mt-0.5">{toPeso(reserva.monto)}</dd>
            </div>
          ) : null}
          {reserva.payment?.authorizationCode && (
            <div>
              <dt className="text-xs text-surface-muted">Código autorización Webpay</dt>
              <dd className="font-mono font-semibold text-surface-fg mt-0.5">
                {reserva.payment.authorizationCode}
                {reserva.payment.modo === 'INTEGRACION' ? ' (Ambiente de pruebas)' : ''}
              </dd>
            </div>
          )}
          {reserva.meetingUrl && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-surface-muted">Enlace de videollamada</dt>
              <dd className="mt-0.5">
                <a className="font-semibold text-[#0E8C94] hover:underline" href={reserva.meetingUrl} target="_blank" rel="noreferrer">
                  Abrir sala de atención online
                </a>
              </dd>
            </div>
          )}
        </dl>

        <div className="flex flex-wrap gap-3">
          <Link to={`/gestionar/${encodeURIComponent(reservaId)}`} className="btn btn-brand">
            Gestionar o reagendar mi hora
          </Link>
          <a href={icsUrl} download={`reserva-${reserva.orderId || reservaId}.ics`} className="btn btn-outline">
            <CalendarPlus size={16} aria-hidden="true" />
            Agregar a mi calendario (.ics)
          </a>
          <Link to="/psicologos" className="btn btn-outline">
            Volver al directorio
          </Link>
        </div>

        <div className="rounded-xl bg-[#FAFDFD] border border-surface-border p-4 text-xs sm:text-sm text-surface-muted flex items-start gap-2.5">
          <ShieldCheck size={17} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            ¿Necesitas reprogramar o cancelar tu sesión? Coordínalo directamente con tu psicólogo con al menos 24 horas de anticipación.
          </span>
        </div>
      </div>

      {/* Previsualización de Documento Tributario DTE 41 en MODO BORRADOR */}
      {draft && (
        <section className="card p-6 space-y-4 border-amber-300/80 bg-white">
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-amber-950">
            <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm">
              <div className="font-extrabold tracking-wide uppercase">
                {draft.watermark || 'BORRADOR — SIN VALIDEZ TRIBUTARIA'}
              </div>
              <p className="text-amber-900 mt-0.5">
                Vista previa interna de Boleta Exenta (DTE 41) en modo de pruebas sin consumo de folios ni envío al SII. No constituye un documento tributario oficial.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-surface-border">
            <div className="flex items-center gap-2 font-bold text-surface-fg">
              <FileText size={18} className="text-secondary" aria-hidden="true" />
              <span>{draft.tipoNombre || 'Boleta No Afecta o Exenta Electrónica'} (DTE {draft.tipoDte})</span>
            </div>
            <span className="badge-neutral font-mono text-xs">Ref: {draft.externalId} · Sin folio</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs text-surface-muted block">Receptor</span>
              <strong className="text-surface-fg">{draft.receptor?.razonSocial || 'Paciente'}</strong>
            </div>
            <div>
              <span className="text-xs text-surface-muted block">Prestación</span>
              <strong className="text-surface-fg">{draft.items?.[0]?.nombre || 'Atención psicológica clínica'}</strong>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-surface-border p-4 text-sm space-y-1.5">
            <div className="flex justify-between text-surface-muted">
              <span>Monto afecto / IVA (0%)</span>
              <span>{toPeso(0)}</span>
            </div>
            <div className="flex justify-between text-surface-muted">
              <span>Monto exento (DTE 41)</span>
              <span className="font-semibold text-surface-fg">{toPeso(draft.totales?.montoExento || reserva.monto)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-surface-border font-extrabold text-surface-fg">
              <span>Total borrador</span>
              <span>{toPeso(draft.totales?.totalFinal || reserva.monto)}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
