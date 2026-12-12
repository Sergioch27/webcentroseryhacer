import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Video, Building2, Clock, CalendarCheck, ChevronRight, GraduationCap, PlayCircle } from 'lucide-react'
import ReviewStars from './ReviewStars'
import CompactThreeDayCalendar from './CompactThreeDayCalendar'
import { toPeso } from '../lib/dates'
import { getPsychologistPath } from '../lib/slugs'

function getInitials(name = ''){
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'PS'
}

export default function PsychCard({ p, variant = 'vertical' }){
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

  const infoContent = (
    <div className="flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3.5">
        <div className="flex items-start gap-4">
          {p.fotoUrl && !imgError ? (
            <img
              src={p.fotoUrl}
              alt={p.nombre}
              onError={() => setImgError(true)}
              className="h-16 w-16 sm:h-[76px] sm:w-[76px] rounded-2xl object-cover ring-2 ring-brand/15 shrink-0 bg-slate-100"
              loading="lazy"
            />
          ) : (
            <div className="h-16 w-16 sm:h-[76px] sm:w-[76px] rounded-2xl bg-brand/10 text-[#0B7A81] font-bold text-lg flex items-center justify-center ring-2 ring-brand/15 shrink-0" aria-hidden="true">
              {getInitials(p.nombre)}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <Link to={getPsychologistPath(p)} className="focus-visible:outline-none focus-visible:underline">
              <h3 className="font-display text-lg sm:text-xl font-bold text-surface-fg group-hover:text-[#0E8C94] transition-colors leading-snug">
                {p.nombre}
              </h3>
            </Link>
            {(p.titulo || p.enfoques?.length) ? (
              <p className="text-xs sm:text-sm text-surface-muted truncate mt-0.5">
                {p.titulo || p.enfoques.join(' · ')}
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-surface-muted mt-0.5">Psicología Clínica</p>
            )}
            {p.formacion && (
              <p className="text-xs text-surface-muted flex items-center gap-1 mt-0.5 truncate">
                <GraduationCap size={13} className="text-secondary shrink-0" aria-hidden="true" />
                {p.formacion}
              </p>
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
              {p.experiencia && <span>· {p.experiencia}</span>}
              {p.presentationVideo?.hasVideo && (
                <Link
                  to={getPsychologistPath(p)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFE6FB] text-[#552691] border border-[#A168DE]/35 px-2 py-0.5 text-[11px] font-bold hover:bg-[#A168DE] hover:text-white transition"
                >
                  <PlayCircle size={12} aria-hidden="true" />
                  <span>Vídeo</span>
                </Link>
              )}
            </div>
          </div>
        </div>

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

        {p.bio && (
          <p className="text-sm text-surface-muted line-clamp-2 leading-relaxed">
            {p.bio}
          </p>
        )}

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

      <div className="pt-4 border-t border-surface-border/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs text-surface-muted block">Valor consulta</span>
          <span className="text-lg font-bold text-surface-fg">
            {precioMostrar > 0 ? toPeso(precioMostrar) : 'Consultar'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link to={getPsychologistPath(p)} className="btn btn-outline text-xs sm:text-sm px-3.5">
            <span>Ver perfil</span>
            <ChevronRight size={15} aria-hidden="true" />
          </Link>
          {variant !== 'horizontal' && (
            <Link to={`/reservar/${p.id}`} className="btn btn-brand text-xs sm:text-sm px-4">
              <CalendarCheck size={15} aria-hidden="true" />
              <span>Reservar</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )

  if (variant === 'horizontal') {
    return (
      <article className="card overflow-hidden hover:border-[#0D8E96] hover:shadow-lg transition-all duration-200 group">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-5 sm:p-6 grid lg:grid-cols-[1.15fr_0.85fr] gap-6">
          <div>{infoContent}</div>
          <div className="pt-5 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-slate-300/80">
            <CompactThreeDayCalendar psicologo={p} />
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="card overflow-hidden flex flex-col justify-between hover:border-[#0D8E96] hover:shadow-lg transition-all duration-200 group">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        {infoContent}
      </div>
    </article>
  )
}
