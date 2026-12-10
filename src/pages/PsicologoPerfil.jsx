import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  Video,
  Building2,
  Clock,
  Globe,
  ShieldCheck,
  CalendarCheck,
  Sparkles,
  Info,
} from 'lucide-react'
import { usePsychologist } from '../hooks/usePsychologists'
import ReviewStars from '../components/ReviewStars'
import ScheduleGrid from '../components/ScheduleGrid'
import PsychologistReviews from '../components/PsychologistReviews'
import PsychologistVideoSection from '../components/PsychologistVideoSection'
import { toPeso } from '../lib/dates'
import { useBookingStore } from '../lib/store'
import { useTimezoneStore } from '../lib/timezoneStore'

function getInitials(name = ''){
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'PS'
}

export default function PsicologoPerfil(){
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: p, isLoading, error, refetch } = usePsychologist(id)
  const { setPsicologo, setServicio, setFechaHoraIso } = useBookingStore()
  const { isOutsideChile } = useTimezoneStore()
  const [imgError, setImgError] = useState(false)

  const servicios = useMemo(() => {
    const duraciones = Array.isArray(p?.duraciones) && p.duraciones.length
      ? p.duraciones
      : (p?.precio_base ? [{ minutos: 50, precio: p.precio_base }] : [])
    const modalidades = Array.isArray(p?.modalidades) && p.modalidades.length
      ? p.modalidades
      : ['online']
    return modalidades.flatMap(modalidad =>
      duraciones.map(d => ({
        duracionMin: Number(d.minutos),
        precio: Number(d.precio ?? p?.precio_base ?? 0),
        modalidad
      }))
    )
  }, [p])

  const [selectedService, setSelectedService] = useState(null)

  useEffect(() => {
    setImgError(false)
  }, [id])

  useEffect(() => {
    if (!servicios.length) {
      setSelectedService(null)
      return
    }
    setSelectedService(prev => {
      if (prev && servicios.some(s => s.modalidad === prev.modalidad && s.duracionMin === prev.duracionMin)) {
        return prev
      }
      if (isOutsideChile) {
        const onlineSrv = servicios.find(s => s.modalidad === 'online')
        if (onlineSrv) return onlineSrv
      }
      return servicios[0]
    })
  }, [servicios, isOutsideChile])

  if (isLoading) {
    return (
      <div className="container py-10 space-y-6 animate-pulse">
        <div className="h-4 w-32 bg-slate-200 rounded" />
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8">
          <div className="card p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-24 w-24 rounded-2xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-6 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
              </div>
            </div>
            <div className="h-32 bg-slate-100 rounded-xl" />
          </div>
          <div className="card p-6 h-80 bg-slate-100" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-10">
        <div role="alert" className="card p-5 border-red-200 bg-red-50 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>No se pudo cargar el perfil del profesional: {error.message || 'Error de conexión'}</div>
          <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
        </div>
      </div>
    )
  }

  if (!p) {
    return (
      <div className="container py-12 text-center space-y-3">
        <p className="text-lg font-bold text-surface-fg">Profesional no encontrado</p>
        <Link to="/psicologos" className="btn btn-outline">Volver al directorio</Link>
      </div>
    )
  }

  const activeService = selectedService || servicios[0] || {
    duracionMin: Number(p?.duraciones?.[0]?.minutos) || 50,
    precio: Number(p?.duraciones?.[0]?.precio ?? p?.precio_base ?? 0),
    modalidad: p?.modalidades?.[0] || 'online'
  }

  const handleChangeModality = (nextModality) => {
    const match =
      servicios.find(s => s.modalidad === nextModality && s.duracionMin === activeService.duracionMin) ||
      servicios.find(s => s.modalidad === nextModality)
    if (match) setSelectedService(match)
  }

  const handleSelectSlot = (slot) => {
    setPsicologo(p)
    setServicio(activeService)
    setFechaHoraIso(slot.start)
    navigate(`/reservar/${p.id}`)
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Physician',
    name: p.nombre,
    description: p.bio,
    medicalSpecialty: p.especialidades,
    areaServed: p.comuna,
  }

  return (
    <div className="container py-6 sm:py-10">
      <div className="mb-5">
        <Link to="/psicologos" className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-muted hover:text-[#0E8C94] transition-colors">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al directorio de psicólogos</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-7 items-start">
        {/* Columna izquierda: información clínica detallada */}
        <section className="space-y-6">
          {/* Tarjeta principal del profesional */}
          <div className="card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              {p.fotoUrl && !imgError ? (
                <img
                  src={p.fotoUrl}
                  alt={p.nombre}
                  onError={() => setImgError(true)}
                  className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover ring-4 ring-brand/10 shrink-0 bg-slate-100"
                />
              ) : (
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-brand/10 text-[#0B7A81] font-bold text-2xl flex items-center justify-center ring-4 ring-brand/10 shrink-0">
                  {getInitials(p.nombre)}
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B7A81] bg-brand/10 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Profesional Centro Ser y Hacer
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg leading-tight">
                  {p.nombre}
                </h1>
                {(p.titulo || p.formacion) && (
                  <p className="text-sm font-semibold text-[#0B7A81]">
                    {p.titulo || p.formacion}
                  </p>
                )}
                {p.enfoques?.length > 0 && (
                  <p className="text-sm font-medium text-surface-muted">
                    Enfoques: {p.enfoques.join(' · ')}
                  </p>
                )}
                <div className="pt-0.5">
                  <a href="#valoraciones" className="inline-flex items-center gap-2 hover:opacity-80 transition">
                    {p.ratingCount > 0 ? (
                      <ReviewStars value={p.ratingAvg || 0} count={p.ratingCount || 0} size="md" />
                    ) : (
                      <span className="text-xs font-semibold text-[#0E8C94] underline underline-offset-2">
                        Sé el primero en valorar su atención
                      </span>
                    )}
                  </a>
                </div>
                <div className="pt-1 flex flex-wrap gap-2">
                  {p.modalidades?.includes('presencial') && (
                    <span className="badge">
                      <Building2 size={12} aria-hidden="true" />
                      Presencial
                    </span>
                  )}
                  {p.modalidades?.includes('online') && (
                    <span className="badge-secondary">
                      <Video size={12} aria-hidden="true" />
                      Online
                    </span>
                  )}
                  {p.comuna && (
                    <span className="badge-neutral">
                      <MapPin size={12} className="text-accent" aria-hidden="true" />
                      {p.comuna}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Datos prácticos rápidos */}
            <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-surface-border/70 text-sm">
              <div className="rounded-xl bg-[#F7FAFA] p-3 border border-surface-border/60">
                <div className="text-xs text-surface-muted flex items-center gap-1">
                  <Clock size={13} className="text-brand" aria-hidden="true" />
                  Duración sesión
                </div>
                <div className="font-bold text-surface-fg mt-0.5">{activeService.duracionMin} minutos</div>
              </div>
              {p.ubicacion && (
                <div className="rounded-xl bg-[#F7FAFA] p-3 border border-surface-border/60">
                  <div className="text-xs text-surface-muted flex items-center gap-1">
                    <MapPin size={13} className="text-accent" aria-hidden="true" />
                    Ubicación
                  </div>
                  <div className="font-semibold text-surface-fg mt-0.5 leading-snug">{p.ubicacion}</div>
                </div>
              )}
              {p.idiomas?.length > 0 && (
                <div className="rounded-xl bg-[#F7FAFA] p-3 border border-surface-border/60">
                  <div className="text-xs text-surface-muted flex items-center gap-1">
                    <Globe size={13} className="text-secondary" aria-hidden="true" />
                    Idiomas
                  </div>
                  <div className="font-semibold text-surface-fg mt-0.5 capitalize">{p.idiomas.join(', ')}</div>
                </div>
              )}
            </div>
          </div>

          {/* Especialidades */}
          {p.especialidades?.length > 0 && (
            <div className="card p-6 space-y-3">
              <h2 className="text-lg font-bold text-surface-fg flex items-center gap-2">
                <Sparkles size={18} className="text-secondary" aria-hidden="true" />
                Especialidades y áreas de atención
              </h2>
              <div className="flex flex-wrap gap-2">
                {p.especialidades.map(s => (
                  <span key={s} className="badge-neutral capitalize text-xs sm:text-sm py-1 px-3">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Presentación personal */}
          {p.bio && (
            <div className="card p-6 space-y-3">
              <h2 className="text-lg font-bold text-surface-fg">Presentación personal</h2>
              <p className="text-sm sm:text-[15px] text-surface-muted leading-relaxed whitespace-pre-line">
                {p.bio}
              </p>
            </div>
          )}

          {/* Vídeo de presentación: Conoce a tu psicólogo */}
          <PsychologistVideoSection psicologo={p} />

          {/* Información adicional (formación / experiencia / población) */}
          {(p.formacion || p.experiencia || p.poblacion) && (
            <div className="card p-6 space-y-3">
              <h2 className="text-lg font-bold text-surface-fg">Formación y experiencia</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                {p.formacion && (
                  <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5">
                    <div className="text-xs font-bold uppercase tracking-wide text-surface-muted mb-1">Acreditación y formación</div>
                    <div className="text-surface-fg">{p.formacion}</div>
                  </div>
                )}
                {p.experiencia && (
                  <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5">
                    <div className="text-xs font-bold uppercase tracking-wide text-surface-muted mb-1">Experiencia clínica</div>
                    <div className="text-surface-fg">{p.experiencia}</div>
                  </div>
                )}
                {p.poblacion && (
                  <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5 sm:col-span-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-surface-muted mb-1">Población que atiende</div>
                    <div className="text-surface-fg">{Array.isArray(p.poblacion) ? p.poblacion.join(', ') : p.poblacion}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Valoraciones verificadas de pacientes */}
          <PsychologistReviews psicologo={p} />

          {/* Política de cancelación */}
          <div className="card p-5 bg-[#FAFDFD] flex items-start gap-3 text-sm">
            <Info size={18} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-bold text-surface-fg">Política de cancelación y reprogramación</div>
              <p className="text-surface-muted leading-relaxed">
                Si necesitas cancelar o reprogramar tu sesión, coordínalo directamente con tu psicólogo con al menos 24 horas de anticipación.
              </p>
            </div>
          </div>
        </section>

        {/* Columna derecha sticky: Widget interactivo de reserva */}
        <aside className="card overflow-hidden lg:sticky lg:top-24 border-[#0D8E96]/40 shadow-lg">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
          <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-surface-border/70">
            <div>
              <h2 className="text-lg font-bold text-surface-fg flex items-center gap-2">
                <CalendarCheck size={19} className="text-brand" aria-hidden="true" />
                Agenda tu consulta
              </h2>
              <p className="text-xs text-surface-muted mt-0.5">
                Elige modalidad y haz clic en un horario para continuar.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-surface-muted block">Valor</span>
              <span className="text-xl font-extrabold text-surface-fg">
                {activeService.precio > 0 ? toPeso(activeService.precio) : 'Consultar'}
              </span>
            </div>
          </div>

          {/* Selector de modalidad / servicio */}
          {servicios.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-surface-muted">
                1. Tipo de consulta
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {servicios.map(s => {
                  const key = `${s.modalidad}-${s.duracionMin}`
                  const isActive = activeService.modalidad === s.modalidad && activeService.duracionMin === s.duracionMin
                  const isPresencial = s.modalidad === 'presencial'
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedService(s)}
                      aria-pressed={isActive}
                      className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        isActive
                          ? 'border-brand bg-brand/10 ring-1 ring-brand/30'
                          : 'border-surface-border bg-white hover:border-brand/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isPresencial ? 'bg-brand/15 text-[#0B7A81]' : 'bg-secondary/15 text-[#6F3FB0]'
                        }`}>
                          {isPresencial ? <Building2 size={16} aria-hidden="true" /> : <Video size={16} aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-surface-fg capitalize">{s.modalidad}</div>
                          <div className="text-xs text-surface-muted">{s.duracionMin} min</div>
                        </div>
                      </div>
                      <div className="text-xs font-bold text-surface-fg shrink-0">{toPeso(s.precio)}</div>
                    </button>
                  )
                })}
                {['online', 'presencial']
                  .filter(m => !(p.modalidades || []).includes(m))
                  .map(disabledMod => (
                    <button
                      key={`disabled-${disabledMod}`}
                      type="button"
                      disabled
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-left opacity-60 cursor-not-allowed"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-8 w-8 rounded-lg bg-slate-200/80 text-slate-400 flex items-center justify-center shrink-0">
                          {disabledMod === 'presencial' ? <Building2 size={16} aria-hidden="true" /> : <Video size={16} aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-500 capitalize">{disabledMod}</div>
                          <div className="text-[11px] text-slate-400">No disponible</div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Selector semanal interactivo */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-surface-muted">
              2. Selecciona día y horario
            </div>
            <ScheduleGrid
              psicologoUid={p.uid}
              duration={activeService.duracionMin}
              modality={activeService.modalidad}
              availableModalities={p.modalidades || []}
              onChangeModality={handleChangeModality}
              onSelect={handleSelectSlot}
            />
          </div>

          <div className="pt-3 border-t border-surface-border/70">
            <Link to={`/reservar/${p.id}`} className="btn btn-outline w-full text-sm">
              Abrir calendario mensual completo
            </Link>
          </div>
          </div>
        </aside>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  )
}
