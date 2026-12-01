import { CalendarDays, Clock, Video, Building2, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { formatDate, formatTime, toPeso, addMinutes } from '../lib/dates'

function getInitials(name = ''){
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'PS'
}

export default function BookingSummary({ psicologo, servicio, fechaHoraIso }){
  if (!psicologo) return null
  const fin = fechaHoraIso && servicio?.duracionMin
    ? addMinutes(fechaHoraIso, servicio.duracionMin)
    : null
  const isPresencial = servicio?.modalidad === 'presencial'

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
            {fechaHoraIso ? formatDate(fechaHoraIso) : <span className="text-slate-400 font-normal">Por elegir</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-surface-muted flex items-center gap-1.5">
            <Clock size={14} className="text-accent" aria-hidden="true" />
            Horario
          </dt>
          <dd className="font-semibold text-surface-fg">
            {fechaHoraIso && fin
              ? `${formatTime(fechaHoraIso)} – ${formatTime(fin)}`
              : <span className="text-slate-400 font-normal">Por elegir</span>}
          </dd>
        </div>
      </dl>

      {/* Total */}
      <div className="pt-3 border-t border-surface-border/70 flex items-center justify-between">
        <span className="text-sm font-medium text-surface-muted">Total a pagar</span>
        <span className="text-xl font-extrabold text-surface-fg">
          {servicio?.precio ? toPeso(servicio.precio) : '—'}
        </span>
      </div>

      <div className="rounded-xl bg-[#F0FAFB] border border-brand/20 px-3 py-2.5 text-xs text-[#0B7A81] flex items-start gap-2">
        <ShieldCheck size={15} className="shrink-0 mt-0.5 text-brand" aria-hidden="true" />
        <span>Pago seguro. Recibirás tu comprobante y detalles de acceso por correo electrónico.</span>
      </div>
    </div>
  )
}
