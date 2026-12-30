import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  ChevronDown,
  HelpCircle,
  Download,
  CalendarCheck,
  ShieldCheck,
  FileText,
  CreditCard,
  Repeat,
  Clock,
  AlertTriangle,
  PhoneCall,
  ArrowRight,
  X,
} from 'lucide-react'
import SeoHead, { buildAbsoluteUrl } from '../components/SeoHead'
import Breadcrumbs, { buildBreadcrumbJsonLd } from '../components/Breadcrumbs'

const CATEGORIES = [
  { id: 'todas', label: 'Todas', icon: HelpCircle },
  { id: 'agendamiento', label: 'Agendamiento y Modalidades', icon: CalendarCheck },
  { id: 'fonasa', label: 'FONASA (Bono MLE)', icon: FileText },
  { id: 'pagos', label: 'Isapre, Webpay y Boletas', icon: CreditCard },
  { id: 'recurrentes', label: 'Sesiones Recurrentes', icon: Repeat },
  { id: 'cambios', label: 'Cambios y Cancelaciones', icon: Clock },
  { id: 'privacidad', label: 'Privacidad y Urgencias', icon: ShieldCheck },
]

const FAQ_ITEMS = [
  // 1. Agendamiento y Modalidades
  {
    id: 'como-reservar',
    category: 'agendamiento',
    question: '¿Cómo reservo una hora con un psicólogo paso a paso?',
    answer:
      'Ingresa al directorio de psicólogos, elige al profesional que mejor se adapte a tus necesidades y selecciona la modalidad (presencial u online) y un horario disponible. Luego elige tu previsión (Particular/Isapre o FONASA), completa tus datos (incluyendo tu RUT para boleta o bono) y confirma. Recibirás un correo inmediato con todos los detalles y tu enlace privado de gestión.',
  },
  {
    id: 'presencial-vs-online',
    category: 'agendamiento',
    question: '¿Cuál es la diferencia entre atención presencial en Providencia y atención online?',
    answer:
      'Ambas modalidades tienen la misma calidad clínica y duración (generalmente 50 o 60 minutos según el profesional). La atención presencial se realiza en nuestros boxes en Guardia Vieja 255, Oficina 1005, Providencia (Santiago). La atención online se realiza por videollamada segura desde cualquier lugar de Chile o el extranjero.',
  },
  {
    id: 'enlace-online',
    category: 'agendamiento',
    question: '¿Cómo recibo el enlace de mi sesión online y qué necesito para conectarme?',
    answer:
      'El enlace de videollamada se envía a tu correo electrónico en la confirmación y en el recordatorio previo a la sesión, y también queda disponible en tu página personal de gestión de reserva. Solo necesitas una conexión estable a internet, un dispositivo con cámara y micrófono, y un lugar tranquilo y privado.',
  },
  {
    id: 'fuera-de-chile',
    category: 'agendamiento',
    question: '¿Puedo atenderme online si vivo fuera de Chile?',
    answer:
      'Sí. Puedes agendar sesiones online con los profesionales que ofrecen modalidad remota desde cualquier país. La web detecta automáticamente tu zona horaria para mostrarte las horas equivalentes a tu reloj local, manteniendo como referencia oficial la hora de Chile (America/Santiago).',
  },
  {
    id: 'ninos-parejas',
    category: 'agendamiento',
    question: '¿Atienden a niños, adolescentes o terapia de pareja?',
    answer:
      'Sí, según la especialidad de cada psicólogo del equipo. En el directorio puedes filtrar por especialidad o revisar la sección de población atendida en cada ficha. Para la atención de menores de 18 años se requiere autorización y consentimiento informado de madre, padre o representante legal conforme a la normativa chilena.',
  },

  // 2. FONASA (Bono MLE)
  {
    id: 'atienden-fonasa',
    category: 'fonasa',
    question: '¿Atienden con FONASA? ¿Cómo sé si un psicólogo tiene horas FONASA?',
    answer:
      'Sí, atendemos por convenio FONASA en Modalidad Libre Elección (MLE) en los horarios y profesionales habilitados. Al entrar a reservar con un profesional, nuestra plataforma verifica automáticamente si tiene bloques FONASA disponibles en los próximos 30 días: si los tiene, podrás elegir la opción "FONASA (Bono MLE)"; si no tiene horas FONASA en ese momento, el sistema te lo indicará de inmediato para ahorrar tiempo.',
  },
  {
    id: 'comprar-bono-fonasa',
    category: 'fonasa',
    question: '¿Cómo compro mi Bono FONASA paso a paso en Mi Fonasa?',
    answer:
      'Ingresa a beneficiarios.fonasa.cl con tu ClaveÚnica, entra a "Comprar bono" → "Comprar bonos web", selecciona búsqueda "Por Rut Institución" e ingresa nuestro RUT institucional 77225631-0 (Servicios de Psicología Ser y Hacer Ltda.). Luego elige "CENTRO DE SALUD MENTAL SER Y HACER", selecciona tu prestación (la más común es 0902002 Psicoterapia Individual; también aceptamos 0902001 y 0902003), valoriza y paga tu copago. Descarga el bono o toma una captura donde se vea el N.º de folio.',
    extraType: 'fonasa-pdf',
  },
  {
    id: 'fonasa-no-webpay',
    category: 'fonasa',
    question: '¿Debo pagar en Webpay si reservo con Bono FONASA?',
    answer:
      'No. Cuando seleccionas "FONASA (Bono MLE)" el copago ya lo pagaste directamente en Mi Fonasa al comprar tu bono, por lo que en nuestra web no se realiza ningún cobro en Webpay. Solo debes ingresar el N.º de folio y adjuntar el archivo PDF o imagen de tu bono para resguardar tu hora.',
  },
  {
    id: 'despues-subir-bono',
    category: 'fonasa',
    question: '¿Qué pasa después de subir mi Bono FONASA en la web?',
    answer:
      'Tu horario queda inmediatamente bloqueado y resguardado para ti, y recibirás un correo de confirmación con el detalle de tu reserva y el folio ingresado. Luego, tu psicólogo valida y activa el bono en FONASA antes de la atención. Si hubiera algún problema de legibilidad o folio, te contactaremos oportunamente.',
  },

  // 3. Isapre, Particular, Pagos Webpay y Boletas (DTE 41)
  {
    id: 'medios-de-pago',
    category: 'pagos',
    question: '¿Qué medios de pago aceptan para consultas Particular o Isapre?',
    answer:
      'Aceptamos pagos seguros en línea a través de Transbank Webpay Plus con tarjetas de débito (Redcompra), crédito y prepago emitidas en Chile. Centro Ser y Hacer no almacena nunca los datos de tu tarjeta.',
  },
  {
    id: 'boleta-isapre',
    category: 'pagos',
    question: '¿Emiten boleta electrónica reembolsable en Isapre o seguro complementario?',
    answer:
      'Sí. Por cada consulta pagada de manera Particular o Isapre emitimos una Boleta Electrónica Exenta de IVA (DTE 41) autorizada por el Servicio de Impuestos Internos (SII) y la enviamos a tu correo electrónico. Con esa boleta puedes solicitar reembolso en tu Isapre o seguro complementario según las condiciones de tu plan.',
  },
  {
    id: 'pago-rechazado-webpay',
    category: 'pagos',
    question: '¿Qué hago si mi pago en Webpay fue rechazado o se cerró la ventana?',
    answer:
      'Si la transacción fue rechazada o abandonada en Webpay, no se realiza ningún cobro. En la página de resultado verás el botón "Reintentar pago ahora" para completar la reserva con otra tarjeta o intento, sin riesgo de doble cobro.',
  },

  // 4. Sesiones Recurrentes
  {
    id: 'como-funcionan-recurrentes',
    category: 'recurrentes',
    question: '¿Cómo funcionan las sesiones recurrentes?',
    answer:
      'Si deseas mantener un día y horario fijo con tu psicólogo (semanal, quincenal o mensual), tu profesional puede crear un plan de sesiones recurrentes. Esto protege tu bloque preferencial y box presencial automáticamente sin tener que buscar hora cada semana, y te entrega acceso a un portal privado (/mis-sesiones-recurrentes) para revisar tus fechas o solicitar pausas o cambios.',
  },
  {
    id: 'pago-recurrentes-plazo',
    category: 'recurrentes',
    question: '¿Cuándo debo pagar cada sesión recurrente y qué pasa si no pago a tiempo?',
    answer:
      'Cada sesión recurrente se paga individualmente (sin cargos automáticos a tu tarjeta). Recibirás un correo con enlace directo de pago 72 horas antes y un recordatorio 48 horas antes de tu cita. Si el pago no se confirma hasta 24 horas antes del horario agendado, el sistema libera automáticamente ese horario y el box físico para otros pacientes.',
  },

  // 5. Cambios, Cancelaciones y Reembolsos
  {
    id: 'anticipacion-reprogramar',
    category: 'cambios',
    question: '¿Con cuánta anticipación puedo reprogramar o cancelar mi hora?',
    answer:
      'Puedes reprogramar o cancelar tu sesión con al menos 24 horas de anticipación, directamente desde el enlace privado "Ver / Reagendar mi reserva" que llega en tu correo de confirmación (sin necesidad de crear contraseña) o coordinando con tu profesional.',
  },
  {
    id: 'inasistencia-menos-24h',
    category: 'cambios',
    question: '¿Qué ocurre si no puedo asistir con menos de 24 horas de aviso?',
    answer:
      'Las cancelaciones con menos de 24 horas de anticipación o inasistencias sin aviso pueden implicar la pérdida de la sesión sin derecho a reembolso, ya que el horario del profesional quedó reservado exclusivamente para ti, salvo casos de fuerza mayor debidamente acreditados. Te recomendamos avisar a tu psicólogo apenas sepas que no podrás asistir.',
  },

  // 6. Privacidad, Ética Clínica y Urgencias
  {
    id: 'confidencialidad-datos',
    category: 'privacidad',
    question: '¿Es confidencial lo que converso en terapia y cómo protegen mis datos?',
    answer:
      'Absolutamente. Toda tu atención psicológica y ficha clínica están protegidas por secreto profesional y la Ley N.º 20.584 de Derechos del Paciente, además de las Leyes N.º 19.628 y N.º 21.719 de Protección de Datos Personales en Chile. Tus antecedentes clínicos solo son accesibles por tu psicólogo tratante y jamás enviamos diagnósticos ni notas clínicas por correo ni en boletas.',
    extraType: 'legal-links',
  },
  {
    id: 'urgencia-salud-mental',
    category: 'privacidad',
    question: '¿Qué hago si estoy atravesando una urgencia o crisis de salud mental?',
    answer:
      'Centro Ser y Hacer ofrece atención psicológica ambulatoria programada y no es un servicio de urgencias. Si tú o alguien cercano está en crisis aguda o riesgo vital, comunícate de inmediato con la Línea de Prevención del Suicidio *4141 (gratuita 24/7 desde celulares en Chile), SAMU 131, Salud Responde 600 360 7777 o acude al servicio de urgencia más cercano.',
    extraType: 'emergency',
  },
]

function normalize(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export default function FAQ() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('todas')
  const [openIds, setOpenIds] = useState(() => new Set(['como-reservar', 'comprar-bono-fonasa']))

  const filteredItems = useMemo(() => {
    const q = normalize(query)
    return FAQ_ITEMS.filter((item) => {
      if (activeCategory !== 'todas' && item.category !== activeCategory) return false
      if (!q) return true
      return normalize(item.question).includes(q) || normalize(item.answer).includes(q)
    })
  }, [query, activeCategory])

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allFilteredOpen = filteredItems.length > 0 && filteredItems.every((i) => openIds.has(i.id))

  const toggleAllFiltered = () => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (allFilteredOpen) {
        filteredItems.forEach((i) => next.delete(i.id))
      } else {
        filteredItems.forEach((i) => next.add(i.id))
      }
      return next
    })
  }

  const breadcrumbItems = [
    { label: 'Inicio', to: '/' },
    { label: 'Ayuda y Preguntas Frecuentes' },
  ]

  const faqJsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      buildBreadcrumbJsonLd(breadcrumbItems),
    ],
    []
  )

  return (
    <div className="container py-8 sm:py-10">
      <SeoHead
        title="Ayuda y Preguntas Frecuentes | Psicólogos y Bono FONASA – Centro Ser y Hacer"
        description="Resuelve dudas sobre reservas presenciales en Providencia y online, compra de Bono FONASA (RUT 77225631-0), pagos Webpay, boletas DTE 41 y cancelaciones 24 h."
        keywords={[
          'preguntas frecuentes psicólogo Chile',
          'cómo comprar bono FONASA psicólogo',
          'RUT 77225631-0 Centro Ser y Hacer',
          'reembolso Isapre boleta psicólogo',
          'terapia psicológica online Providencia',
        ]}
        canonicalPath="/ayuda"
        jsonLd={faqJsonLd}
      />

      <Breadcrumbs items={breadcrumbItems} />

      {/* Cabecera + buscador */}
      <header className="card overflow-hidden mb-7">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-5">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6F7] border border-[#13B0B9]/35 px-3 py-1 text-xs font-bold text-[#07595F]">
              <HelpCircle size={13} aria-hidden="true" />
              <span>Centro de Ayuda · Centro Ser y Hacer</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-surface-fg leading-tight">
              Ayuda y Preguntas Frecuentes
            </h1>
            <p className="text-sm sm:text-base text-surface-muted leading-relaxed">
              Encuentra respuestas claras sobre reservas presenciales en Providencia y online, compra de <strong>Bono FONASA (MLE)</strong>, pagos Webpay, boletas SII para Isapre y sesiones recurrentes.
            </p>
          </div>

          {/* Buscador en vivo */}
          <div className="relative max-w-xl">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por tema (ej. FONASA, Isapre, boleta, 24 horas, Meet, *4141)..."
              aria-label="Buscar en preguntas frecuentes"
              className="input pl-10 pr-10 text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Filtros por categoría */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorías de preguntas frecuentes">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const active = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-bold border transition ${
                    active
                      ? 'bg-[#0D8E96] text-white border-[#0D8E96] shadow-xs'
                      : 'bg-white text-surface-muted border-surface-border hover:border-[#0E8C94] hover:text-[#07595F]'
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Barra de conteo y expandir/contraer */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs sm:text-sm">
        <span className="font-semibold text-surface-muted">
          Mostrando <strong className="text-surface-fg">{filteredItems.length}</strong>{' '}
          {filteredItems.length === 1 ? 'pregunta' : 'preguntas'}
        </span>
        {filteredItems.length > 0 && (
          <button
            type="button"
            onClick={toggleAllFiltered}
            className="font-bold text-[#0E8C94] hover:underline"
          >
            {allFilteredOpen ? 'Contraer todas' : 'Expandir todas'}
          </button>
        )}
      </div>

      {/* Acordeón accesible */}
      {filteredItems.length === 0 ? (
        <div className="card p-8 text-center space-y-3">
          <p className="text-base font-bold text-surface-fg">
            No encontramos preguntas que coincidan con «{query}»
          </p>
          <p className="text-sm text-surface-muted">
            Prueba con otra palabra clave o revisa todas las categorías.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setActiveCategory('todas')
            }}
            className="btn btn-outline text-xs sm:text-sm"
          >
            Ver todas las preguntas
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isOpen = openIds.has(item.id)
            const catMeta = CATEGORIES.find((c) => c.id === item.category)
            return (
              <div
                key={item.id}
                className={`card overflow-hidden transition-all ${
                  isOpen ? 'border-[#0E8C94]/50 shadow-sm' : 'hover:border-slate-300'
                }`}
              >
                <h2 className="m-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    id={`faq-btn-${item.id}`}
                    onClick={() => toggleItem(item.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                  >
                    <div className="space-y-1 min-w-0">
                      {catMeta && (
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#0B7A81]">
                          {catMeta.label}
                        </span>
                      )}
                      <div className="text-sm sm:text-base font-bold text-surface-fg leading-snug">
                        {item.question}
                      </div>
                    </div>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={`shrink-0 text-[#0E8C94] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h2>

                {isOpen && (
                  <div
                    id={`faq-panel-${item.id}`}
                    role="region"
                    aria-labelledby={`faq-btn-${item.id}`}
                    className="px-5 pb-5 pt-1 border-t border-surface-border/60 space-y-3 text-sm text-surface-muted leading-relaxed"
                  >
                    <p>{item.answer}</p>

                    {item.extraType === 'fonasa-pdf' && (
                      <div className="rounded-xl bg-[#F5F0FC] border border-secondary/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-slate-700 space-y-0.5">
                          <div>
                            <strong>RUT Institución:</strong>{' '}
                            <code className="px-1.5 py-0.5 rounded bg-white border border-secondary/30 font-bold text-[#552691]">
                              77225631-0
                            </code>
                          </div>
                          <div>
                            <strong>Códigos:</strong> <code>0902002</code> (Psicoterapia Individual) · <code>0902001</code> · <code>0902003</code>
                          </div>
                        </div>
                        <a
                          href="/guia-compra-bono-fonasa.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#6F3FB0] hover:bg-[#552691] text-white px-3.5 py-2 text-xs font-bold transition"
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>Descargar guía FONASA (PDF)</span>
                        </a>
                      </div>
                    )}

                    {item.extraType === 'legal-links' && (
                      <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
                        <Link to="/privacidad" className="text-[#0E8C94] hover:underline">
                          Leer Política de Privacidad →
                        </Link>
                        <Link to="/terminos" className="text-[#0E8C94] hover:underline">
                          Leer Términos y Condiciones →
                        </Link>
                      </div>
                    )}

                    {item.extraType === 'emergency' && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex flex-wrap items-center gap-3 text-xs font-bold text-amber-950">
                        <span className="inline-flex items-center gap-1.5">
                          <AlertTriangle size={15} className="text-amber-700" aria-hidden="true" />
                          Emergencias Chile:
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-200 px-2.5 py-1">
                          <PhoneCall size={12} aria-hidden="true" /> *4141 (Prevención Suicidio 24/7)
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-200 px-2.5 py-1">
                          <PhoneCall size={12} aria-hidden="true" /> 131 (SAMU)
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-200 px-2.5 py-1">
                          <PhoneCall size={12} aria-hidden="true" /> 600 360 7777 (Salud Responde)
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* CTA final */}
      <section className="mt-8 card p-6 sm:p-8 bg-gradient-to-r from-[#EFF8F9] via-white to-[#F5F0FC] border-[#13B0B9]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="text-lg sm:text-xl font-extrabold text-surface-fg">
            ¿Listo para dar el primer paso?
          </h2>
          <p className="text-sm text-surface-muted leading-relaxed">
            Revisa perfiles, especialidades, vídeos de presentación y horarios disponibles en tiempo real para reservar tu sesión presencial en Providencia u online.
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
          <Link to="/psicologos" className="btn btn-brand px-5 text-sm">
            <span>Explorar directorio de psicólogos</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold text-surface-muted">
            <Link to="/terminos" className="hover:text-[#0E8C94] hover:underline">Términos y Condiciones</Link>
            <span>·</span>
            <Link to="/privacidad" className="hover:text-[#0E8C94] hover:underline">Política de Privacidad</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
