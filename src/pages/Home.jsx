import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  Clock,
  ShieldCheck,
  Video,
  Building2,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import PsychCard from '../components/PsychCard'
import SeoHead, { buildAbsoluteUrl } from '../components/SeoHead'
import { usePsychologists } from '../hooks/usePsychologists'
import heroBannerDesktop from '../assets/hero-banner-1600.jpg'
import heroBannerMobile from '../assets/hero-banner-800.jpg'

function CardSkeleton(){
  return (
    <div className="card p-5 space-y-4 animate-pulse" aria-hidden="true">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-2xl bg-slate-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
          <div className="h-3 bg-slate-100 rounded w-1/2" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-6 w-20 rounded-full bg-slate-100" />
        <div className="h-6 w-20 rounded-full bg-slate-100" />
      </div>
      <div className="h-10 bg-slate-100 rounded-xl" />
    </div>
  )
}

export default function Home(){
  const { data: psicologos, isLoading, error, refetch } = usePsychologists({ orden: 'rating' })
  const featured = (psicologos || []).slice(0, 3)

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'MedicalClinic',
      '@id': `${buildAbsoluteUrl('/')}#organization`,
      name: 'Centro Ser y Hacer',
      legalName: 'Servicios de Psicología Ser y Hacer Ltda.',
      url: buildAbsoluteUrl('/'),
      logo: buildAbsoluteUrl('/logo-centro-ser-y-hacer.png'),
      medicalSpecialty: 'Psychology',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Guardia Vieja 255, Of. 1005',
        addressLocality: 'Providencia',
        addressRegion: 'Región Metropolitana',
        addressCountry: 'CL',
      },
      areaServed: [
        { '@type': 'City', name: 'Providencia' },
        { '@type': 'City', name: 'Santiago' },
        { '@type': 'Country', name: 'Chile' },
      ],
      knowsAbout: [
        'Psicología Clínica',
        'Psicoterapia Adultos',
        'Ansiedad y Estrés',
        'Depresión',
        'Terapia de Pareja',
        'Psicología Infanto-Juvenil',
        'Terapia Psicológica Online',
        'Atención Psicológica FONASA e Isapre',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Centro Ser y Hacer',
      url: buildAbsoluteUrl('/'),
      inLanguage: 'es-CL',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${buildAbsoluteUrl('/psicologos')}?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ]

  return (
    <div>
      <SeoHead
        title="Centro Ser y Hacer | Psicólogos en Providencia y Atención Psicológica Online en Chile"
        description="Psicólogos clínicos en Providencia, Santiago y terapia psicológica online en todo Chile. Especialistas en ansiedad, depresión, pareja y adultos. Convenio FONASA e Isapre."
        keywords={[
          'psicólogos en Providencia',
          'psicólogo Santiago',
          'psicólogo online Chile',
          'terapia psicológica online',
          'centro psicológico Providencia',
          'psicólogo FONASA',
          'reembolso Isapre psicología',
          'terapia de pareja Santiago',
          'psicólogo ansiedad y depresión',
          'Centro Ser y Hacer',
        ]}
        canonicalPath="/"
        jsonLd={jsonLd}
      />
      {/* Hero banner responsive: art-directed para móvil, tablet, laptop y pantallas ultra-anchas */}
      <section className="relative overflow-hidden border-b border-slate-300/80 bg-gradient-to-r from-[#CBECEF] via-[#F7F2E9] to-[#EAE0F8]">
        {/* MÓVIL (< md): ilustración optimizada 800px sin recortar los perfiles */}
        <div className="md:hidden relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-[#F7F2E9]">
          <img
            src={heroBannerMobile}
            alt="Ilustración Centro Ser y Hacer: dos perfiles conectados por una espiral"
            width={800}
            height={533}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center select-none pointer-events-none"
            loading="eager"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#EEF4F7] via-[#EEF4F7]/55 to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* TABLET / DESKTOP (>= md): ilustración optimizada 1600px con tope 1680px */}
        <div className="hidden md:block pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="relative h-full w-full max-w-[1680px] mx-auto">
            <img
              src={heroBannerDesktop}
              alt=""
              width={1600}
              height={1067}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center select-none"
              loading="eager"
            />
            {/* Fundido lateral sutil en pantallas >1680px */}
            <div className="hidden 2xl:block absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#CBECEF] to-transparent" />
            <div className="hidden 2xl:block absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-[#EAE0F8] to-transparent" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-white/30 to-white/75" />
        </div>

        <div className="container relative z-10 -mt-7 sm:-mt-10 pb-8 md:mt-0 md:py-10 lg:py-14 xl:py-16 md:min-h-[470px] lg:min-h-[540px] xl:min-h-[600px] flex flex-col justify-between">
          <div className="max-w-xl lg:max-w-2xl mx-auto text-center rounded-2xl sm:rounded-3xl bg-white/88 md:bg-white/74 backdrop-blur-md border border-white/85 shadow-xl px-5 py-6 sm:px-8 sm:py-7 lg:px-10 lg:py-8 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-brand/25 text-[#0B7A81] px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-semibold shadow-sm">
              <ShieldCheck size={14} className="text-brand shrink-0" aria-hidden="true" />
              <span>Agenda clínica en línea · Confirmación inmediata</span>
            </div>

            <h1 className="text-[25px] sm:text-3xl md:text-[32px] lg:text-[38px] xl:text-[42px] font-extrabold tracking-tight text-surface-fg leading-[1.15]">
              Encuentra al profesional que mejor se adapte a tus necesidades.
            </h1>

            <p className="text-sm sm:text-[15px] lg:text-base text-slate-700 max-w-xl mx-auto leading-relaxed">
              Agenda tu sesión psicológica <strong className="font-semibold text-surface-fg">presencial u online</strong> de manera fácil, rápida y segura.
            </p>

            <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5 text-xs sm:text-[13px] text-surface-fg pt-0.5">
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-2.5 sm:px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Building2 size={14} className="text-brand shrink-0" aria-hidden="true" />
                Boxes en Providencia
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-2.5 sm:px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Video size={14} className="text-secondary shrink-0" aria-hidden="true" />
                Sesiones online seguras
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-2.5 sm:px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Clock size={14} className="text-accent shrink-0" aria-hidden="true" />
                Sin llamadas ni esperas
              </span>
            </div>
          </div>

          {/* Buscador integrado */}
          <div className="mt-5 sm:mt-6 lg:mt-8 max-w-5xl w-full mx-auto card p-3.5 sm:p-5 bg-white/95 backdrop-blur-sm shadow-xl border-brand/20">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Profesionales destacados */}
      <section className="container py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0E8C94]">Equipo clínico</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-surface-fg mt-1">
              Psicólogos disponibles
            </h2>
          </div>
          <Link to="/psicologos" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E8C94] hover:underline">
            <span>Ver directorio completo</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : error ? (
          <div role="alert" className="card p-5 border-red-200 bg-red-50 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>No se pudo cargar el directorio de profesionales: {error.message || 'Error de conexión'}</div>
            <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.length === 0 ? (
              <div className="card p-8 col-span-full text-center text-sm text-surface-muted">
                Pronto verás aquí a los profesionales con agenda disponible.
              </div>
            ) : (
              featured.map(p => <PsychCard key={p.id} p={p} />)
            )}
          </div>
        )}
      </section>

      {/* Cómo funciona en 3 pasos */}
      <section className="bg-white/75 backdrop-blur-sm border-y border-slate-300/80">
        <div className="container py-14">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-[#552691]">Proceso simple</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-surface-fg mt-1">¿Cómo reservar tu consulta?</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '1',
                color: 'bg-[#DFF5F6] text-[#07595F] border border-[#13B0B9]/35',
                title: 'Elige tu psicólogo',
                desc: 'Revisa su enfoque terapéutico, especialidades, modalidad (presencial u online) y valor por sesión.'
              },
              {
                step: '2',
                color: 'bg-[#EFE6FB] text-[#552691] border border-[#A168DE]/35',
                title: 'Selecciona día y hora',
                desc: 'Consulta los bloques horarios reales disponibles para las próximas semanas en un calendario claro.'
              },
              {
                step: '3',
                color: 'bg-[#FBEAD8] text-[#854614] border border-[#E0A067]/45',
                title: 'Confirma tu reserva',
                desc: 'Completa tus datos de contacto, realiza el pago seguro y recibe tu comprobante por correo.'
              }
            ].map(item => (
              <div key={item.step} className="card p-6 bg-white space-y-3">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl font-bold text-sm ${item.color}`}>
                  {item.step}
                </span>
                <h3 className="text-base font-bold text-surface-fg">{item.title}</h3>
                <p className="text-sm text-surface-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="container py-14">
        <div className="flex items-center gap-2 mb-6">
          <HelpCircle size={20} className="text-brand" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-surface-fg">Preguntas frecuentes</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5 text-sm">
          <div className="card p-5 space-y-2">
            <div className="font-bold text-surface-fg flex items-center gap-2">
              <CheckCircle2 size={16} className="text-brand shrink-0" aria-hidden="true" />
              ¿Es presencial u online?
            </div>
            <p className="text-surface-muted leading-relaxed">
              Contamos con ambas modalidades. Al elegir tu profesional podrás alternar entre atención presencial en box o videollamada online.
            </p>
          </div>
          <div className="card p-5 space-y-2">
            <div className="font-bold text-surface-fg flex items-center gap-2">
              <CheckCircle2 size={16} className="text-secondary shrink-0" aria-hidden="true" />
              ¿Qué necesito para confirmar?
            </div>
            <p className="text-surface-muted leading-relaxed">
              Solo tu nombre, correo electrónico y teléfono de contacto. Te enviaremos la confirmación inmediata con todos los detalles de tu cita.
            </p>
          </div>
          <div className="card p-5 space-y-2">
            <div className="font-bold text-surface-fg flex items-center gap-2">
              <CheckCircle2 size={16} className="text-accent shrink-0" aria-hidden="true" />
              ¿Cómo funciona la cancelación?
            </div>
            <p className="text-surface-muted leading-relaxed">
              Si necesitas cancelar o reprogramar, coordínalo directamente con tu psicólogo con al menos 24 horas de anticipación.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
