import { CalendarDays, Clock, Video, Building2, ShieldCheck, CheckCircle2, Loader2 } from 'lucide-react'
import { CHILE_TZ, formatDate, formatTime, addMinutes, getTimezoneLabel } from '../lib/dates'
import { useTimezoneStore } from '../lib/timezoneStore'
import TariffBreakdown from './TariffBreakdown'

function getInitials(name = ''){
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'PS'
}

export default function BookingSummary({
  psicologo,
  servicio,
  fechaHoraIso,
  isFonasa = false,
  tariffQuote = null,
  tariffLoading = false,
  tariffError = '',
  onRetryTariff = null,
}){
  const { displayTimezone } = useTimezoneStore()
  if (!psicologo) return null
  const fin = fechaHoraIso && servicio?.duracionMin
    ? addMinutes(fechaHoraIso, servicio.duracionMin)
    : null
  const isPresencial = servicio?.modalidad === 'presencial'
  const showChileRef = displayTimezone !== CHILE_TZ && fechaHoraIso && fin

  const fallbackPublicQuote = servicio?.precio
    ? {
        publicPrice: servicio.precio,
        finalPrice: servicio.precio,
        adjustment: 0,
        tariffType: 'PUBLICA',
        adjustmentLabel: null,
      }
    : null

  const displayQuote = tariffQuote || fallbackPublicQuote

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-bold text-surface-fg">Resumen de tu reserva</h4>
        {servicio && fechaHoraIso && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <CheckCircle2 size={12} aria-hidden="true" />
            Lista
          </span>
        )}
      </div>

      {/* Profesional */}
      <div className="flex items-center gap-3 pb-3 border-b border-surface-border/70">
        {psicologo.fotoUrl ? (
          <img
            src={psicologo.fotoUrl}
            alt={psicologo.nombre}
            className="h-12 w-12 rounded-xl object-cover ring-2 ring-brand/15 shrink-0"
          />
        ) : (
          <div className="h-12 w-12 rounded-xl bg-brand/10 text-[#0B7A81] font-bold text-sm flex items-center justify-center shrink-0">
            {getInitials(psicologo.nombre)}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-sm font-bold text-surface-fg truncate">{psicologo.nombre}</div>
          <div className="text-xs text-surface-muted truncate">
            {psicologo.enfoques?.join(' · ') || 'Psicología Clínica'}
          </div>
        </div>
      </div>

      {/* Detalle de servicio y fecha */}
      <dl className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-surface-muted flex items-center gap-1.5">
            {isPresencial ? <Building2 size={14} className="text-brand" aria-hidden="true" /> : <Video size={14} className="text-secondary" aria-hidden="true" />}
            Modalidad
          </dt>
          <dd className="font-semibold text-surface-fg capitalize">
            {servicio ? `${servicio.modalidad} (${servicio.duracionMin} min)` : <span className="text-slate-400 font-normal">Por elegir</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-surface-muted flex items-center gap-1.5">
            <CalendarDays size={14} className="text-brand" aria-hidden="true" />
            Fecha
          </dt>
          <dd className="font-semibold text-surface-fg capitalize">
            {fechaHoraIso ? formatDate(fechaHoraIso, displayTimezone) : <span className="text-slate-400 font-normal">Por elegir</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-surface-muted flex items-center gap-1.5">
            <Clock size={14} className="text-accent" aria-hidden="true" />
            Horario
          </dt>
          <dd className="font-semibold text-surface-fg text-right">
            {fechaHoraIso && fin ? (
              <>
                <div>{`${formatTime(fechaHoraIso, displayTimezone)} – ${formatTime(fin, displayTimezone)}`}</div>
                <div className="text-[11px] font-normal text-surface-muted">
                  {getTimezoneLabel(displayTimezone)}
                  {showChileRef ? ` · ${formatTime(fechaHoraIso, CHILE_TZ)} hora Chile` : ''}
                </div>
              </>
            ) : (
              <span className="text-slate-400 font-normal">Por elegir</span>
            )}
          </dd>
        </div>
      </dl>

      {/* Total / Medio de pago */}
      <div className="pt-3 border-t border-surface-border/70 space-y-2">
        {isFonasa ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-surface-muted">Medio de pago</span>
            <div className="text-right">
              <span className="inline-flex items-center rounded-full bg-[#EFE6FB] text-[#552691] border border-[#A168DE]/40 px-2.5 py-0.5 text-xs font-bold">
                Bono FONASA (MLE)
              </span>
              <div className="text-[11px] text-surface-muted mt-0.5">Valor según tu tramo en Mi Fonasa</div>
            </div>
          </div>
        ) : (
          <>
            <TariffBreakdown
              quote={displayQuote}
              errorMessage={tariffError}
              onRetry={onRetryTariff}
            />
            {tariffLoading && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-1.5 text-[11px] text-[#0B7A81]"
              >
                <Loader2 size={12} className="animate-spin shrink-0" aria-hidden="true" />
                <span>Verificando valor de tu consulta…</span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="rounded-xl bg-[#F0FAFB] border border-brand/20 px-3 py-2.5 text-xs text-[#0B7A81] flex items-start gap-2">
        <ShieldCheck size={15} className="shrink-0 mt-0.5 text-brand" aria-hidden="true" />
        <span>
          {isFonasa
            ? 'Sin cobro en Webpay. Tu hora se reservará al enviar tu bono FONASA adjunto.'
            : 'Pago seguro. Recibirás tu boleta electrónica reembolsable en Isapre y detalles de acceso por correo.'}
        </span>
      </div>
    </div>
  )
}
