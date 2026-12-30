import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  FileText,
  AlertTriangle,
  PhoneCall,
  MapPin,
  Clock,
  Lock,
  Scale,
  Download,
  ArrowRight,
  HelpCircle,
} from 'lucide-react'
import SeoHead, { buildAbsoluteUrl } from '../components/SeoHead'
import Breadcrumbs, { buildBreadcrumbJsonLd } from '../components/Breadcrumbs'

const LAST_UPDATED = 'Diciembre de 2026'

const TERMINOS_INDEX = [
  { id: 't-1', label: '1. Identificación del Prestador y Aceptación' },
  { id: 't-2', label: '2. Naturaleza del Servicio y Aviso de No Urgencias' },
  { id: 't-3', label: '3. Agendamiento, Modalidades y Puntualidad' },
  { id: 't-4', label: '4. Aranceles, Pagos Webpay y Boleta DTE 41' },
  { id: 't-5', label: '5. Atención con Bono FONASA (MLE)' },
  { id: 't-6', label: '6. Sesiones Recurrentes' },
  { id: 't-7', label: '7. Reprogramación, Cancelación y Devoluciones' },
  { id: 't-8', label: '8. Atención de Menores de Edad' },
  { id: 't-9', label: '9. Propiedad Intelectual y Uso Adecuado' },
  { id: 't-10', label: '10. Legislación Aplicable y Jurisdicción' },
]

const PRIVACIDAD_INDEX = [
  { id: 'p-1', label: '1. Responsable del Tratamiento' },
  { id: 'p-2', label: '2. Categorías de Datos Recopilados' },
  { id: 'p-3', label: '3. Finalidades y Bases de Licitud' },
  { id: 'p-4', label: '4. Confidencialidad Clínica y Excepciones' },
  { id: 'p-5', label: '5. Plazos de Conservación Legal' },
  { id: 'p-6', label: '6. Encargados de Tratamiento y Transferencias' },
  { id: 'p-7', label: '7. Seguridad de la Información' },
  { id: 'p-8', label: '8. Derechos del Titular (ARCO+)' },
  { id: 'p-9', label: '9. Cookies y Almacenamiento Local' },
  { id: 'p-10', label: '10. Actualizaciones de la Política' },
]

function EmergencyBanner() {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-5 space-y-3 text-sm text-amber-950"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={20} className="text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <div className="font-extrabold text-base text-amber-950">
            Aviso importante: este servicio NO atiende urgencias médicas ni psiquiátricas
          </div>
          <p className="text-xs sm:text-sm text-amber-900 mt-1 leading-relaxed">
            Las sesiones psicológicas presenciales y online de Centro Ser y Hacer corresponden exclusivamente a atención ambulatoria programada. Si tú o alguien cercano atraviesa una crisis aguda, riesgo vital o ideación suicida, busca ayuda inmediata en los canales oficiales de emergencia en Chile:
          </p>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
        <div className="rounded-xl bg-white border border-amber-200 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Prevención del Suicidio</div>
          <div className="text-lg font-extrabold text-amber-950 flex items-center gap-1.5 mt-0.5">
            <PhoneCall size={15} aria-hidden="true" />
            <span>*4141</span>
          </div>
          <div className="text-[11px] text-amber-900">Gratuita 24/7 desde celulares en Chile</div>
        </div>
        <div className="rounded-xl bg-white border border-amber-200 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Urgencia Médica (SAMU)</div>
          <div className="text-lg font-extrabold text-amber-950 flex items-center gap-1.5 mt-0.5">
            <PhoneCall size={15} aria-hidden="true" />
            <span>131</span>
          </div>
          <div className="text-[11px] text-amber-900">Atención prehospitalaria de emergencia</div>
        </div>
        <div className="rounded-xl bg-white border border-amber-200 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Salud Responde (MINSAL)</div>
          <div className="text-lg font-extrabold text-amber-950 flex items-center gap-1.5 mt-0.5">
            <PhoneCall size={15} aria-hidden="true" />
            <span>600 360 7777</span>
          </div>
          <div className="text-[11px] text-amber-900">Orientación profesional 24/7 o urgencia más cercana</div>
        </div>
      </div>
    </div>
  )
}

function SectionHeading({ id, title }) {
  return (
    <h2 id={id} className="text-lg sm:text-xl font-extrabold text-surface-fg scroll-mt-24 pt-2 border-t border-surface-border/70 first:border-t-0 first:pt-0">
      {title}
    </h2>
  )
}

export default function Legales({ view = 'terminos' }) {
  const isPrivacy = view === 'privacidad'
  const canonicalPath = isPrivacy ? '/privacidad' : '/terminos'
  const indexItems = isPrivacy ? PRIVACIDAD_INDEX : TERMINOS_INDEX

  const seoTitle = isPrivacy
    ? 'Política de Privacidad y Protección de Datos | Centro Ser y Hacer'
    : 'Términos y Condiciones de Atención Psicológica | Centro Ser y Hacer'

  const seoDescription = isPrivacy
    ? 'Conoce cómo Servicios de Psicología Ser y Hacer Ltda. protege tus datos personales y ficha clínica bajo las Leyes 19.628, 21.719 y 20.584 en Chile.'
    : 'Términos y condiciones de reserva presencial y online, pagos Webpay, Boleta DTE 41, Bono FONASA MLE y cancelación 24 h en Centro Ser y Hacer Chile.'

  const breadcrumbItems = [
    { label: 'Inicio', to: '/' },
    { label: isPrivacy ? 'Política de Privacidad' : 'Términos y Condiciones' },
  ]

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: seoTitle,
      description: seoDescription,
      url: buildAbsoluteUrl(canonicalPath),
      inLanguage: 'es-CL',
      publisher: {
        '@type': 'MedicalClinic',
        name: 'Centro Ser y Hacer',
        legalName: 'Servicios de Psicología Ser y Hacer Ltda.',
        url: buildAbsoluteUrl('/'),
      },
    },
    buildBreadcrumbJsonLd(breadcrumbItems),
  ]

  return (
    <div className="container py-8 sm:py-10">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalPath}
        jsonLd={jsonLd}
      />

      <Breadcrumbs items={breadcrumbItems} />

      {/* Cabecera institucional */}
      <header className="card overflow-hidden mb-7">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6F7] border border-[#13B0B9]/35 px-3 py-1 text-xs font-bold text-[#07595F]">
              {isPrivacy ? <Lock size={13} aria-hidden="true" /> : <Scale size={13} aria-hidden="true" />}
              <span>Marco legal y clínico · República de Chile</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg leading-tight">
              {isPrivacy ? 'Política de Privacidad y Protección de Datos' : 'Términos y Condiciones de Servicio'}
            </h1>
            <p className="text-sm text-surface-muted leading-relaxed">
              <strong>Servicios de Psicología Ser y Hacer Ltda.</strong> (RUT 77.225.631-0) · Guardia Vieja 255, Oficina 1005, Providencia, Región Metropolitana, Chile.
            </p>
            <p className="text-xs text-surface-muted flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Clock size={13} className="text-[#0E8C94]" aria-hidden="true" />
                Última actualización: {LAST_UPDATED}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} className="text-accent" aria-hidden="true" />
                Zona horaria oficial: America/Santiago
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/terminos"
              className={`btn text-xs sm:text-sm ${!isPrivacy ? 'btn-brand' : 'btn-outline'}`}
            >
              <FileText size={15} aria-hidden="true" />
              <span>Términos y Condiciones</span>
            </Link>
            <Link
              to="/privacidad"
              className={`btn text-xs sm:text-sm ${isPrivacy ? 'btn-brand' : 'btn-outline'}`}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Política de Privacidad</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-7 items-start">
        {/* Índice de navegación rápida */}
        <aside className="card p-5 lg:sticky lg:top-24 space-y-4">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#07595F]">
            Índice de contenidos
          </div>
          <nav aria-label="Índice del documento legal">
            <ul className="space-y-1.5 text-xs sm:text-[13px]">
              {indexItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-surface-muted hover:text-[#07595F] hover:bg-[#EAF5F6] font-medium transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="pt-3 border-t border-surface-border/70 space-y-2 text-xs">
            <Link to="/ayuda" className="inline-flex items-center gap-1.5 font-bold text-[#0E8C94] hover:underline">
              <HelpCircle size={14} aria-hidden="true" />
              <span>Ir a Preguntas Frecuentes</span>
            </Link>
          </div>
        </aside>

        {/* Cuerpo legal */}
        <article className="card p-6 sm:p-8 space-y-6 text-sm sm:text-[15px] text-surface-muted leading-relaxed">
          {!isPrivacy ? (
            <>
              <section className="space-y-3">
                <SectionHeading id="t-1" title="1. Identificación del Prestador y Aceptación" />
                <p>
                  El presente documento regula el acceso, navegación, agendamiento y prestación de servicios de salud mental ambulatoria ofrecidos a través de la plataforma web de <strong>Centro Ser y Hacer</strong>, operada por <strong>Servicios de Psicología Ser y Hacer Ltda.</strong>, RUT <strong>77.225.631-0</strong>, con domicilio en <strong>Guardia Vieja 255, Oficina 1005, comuna de Providencia, Región Metropolitana, Chile</strong> (en adelante, «Centro Ser y Hacer» o el «Prestador»).
                </p>
                <p>
                  El uso del sitio web y la confirmación de una reserva —mediante la marcación expresa de la casilla de aceptación en el formulario de agendamiento— implican que la persona usuaria o paciente declara haber leído, comprendido y aceptado íntegramente estos Términos y Condiciones y la{' '}
                  <Link to="/privacidad" className="font-semibold text-[#0E8C94] hover:underline">
                    Política de Privacidad
                  </Link>
                  , en conformidad con la <strong>Ley N.º 19.496</strong> sobre Protección de los Derechos de los Consumidores, la <strong>Ley N.º 20.584</strong> sobre Derechos y Deberes de los Pacientes, la <strong>Ley N.º 21.331</strong> del Reconocimiento y Protección de los Derechos de las Personas en la Atención de Salud Mental y las orientaciones técnicas del Ministerio de Salud (MINSAL) sobre atención remota.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-2" title="2. Naturaleza del Servicio y Aviso de No Urgencias" />
                <p>
                  Centro Ser y Hacer presta servicios de psicoterapia y evaluación psicológica ambulatoria realizados por profesionales psicólogos habilitados en Chile, en modalidad presencial y online. Cada proceso terapéutico es conducido bajo criterio profesional autónomo y código de ética clínica.
                </p>
                <EmergencyBanner />
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-3" title="3. Agendamiento, Modalidades y Puntualidad" />
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Horario oficial:</strong> Toda la agenda clínica se gestiona en hora oficial de Chile continental (<code>America/Santiago</code>). Si reservas desde otro país, la plataforma puede mostrar la equivalencia en tu huso horario local como apoyo, manteniéndose siempre como referencia vinculante la hora de Chile.
                  </li>
                  <li>
                    <strong>Duración y puntualidad:</strong> Las sesiones tienen una duración informada previamente en el perfil de cada profesional (habitualmente 50 o 60 minutos). El tiempo de atraso del paciente no extiende automáticamente la hora de término de la sesión para no perjudicar a los pacientes siguientes.
                  </li>
                  <li>
                    <strong>Modalidad presencial:</strong> Se realiza en boxes clínicos ubicados en Guardia Vieja 255, Oficina 1005, Providencia, Santiago.
                  </li>
                  <li>
                    <strong>Modalidad online (telepsicología):</strong> Se realiza por videollamada segura. Es responsabilidad del paciente contar con conexión a internet estable, dispositivo con cámara y micrófono funcionales y un espacio privado libre de interrupciones. Queda estrictamente prohibida la grabación de audio o video de las sesiones por cualquiera de las partes sin consentimiento previo, expreso y documentado de ambas.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-4" title="4. Aranceles, Pagos Particular/Isapre y Boleta Electrónica (DTE 41)" />
                <p>
                  Los aranceles de consulta particular se expresan en pesos chilenos (CLP) y se informan de manera transparente antes de confirmar el agendamiento.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Procesamiento de pagos:</strong> Los pagos particulares y de pacientes Isapre se procesan exclusivamente mediante <strong>Transbank Webpay Plus</strong> (tarjetas de débito, crédito o prepago). Centro Ser y Hacer no accede ni almacena números completos de tarjetas, fechas de vencimiento ni códigos de seguridad (CVV).
                  </li>
                  <li>
                    <strong>Boleta Electrónica Exenta (DTE 41 SII):</strong> Una vez aprobado el pago en Webpay, el sistema gestiona la emisión de la <strong>Boleta Electrónica Exenta de IVA (DTE 41)</strong> ante el Servicio de Impuestos Internos bajo la actividad económica de prestaciones de salud psicológica, la cual se envía al correo electrónico registrado por el paciente.
                  </li>
                  <li>
                    <strong>Reembolso Isapre y seguros complementarios:</strong> La boleta emitida sirve para solicitar reembolso en Isapres o seguros complementarios de salud. La procedencia, tope y porcentaje de bonificación dependen exclusivamente del plan contratado por cada paciente con su aseguradora, por lo que Centro Ser y Hacer no garantiza montos específicos de reembolso.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-5" title="5. Atención con Bono FONASA (Modalidad Libre Elección — MLE)" />
                <p>
                  Centro Ser y Hacer mantiene convenio institucional en Modalidad Libre Elección (MLE) con FONASA. Esta opción está disponible <strong>únicamente en los profesionales y bloques horarios expresamente habilitados para atención FONASA</strong> en la plataforma.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Compra previa del bono:</strong> Antes de confirmar la reserva FONASA, el paciente debe adquirir su bono en el portal <em>Mi Fonasa</em> con ClaveÚnica buscando al prestador por RUT institucional <strong>77.225.631-0</strong> (<code>77225631-0</code> — Servicios de Psicología Ser y Hacer Ltda.) y el código de prestación correspondiente (ej. <code>0902002</code> Psicoterapia Individual, <code>0902001</code> Consulta Psicólogo Clínico o <code>0902003</code> Psicoterapia de Pareja).
                  </li>
                  <li>
                    <strong>Registro en la web y validación:</strong> Al reservar con FONASA no se realiza ningún cobro en Webpay. El paciente debe ingresar el <strong>N.º de folio</strong> real del bono y adjuntar el archivo comprobante (PDF o imagen legible). La hora queda resguardada sujeta a la verificación y activación del bono por parte del profesional. En caso de folio erróneo, bono ilegible, vencido o correspondiente a otro prestador, el centro podrá solicitar su corrección antes de la atención o liberar la reserva.
                  </li>
                </ul>
                <div>
                  <a
                    href="/guia-compra-bono-fonasa.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#0E8C94]/40 bg-[#EAF5F6] px-4 py-2 text-xs sm:text-sm font-bold text-[#07595F] hover:bg-[#0D8E96] hover:text-white transition"
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>Descargar Guía paso a paso de compra de Bono FONASA (PDF)</span>
                  </a>
                </div>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-6" title="6. Sesiones Recurrentes" />
                <p>
                  Los pacientes en proceso terapéutico continuo pueden acordar con su profesional un plan de <strong>sesiones recurrentes</strong> (frecuencia semanal, quincenal o mensual) que resguarda un horario preferencial y, cuando corresponde, el box físico presencial.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Pago individual por sesión:</strong> Cada sesión del acuerdo se paga de forma individual a través del enlace personal enviado al correo del paciente (<code>/mis-sesiones-recurrentes</code>), sin cargos automáticos ni suscripciones recurrentes en tarjeta.
                  </li>
                  <li>
                    <strong>Recordatorios y liberación automática:</strong> La plataforma envía solicitudes y recordatorios de pago aproximadamente <strong>72 horas y 48 horas antes</strong> de cada sesión. Si el pago no es confirmado hasta <strong>24 horas antes</strong> del inicio programado, el sistema libera automáticamente el horario protegido y el box físico asociado, quedando disponible para otros pacientes.
                  </li>
                  <li>
                    <strong>Modificación, pausa o término:</strong> El paciente puede solicitar pausar, modificar o finalizar su plan desde su portal de sesiones recurrentes o directamente con su profesional tratante.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-7" title="7. Política de Reprogramación, Cancelación, Inasistencia y Devoluciones" />
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Anticipación mínima de 24 horas:</strong> Toda solicitud de reprogramación o cancelación debe realizarse con al menos <strong>24 horas de anticipación</strong> al inicio de la sesión, utilizando el enlace privado de gestión enviado en el correo de confirmación o coordinando directamente con el psicólogo asignado.
                  </li>
                  <li>
                    <strong>Cancelaciones tardías e inasistencias:</strong> Las cancelaciones efectuadas con menos de 24 horas de anticipación o la inasistencia sin aviso previo podrán implicar la pérdida de la sesión reservada sin derecho a reembolso, dado que el bloque horario y profesional fueron reservados de forma exclusiva, salvo caso fortuito o fuerza mayor debidamente acreditada.
                  </li>
                  <li>
                    <strong>Reprogramación por causa del centro o profesional:</strong> Si por motivos clínicos o de fuerza mayor el profesional debe modificar una cita confirmada, se ofrecerá al paciente reprogramar en el horario más cercano disponible o la devolución íntegra del monto pagado.
                  </li>
                  <li>
                    <strong>Devoluciones en pagos Webpay:</strong> Cuando proceda una devolución de dinero, esta se gestionará mediante reversa bancaria o transferencia electrónica al titular en un plazo referencial de 5 a 10 días hábiles, sujeto a los tiempos de procesamiento de Transbank y la entidad emisora de la tarjeta. En atenciones con Bono FONASA, la devolución o anulación del bono se tramita directamente por el beneficiario ante FONASA según su normativa vigente.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-8" title="8. Atención de Menores de Edad" />
                <p>
                  La atención psicológica de niños, niñas y adolescentes menores de 18 años requiere la autorización y consentimiento informado de su madre, padre o representante legal, conforme a la <strong>Ley N.º 20.584</strong> y la <strong>Ley N.º 21.331</strong>, resguardando siempre el interés superior del menor y su derecho a ser escuchado según su edad y grado de madurez. El agendamiento debe ser realizado por un adulto responsable.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-9" title="9. Propiedad Intelectual, Uso Adecuado y Limitación de Responsabilidad" />
                <p>
                  Todos los contenidos, textos, marcas, logotipos, fotografías, vídeos de presentación, diseños e interfaz de Centro Ser y Hacer están protegidos por la legislación chilena sobre propiedad intelectual e industrial. Queda prohibida su reproducción, descarga no autorizada o explotación comercial sin autorización escrita.
                </p>
                <p>
                  Asimismo, se prohíbe el uso de bots, scraping masivo, reservas ficticias, carga de archivos maliciosos o suplantación de identidad. Centro Ser y Hacer podrá bloquear accesos abusivos y no será responsable por interrupciones imputables a fallas de conectividad del usuario, mantenimiento de plataformas externas (como Transbank, Mi Fonasa o proveedores de correo) o fuerza mayor.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="t-10" title="10. Legislación Aplicable, Jurisdicción y Canal de Reclamos" />
                <p>
                  Estos Términos y Condiciones se rigen íntegramente por las leyes de la República de Chile. Cualquier controversia derivada de su interpretación o cumplimiento será sometida a la competencia de los Tribunales Ordinarios de Justicia de la comuna de Santiago, sin perjuicio de los derechos irrenunciables que asisten a las personas consumidoras y pacientes ante el SERNAC o la Superintendencia de Salud.
                </p>
                <p>
                  Para consultas, reclamos o solicitudes formales relacionadas con una reserva, el paciente puede utilizar el enlace privado de gestión enviado a su correo de confirmación, contactar directamente a su profesional asignado o dirigir una comunicación presencial o escrita a <strong>Servicios de Psicología Ser y Hacer Ltda.</strong> en Guardia Vieja 255, Oficina 1005, Providencia, Santiago.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-3">
                <SectionHeading id="p-1" title="1. Responsable del Tratamiento" />
                <p>
                  El responsable del tratamiento de los datos personales recopilados en esta plataforma es <strong>Servicios de Psicología Ser y Hacer Ltda.</strong> (nombre comercial <strong>Centro Ser y Hacer</strong>), RUT <strong>77.225.631-0</strong>, con domicilio en <strong>Guardia Vieja 255, Oficina 1005, Providencia, Región Metropolitana, Chile</strong>.
                </p>
                <p>
                  Esta Política de Privacidad ha sido redactada en cumplimiento de la <strong>Ley N.º 19.628</strong> sobre Protección de la Vida Privada, su reforma introducida por la <strong>Ley N.º 21.719</strong> (nueva Ley de Protección de Datos Personales de Chile) y la <strong>Ley N.º 20.584</strong> sobre Derechos y Deberes de los Pacientes y resguardo de la Ficha Clínica.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-2" title="2. Categorías de Datos Recopilados" />
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Datos de identificación y contacto:</strong> nombre completo, Rol Único Tributario (RUT), correo electrónico y número de teléfono/WhatsApp.
                  </li>
                  <li>
                    <strong>Datos de agendamiento, previsión y facturación:</strong> profesional elegido, fecha y hora de la sesión, modalidad (presencial u online), previsión (Particular/Isapre o FONASA), número de folio y comprobante adjunto del Bono FONASA, estado de pago e información tributaria necesaria para emitir la Boleta Electrónica Exenta (DTE 41). <em>No almacenamos datos de tarjetas bancarias</em>, los que son procesados exclusivamente por Transbank S.A.
                  </li>
                  <li>
                    <strong>Datos sensibles de salud (ficha clínica):</strong> antecedentes clínicos, fichas de ingreso y evoluciones registradas durante el proceso psicoterapéutico. Estos datos son tratados <strong>exclusivamente por el psicólogo tratante</strong> bajo secreto profesional, y se mantienen estrictamente separados de los sistemas de notificaciones y facturación (nunca se incluyen diagnósticos, códigos CIE-10/DSM-5 ni notas clínicas en correos electrónicos ni en boletas SII).
                  </li>
                  <li>
                    <strong>Datos técnicos mínimos:</strong> zona horaria detectada para mostrar horarios equivalentes y estado temporal del flujo de reserva en el navegador.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-3" title="3. Finalidades y Bases de Licitud del Tratamiento" />
                <p>Tratamos tus datos personales únicamente para finalidades determinadas, explícitas y lícitas:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>Ejecución del servicio de salud solicitado:</strong> agendar, confirmar, recordar, reprogramar o cancelar sesiones presenciales y online, y habilitar el acceso a la videollamada cuando corresponda.</li>
                  <li><strong>Cumplimiento de obligaciones legales y tributarias:</strong> emisión de Boleta Electrónica Exenta (DTE 41) ante el SII, validación y rendición de Bonos FONASA (MLE) y mantención de la ficha clínica conforme a la normativa MINSAL.</li>
                  <li><strong>Consentimiento expreso del titular:</strong> otorgado al aceptar esta política durante la reserva, al completar una ficha de ingreso o al publicar una valoración verificada (donde el correo se utiliza únicamente para verificar la atención y jamás se muestra públicamente).</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-4" title="4. Confidencialidad Clínica y Excepciones Legales (Ley N.º 20.584)" />
                <p>
                  Toda la información compartida en el marco de la atención psicológica y consignada en la ficha clínica tiene carácter de <strong>dato sensible reservado</strong> y está protegida por secreto profesional. El personal administrativo y de facturación no tiene acceso al contenido clínico de tus sesiones.
                </p>
                <p>
                  Conforme a la legislación chilena vigente y a la ética profesional, la confidencialidad únicamente podrá levantarse de manera excepcional y estrictamente proporcional cuando exista: (a) riesgo grave e inminente para la vida o integridad física del propio paciente o de terceras personas; (b) obligación legal de denuncia en casos previstos por la ley; o (c) requerimiento judicial fundado emanado de un tribunal competente.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-5" title="5. Plazos de Conservación" />
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Ficha clínica y registros de salud:</strong> se conservan obligatoriamente por un plazo mínimo de <strong>15 años</strong> contados desde la última atención del paciente, conforme al artículo 13 de la <strong>Ley N.º 20.584</strong>.
                  </li>
                  <li>
                    <strong>Antecedentes tributarios y de facturación (Boletas DTE 41 y respaldo FONASA):</strong> se conservan durante el plazo legal exigido por el Código Tributario y el Servicio de Impuestos Internos (mínimo <strong>6 años</strong>).
                  </li>
                  <li>
                    <strong>Datos de contacto y agendamiento no sujetos a retención legal:</strong> se mantienen mientras exista una relación activa de atención o hasta que el titular solicite su supresión.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-6" title="6. Encargados de Tratamiento y Transferencias" />
                <p>
                  <strong>Centro Ser y Hacer nunca vende, arrienda ni cede comercialmente tus datos personales a terceros.</strong> Para operar de forma segura, ciertos datos estrictamente necesarios son procesados por encargados o entidades legales bajo estándares de confidencialidad y cifrado:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>Infraestructura en la nube y almacenamiento seguro:</strong> servidores y bases de datos protegidos con cifrado en tránsito (TLS/HTTPS) y control de acceso autenticado.</li>
                  <li><strong>Transbank S.A.:</strong> procesamiento exclusivo de pagos Webpay Plus.</li>
                  <li><strong>Servicio de Impuestos Internos (SII) y FONASA:</strong> cumplimiento de obligaciones tributarias (DTE 41) y de convenio MLE.</li>
                  <li><strong>Servicio de correo transaccional:</strong> envío de confirmaciones, recordatorios, enlaces de gestión y boletas.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-7" title="7. Seguridad de la Información" />
                <p>
                  Aplicamos medidas técnicas y organizativas proporcionales a la sensibilidad de los datos de salud:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Comunicaciones cifradas de extremo a extremo mediante <strong>HTTPS / TLS y HSTS</strong>.</li>
                  <li><strong>Control de acceso basado en roles (RBAC)</strong> que separa estrictamente los perfiles clínicos de los administrativos y financieros.</li>
                  <li>Validación técnica de archivos adjuntos (firma de contenido/magic bytes) y almacenamiento privado sin exposición pública directa.</li>
                  <li>Enlaces de gestión y sesiones recurrentes protegidos con <strong>tokens criptográficos privados</strong> no enumerables.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-8" title="8. Derechos del Titular (Derechos ARCO+)" />
                <p>
                  De acuerdo con la <strong>Ley N.º 19.628</strong> y la <strong>Ley N.º 21.719</strong>, como titular de tus datos puedes ejercer en cualquier momento los siguientes derechos:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>Acceso:</strong> conocer qué datos personales tuyos tratamos, su origen y finalidad.</li>
                  <li><strong>Rectificación:</strong> solicitar la corrección de datos inexactos, desactualizados o incompletos.</li>
                  <li><strong>Supresión / Cancelación:</strong> pedir la eliminación de tus datos cuando no exista obligación legal vigente que impida borrarlos (teniendo presente que la supresión no puede afectar la ficha clínica durante el período obligatorio de 15 años ni los documentos tributarios exigidos por el SII).</li>
                  <li><strong>Oposición y Bloqueo:</strong> oponerte a tratamientos específicos no obligatorios o solicitar la suspensión temporal mientras se verifica una rectificación.</li>
                  <li><strong>Portabilidad:</strong> solicitar una copia estructurada de tus datos personales en un formato electrónico comúnmente utilizado.</li>
                </ul>
                <p>
                  Para ejercer cualquiera de estos derechos, puedes presentar una solicitud acreditando tu identidad a través de tu profesional tratante o por escrito en las oficinas de <strong>Servicios de Psicología Ser y Hacer Ltda.</strong> (Guardia Vieja 255, Oficina 1005, Providencia, Santiago). Daremos respuesta dentro de los plazos establecidos por la legislación chilena (máximo 15 a 30 días corridos según el tipo de requerimiento).
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-9" title="9. Cookies y Almacenamiento Local" />
                <p>
                  Nuestra plataforma utiliza únicamente almacenamiento técnico estrictamente necesario en el navegador (<code>sessionStorage</code> y <code>localStorage</code>) para conservar tu selección temporal durante el flujo de reserva y recordar tu preferencia de zona horaria. No utilizamos cookies publicitarias invasivas ni redes de seguimiento comercial de terceros.
                </p>
              </section>

              <section className="space-y-3">
                <SectionHeading id="p-10" title="10. Actualizaciones de la Política" />
                <p>
                  Centro Ser y Hacer podrá actualizar esta Política de Privacidad para reflejar mejoras técnicas o cambios normativos en Chile. Toda modificación entrará en vigencia desde su publicación en <code>/privacidad</code>, indicando siempre la fecha de última actualización en la parte superior del documento.
                </p>
              </section>
            </>
          )}

          {/* Pie de navegación */}
          <div className="pt-6 border-t border-surface-border/70 flex flex-wrap items-center justify-between gap-3">
            <Link to="/psicologos" className="btn btn-brand text-xs sm:text-sm">
              <span>Explorar directorio de psicólogos</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <Link to={isPrivacy ? '/terminos' : '/privacidad'} className="text-[#0E8C94] hover:underline">
                Ver {isPrivacy ? 'Términos y Condiciones' : 'Política de Privacidad'}
              </Link>
              <span className="text-slate-300">·</span>
              <Link to="/ayuda" className="text-[#0E8C94] hover:underline">
                Centro de Ayuda (FAQ)
              </Link>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}
