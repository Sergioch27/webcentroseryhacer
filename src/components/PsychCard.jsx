import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Video, Building2, Clock, CalendarCheck, ChevronRight } from 'lucide-react'
import ReviewStars from './ReviewStars'
import { toPeso } from '../lib/dates'

function getInitials(name = ''){
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'PS'
}

export default function PsychCard({ p }){
  const [imgError, setImgError] = useState(false)
  const modalidades = Array.isArray(p.modalidades) ? p.modalidades : []
  const especialidades = Array.isArray(p.especialidades) ? p.especialidades : []
  const minDuracion = Array.isArray(p.duraciones) && p.duraciones.length
    ? Math.min(...p.duraciones.map(d => Number(d.minutos) || 50))
    : 50
  const minPrecio = Array.isArray(p.duraciones) && p.duraciones.length
    ? Math.min(...p.duraciones.map(d => Number(d.precio ?? p.precio_base ?? 0)).filter(n => n > 0))
    : Number(p.precio_base || 0)
  const precioMostrar = Number.isFinite(minPrecio) && minPrecio > 0 ? minPrecio : Number(p.precio_base || 0)

  return (
    <article className="card p-5 flex flex-col justify-between gap-4 hover:border-brand/50 hover:shadow-md transition-all duration-200 group">
      <div className="space-y-4">
        {/* Cabecera profesional */}
        <div className="flex items-start gap-4">
          {p.fotoUrl && !imgError ? (
            <img
              src={p.fotoUrl}
              alt={p.nombre}
              onError={() => setImgError(true)}
              className="h-16 w-16 sm:h-[72px] sm:w-[72px] rounded-2xl object-cover ring-2 ring-brand/15 shrink-0 bg-slate-100"
              loading="lazy"
            />
          ) : (
            <div className="h-16 w-16 sm:h-[72px] sm:w-[72px] rounded-2xl bg-brand/10 text-[#0B7A81] font-bold text-lg flex items-center justify-center ring-2 ring-brand/15 shrink-0" aria-hidden="true">
              {getInitials(p.nombre)}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <Link to={`/psicologos/${p.id}`} className="focus-visible:outline-none focus-visible:underline">
              <h3 className="text-base sm:text-lg font-bold text-surface-fg group-hover:text-[#0E8C94] transition-colors leading-snug">
                {p.nombre}
              </h3>
            </Link>
            {p.enfoques?.length ? (
              <p className="text-xs sm:text-sm text-surface-muted truncate mt-0.5">
                {p.enfoques.join(' · ')}
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-surface-muted mt-0.5">Psicología Clínica</p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-surface-muted">
              {p.ratingCount > 0 ? (
                <ReviewStars value={p.ratingAvg || 0} count={p.ratingCount || 0} size="sm" />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 text-[#0B7A81] px-2 py-0.5 text-[11px] font-semibold">
                  Nuevo en el equipo
                </span>
              )}
              {p.comuna && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-accent shrink-0" aria-hidden="true" />
                  {p.comuna}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock size={13} className="text-brand shrink-0" aria-hidden="true" />
                {minDuracion} min
              </span>
            </div>
          </div>
        </div>

        {/* Modalidades */}
        <div className="flex flex-wrap gap-2">
          {modalidades.includes('presencial') && (
            <span className="badge">
              <Building2 size={12} aria-hidden="true" />
              Presencial
            </span>
          )}
          {modalidades.includes('online') && (
            <span className="badge-secondary">
              <Video size={12} aria-hidden="true" />
              Online
            </span>
          )}
        </div>

        {/* Extracto de bio */}
        {p.bio && (
          <p className="text-sm text-surface-muted line-clamp-2 leading-relaxed">
            {p.bio}
          </p>
        )}

        {/* Especialidades */}
        {especialidades.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {especialidades.slice(0, 4).map(s => (
              <span key={s} className="badge-neutral capitalize">{s}</span>
            ))}
            {especialidades.length > 4 && (
              <span className="badge-neutral">+{especialidades.length - 4} más</span>
            )}
          </div>
        )}
      </div>

      {/* Footer con precio y acciones */}
      <div className="pt-4 border-t border-surface-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs text-surface-muted block">Valor consulta</span>
          <span className="text-lg font-bold text-surface-fg">
            {precioMostrar > 0 ? toPeso(precioMostrar) : 'Consultar'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/psicologos/${p.id}`} className="btn btn-outline flex-1 sm:flex-initial text-xs sm:text-sm px-3.5">
            <span>Ver perfil</span>
            <ChevronRight size={15} aria-hidden="true" />
          </Link>
          <Link to={`/reservar/${p.id}`} className="btn btn-brand flex-1 sm:flex-initial text-xs sm:text-sm px-4">
            <CalendarCheck size={15} aria-hidden="true" />
            <span>Reservar</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
