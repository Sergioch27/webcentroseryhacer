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
  ChevronDown,
  ChevronUp,
  Share2,
  MessageCircle,
  Mail,
  Check,
} from 'lucide-react'
import { usePsychologist, usePsychologists } from '../hooks/usePsychologists'
import ReviewStars from '../components/ReviewStars'
import ScheduleGrid from '../components/ScheduleGrid'
import PsychologistReviews from '../components/PsychologistReviews'
import PsychologistVideoSection from '../components/PsychologistVideoSection'
import SeoHead, { buildAbsoluteUrl } from '../components/SeoHead'
import Breadcrumbs, { buildBreadcrumbJsonLd } from '../components/Breadcrumbs'
import { showToast } from '../components/Toast'
import { toPeso } from '../lib/dates'
import { getPsychologistPath, getPsychologistSlug } from '../lib/slugs'
import { useBookingStore } from '../lib/store'
import { useTimezoneStore } from '../lib/timezoneStore'

function getInitials(name = ''){
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'PS'
}

function buildWhatsappDigits(raw = ''){
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length < 8) return ''
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`
  if (digits.length === 8) return `569${digits}`
  return digits
}

export default function PsicologoPerfil(){
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: p, isLoading, error, refetch } = usePsychologist(id)
  const { data: allPsychologists = [] } = usePsychologists({})
  const { setPsicologo, setServicio, setFechaHoraIso } = useBookingStore()
  const { isOutsideChile } = useTimezoneStore()
  const [imgError, setImgError] = useState(false)
  const [bioExpanded, setBioExpanded] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)

  // Redirigir solo URLs antiguas (UID o slug sin prefijo) a la URL canónica con palabra clave
  const canonicalSlug = useMemo(() => (p ? getPsychologistSlug(p) : ''), [p])
  useEffect(() => {
    if (canonicalSlug && id && id !== canonicalSlug) {
      navigate(`/psicologos/${canonicalSlug}`, { replace: true })
    }
  }, [canonicalSlug, id, navigate])

  const relatedPsychologists = useMemo(() => {
    if (!p?.id || !Array.isArray(allPsychologists)) return []
    return allPsychologists
      .filter(other => other.id !== p.id && other.uid !== p.uid)
      .slice(0, 3)
  }, [allPsychologists, p?.id, p?.uid])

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
    setBioExpanded(false)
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

  const canonicalPath = `/psicologos/${canonicalSlug || p.id}`
  const canonicalUrl = buildAbsoluteUrl(canonicalPath)
  const roleLabel =
    String(p.titulo || '').toLowerCase().includes('psicóloga') ||
    String(p.titulo || '').toLowerCase().includes('psicologa')
      ? 'Psicóloga'
      : 'Psicólogo'
  const locationLabel = p.comuna ? ` en ${p.comuna}` : ' en Chile'
  const primarySpecialty = Array.isArray(p.especialidades) && p.especialidades.length ? p.especialidades[0] : ''
  const titleBase = primarySpecialty
    ? `${p.nombre} | ${roleLabel}${locationLabel} · ${primarySpecialty} – Centro Ser y Hacer`
    : `${p.nombre} | ${roleLabel}${locationLabel} – Centro Ser y Hacer`
  const seoTitle = titleBase.length <= 72 ? titleBase : `${p.nombre} | ${roleLabel}${locationLabel} – Centro Ser y Hacer`

  const modalidadesText =
    p.modalidades?.includes('presencial') && p.modalidades?.includes('online')
      ? 'atención presencial y online'
      : p.modalidades?.includes('presencial')
        ? 'atención presencial'
        : 'atención online'
  const espSnippet = p.especialidades?.length
    ? ` Especialidades: ${p.especialidades.slice(0, 3).join(', ')}.`
    : ''
  const bioSnippet = p.bio
    ? `${String(p.bio).replace(/\s+/g, ' ').trim().slice(0, 110)}`
    : ''
  const seoDescription = (
    bioSnippet
      ? `${p.nombre}, ${roleLabel.toLowerCase()} en Centro Ser y Hacer (${modalidadesText}). ${bioSnippet}`
      : `Conoce a ${p.nombre}, ${roleLabel.toLowerCase()}${locationLabel} en Centro Ser y Hacer.${espSnippet} Agenda ${modalidadesText}.`
  ).slice(0, 160)

  const seoKeywords = Array.from(
    new Set(
      [
        p.nombre,
        `${roleLabel.toLowerCase()} ${p.nombre}`,
        p.comuna ? `${roleLabel.toLowerCase()} en ${p.comuna}` : null,
        p.modalidades?.includes('online') ? `${roleLabel.toLowerCase()} online Chile` : null,
        p.modalidades?.includes('presencial') ? `${roleLabel.toLowerCase()} presencial ${p.comuna || 'Providencia'}` : null,
        ...(Array.isArray(p.especialidades) ? p.especialidades : []),
        ...(Array.isArray(p.enfoques) ? p.enfoques : []),
        ...(Array.isArray(p.poblacion) ? p.poblacion.map((pop) => `psicoterapia ${pop}`) : []),
        'Centro Ser y Hacer',
      ].filter(Boolean)
    )
  )

  const breadcrumbItems = [
    { label: 'Inicio', to: '/' },
    { label: 'Psicólogos', to: '/psicologos' },
    { label: p.nombre },
  ]

  const knowsAboutList = Array.from(
    new Set([
      ...(Array.isArray(p.especialidades) ? p.especialidades : []),
      ...(Array.isArray(p.enfoques) ? p.enfoques : []),
    ].filter(Boolean))
  )

  const personSchema = {
    '@type': 'Person',
    '@id': `${canonicalUrl}#person`,
    name: p.nombre,
    jobTitle: p.titulo || `${roleLabel} Clínico`,
    url: canonicalUrl,
    ...(p.fotoUrl ? { image: p.fotoUrl } : {}),
    ...(p.bio ? { description: String(p.bio).slice(0, 400) } : {}),
    ...(knowsAboutList.length ? { knowsAbout: knowsAboutList } : {}),
    worksFor: {
      '@type': 'MedicalClinic',
      name: 'Centro Ser y Hacer',
      url: buildAbsoluteUrl('/'),
    },
    areaServed: [
      ...(p.comuna ? [{ '@type': 'City', name: p.comuna }] : []),
      ...(p.modalidades?.includes('online') ? [{ '@type': 'Country', name: 'Chile' }] : []),
    ],
    ...(p.comuna
      ? {
          address: {
            '@type': 'PostalAddress',
            addressLocality: p.comuna,
            addressCountry: 'CL',
          },
        }
      : {}),
    ...(p.ratingCount > 0 && p.ratingAvg > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(p.ratingAvg),
            reviewCount: Number(p.ratingCount),
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  }

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonicalUrl,
    name: seoTitle,
    mainEntity: personSchema,
  }

  const videoSchema = p.presentationVideo?.hasVideo && p.presentationVideo?.videoUrl && p.presentationVideo?.thumbnailUrl
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: `Presentación profesional de ${p.nombre} – Centro Ser y Hacer`,
        description: seoDescription,
        thumbnailUrl: [p.presentationVideo.thumbnailUrl],
        contentUrl: p.presentationVideo.videoUrl,
        ...(p.presentationVideo.durationSec
          ? { duration: `PT${Math.max(1, Math.round(Number(p.presentationVideo.durationSec)))}S` }
          : {}),
        uploadDate: p.presentationVideo.version
          ? new Date(Number(p.presentationVideo.version)).toISOString()
          : new Date().toISOString(),
      }
    : null

  const jsonLdSchemas = [
    profilePageSchema,
    buildBreadcrumbJsonLd(breadcrumbItems),
    ...(videoSchema ? [videoSchema] : []),
  ]

  const handleShareProfile = async () => {
    const shareTitle = `${p.nombre} | Centro Ser y Hacer`
    const shareText = `Te comparto el perfil de ${p.nombre} en Centro Ser y Hacer`
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: canonicalUrl })
        return
      }
    } catch (err) {
      if (err?.name === 'AbortError') return
    }
    try {
      await navigator.clipboard?.writeText(canonicalUrl)
      setLinkCopied(true)
      showToast('Enlace del perfil copiado para compartir', 'success')
      setTimeout(() => setLinkCopied(false), 2500)
    } catch {
      showToast('No se pudo copiar el enlace automáticamente.', 'error')
    }
  }

  const contactWhatsappRaw = p.whatsappContacto || p.contactoWhatsapp || p.whatsapp || ''
  const contactWhatsappDigits = buildWhatsappDigits(contactWhatsappRaw)
  const contactEmail = String(p.emailContacto || p.contactoEmail || '').trim()
  const whatsappUrl = contactWhatsappDigits
    ? `https://wa.me/${contactWhatsappDigits}?text=${encodeURIComponent(
        `Hola ${p.nombre}, vi tu perfil en Centro Ser y Hacer y quisiera hacer una consulta antes de agendar.`
      )}`
    : ''
  const mailtoUrl = contactEmail
    ? `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(
        `Consulta desde Centro Ser y Hacer · ${p.nombre}`
      )}`
    : ''

  return (
    <div className="container py-6 sm:py-10">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        canonicalPath={canonicalPath}
        image={p.fotoUrl || undefined}
        type="profile"
        jsonLd={jsonLdSchemas}
      />

      <Breadcrumbs items={breadcrumbItems} />

      <div className="mb-5">
        <Link to="/psicologos" className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-muted hover:text-[#0E8C94] transition-colors">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al directorio de psicólogos</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-7 items-start">
        {/* 1. PRESENTACIÓN (Cabecera + Bio compacta con Ver más + Vídeo) */}
        <section className="space-y-6 lg:col-start-1">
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B7A81] bg-brand/10 px-2.5 py-0.5 rounded-full">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Profesional Centro Ser y Hacer
                  </div>
                  <button
                    type="button"
                    onClick={handleShareProfile}
                    aria-label={`Compartir perfil de ${p.nombre}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-surface-border bg-white px-3 py-1 text-xs font-bold text-surface-fg hover:border-brand hover:text-[#0B7A81] transition shadow-xs"
                  >
                    {linkCopied ? <Check size={13} className="text-emerald-600" aria-hidden="true" /> : <Share2 size={13} className="text-brand" aria-hidden="true" />}
                    <span>{linkCopied ? 'Enlace copiado' : 'Compartir'}</span>
                  </button>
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

            {/* Contacto directo con el profesional (WhatsApp / Correo si los habilitó en su perfil) */}
            {(whatsappUrl || mailtoUrl) && (
              <div className="pt-4 border-t border-surface-border/70 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-surface-muted">
                  ¿Tienes dudas antes de agendar? Contacta al profesional:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white px-3.5 py-2 text-xs font-bold shadow-xs transition"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                      <span>Hablar por WhatsApp</span>
                    </a>
                  )}
                  {mailtoUrl && (
                    <a
                      href={mailtoUrl}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white hover:border-brand hover:text-[#0B7A81] text-surface-fg px-3.5 py-2 text-xs font-bold transition"
                    >
                      <Mail size={15} className="text-brand" aria-hidden="true" />
                      <span>Escribir por correo</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Presentación personal compacta con "Ver más" (texto completo en DOM para SEO) */}
          {p.bio && (() => {
            const bioText = String(p.bio).trim()
            const isLongBio = bioText.length > 260 || (bioText.match(/\n/g) || []).length >= 3
            return (
              <div className="card p-6 space-y-3">
                <h2 className="text-lg font-bold text-surface-fg">Presentación personal</h2>
                <div className="relative">
                  <p
                    className={`text-sm sm:text-[15px] text-surface-muted leading-relaxed whitespace-pre-line transition-all ${
                      isLongBio && !bioExpanded ? 'max-h-[144px] overflow-hidden' : ''
                    }`}
                  >
                    {bioText}
                  </p>
                  {isLongBio && !bioExpanded && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white via-white/85 to-transparent"
                      aria-hidden="true"
                    />
                  )}
                </div>
                {isLongBio && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded(v => !v)}
                    aria-expanded={bioExpanded}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B7A81] hover:text-[#085F65] transition focus-visible:outline-none focus-visible:underline"
                  >
                    <span>{bioExpanded ? 'Ver menos' : 'Ver más'}</span>
                    {bioExpanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                  </button>
                )}
              </div>
            )
          })()}

          {/* Vídeo de presentación: Conoce a tu psicólogo */}
          <PsychologistVideoSection psicologo={p} />
        </section>

        {/* 2. RESERVA: Inmediatamente después de Presentación en móvil, y columna derecha sticky en desktop */}
        <aside id="reservar-hora" className="card overflow-hidden lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24 border-[#0D8E96]/40 shadow-lg scroll-mt-24">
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

        {/* 3. VALORACIONES y 4. LO DEMÁS */}
        <div className="space-y-6 lg:col-start-1">
          {/* 3. Valoraciones verificadas de pacientes (3 relevantes + Ver más) */}
          <PsychologistReviews psicologo={p} />

          {/* 4. Especialidades y áreas de atención */}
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

          {/* Enlaces internos a otros profesionales relacionados (evita páginas huérfanas) */}
          {relatedPsychologists.length > 0 && (
            <section className="card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-surface-fg">
                  Otros profesionales de Centro Ser y Hacer
                </h2>
                <Link to="/psicologos" className="text-xs font-bold text-[#0E8C94] hover:underline">
                  Ver todos →
                </Link>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {relatedPsychologists.map(other => (
                  <Link
                    key={other.id}
                    to={getPsychologistPath(other)}
                    className="rounded-xl border border-surface-border/80 bg-[#FAFDFD] p-3 hover:border-brand/50 transition flex items-center gap-3"
                  >
                    {other.fotoUrl ? (
                      <img
                        src={other.fotoUrl}
                        alt={other.nombre}
                        loading="lazy"
                        width={44}
                        height={44}
                        className="h-11 w-11 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-xl bg-brand/10 text-[#0B7A81] font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(other.nombre)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-surface-fg truncate">{other.nombre}</div>
                      <div className="text-[11px] text-surface-muted truncate">
                        {other.comuna || 'Atención online'}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
