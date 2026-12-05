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
import { usePsychologists } from '../hooks/usePsychologists'
import heroBannerImg from '../assets/Dos perfiles, una espiral.png'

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

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: 'Centro Ser y Hacer',
    url: '/',
    medicalSpecialty: 'Psychology',
    department: featured.map(p => ({ '@type':'Physician', name: p.nombre }))
  }

  return (
    <div>
      {/* Hero banner con ilustración "Dos perfiles, una espiral" e identidad Ser y Hacer */}
      <section className="relative overflow-hidden border-b border-slate-300/80 min-h-[480px] sm:min-h-[540px] flex items-center">
        <img
          src={heroBannerImg}
          alt="Ilustración Centro Ser y Hacer: dos perfiles conectados por una espiral"
          className="absolute inset-0 h-full w-full object-cover object-center select-none pointer-events-none"
          loading="eager"
        />
        {/* Velo sutil que deja ver ambos perfiles y la espiral asegurando contraste WCAG */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-white/45 to-white/80"
          aria-hidden="true"
        />

        <div className="container relative z-10 py-10 md:py-14">
          <div className="max-w-3xl mx-auto text-center rounded-3xl bg-white/75 backdrop-blur-md border border-white/80 shadow-xl px-6 py-7 sm:px-10 sm:py-9 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-brand/25 text-[#0B7A81] px-3.5 py-1.5 text-xs font-semibold shadow-sm">
              <ShieldCheck size={15} className="text-brand" aria-hidden="true" />
              <span>Agenda clínica en línea · Confirmación inmediata</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-surface-fg leading-[1.15]">
              Encuentra a tu psicólogo y reserva tu hora en minutos
            </h1>

            <p className="text-base text-slate-700 max-w-2xl mx-auto leading-relaxed">
              Atención psicológica <strong className="font-semibold text-surface-fg">presencial en boxes cómodos</strong> y <strong className="font-semibold text-surface-fg">online por videollamada</strong>. Consulta disponibilidad real en horario de Chile (<span className="font-medium">America/Santiago</span>).
            </p>

            <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm text-surface-fg pt-1">
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Building2 size={15} className="text-brand" aria-hidden="true" />
                Boxes equipados en Providencia
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Video size={15} className="text-secondary" aria-hidden="true" />
                Sesiones online seguras
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-full border border-surface-border shadow-xs">
                <Clock size={15} className="text-accent" aria-hidden="true" />
                Sin llamadas ni esperas
              </span>
            </div>
          </div>

          {/* Buscador integrado */}
          <div className="mt-7 lg:mt-8 card p-4 sm:p-5 bg-white/95 backdrop-blur-sm shadow-xl border-brand/20">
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

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  )
}
