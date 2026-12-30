import { useEffect, useState } from 'react'
import { X, ExternalLink, Copy, CheckCircle2, FileText, ZoomIn } from 'lucide-react'
import paso1LoginImg from '../assets/fonasa-guide/paso-1-login.png'
import paso2ComprarImg from '../assets/fonasa-guide/paso-2-comprar-bono.png'
import paso3BeneficiarioImg from '../assets/fonasa-guide/paso-3-beneficiario.png'
import paso4ContactoImg from '../assets/fonasa-guide/paso-4-contacto.jpg'
import paso5BuscarImg from '../assets/fonasa-guide/paso-5-buscar-institucion.png'
import paso6ResultadosImg from '../assets/fonasa-guide/paso-6-resultados.png'
import paso7ResumenImg from '../assets/fonasa-guide/paso-7-resumen.png'
import paso8PagoImg from '../assets/fonasa-guide/paso-8-pago.jpg'
import ejemploBonoImg from '../assets/ejemplo-bono-fonasa.jpg'
import { showToast } from './Toast'

export const CENTRO_RUT_FONASA = '77225631-0'
export const FONASA_CODES = [
  { code: '0902002', label: 'Psicoterapia Individual (más común)' },
  { code: '0902001', label: 'Consulta Psicólogo Clínico (45 min)' },
  { code: '0902003', label: 'Sesión de Psicoterapia de Pareja' },
]

export default function FonasaGuideModal({ open, onClose, psicologo }){
  const [zoomedImg, setZoomedImg] = useState(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (zoomedImg) setZoomedImg(null)
        else onClose?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, zoomedImg])

  if (!open) return null

  const copyText = (value, label) => {
    navigator.clipboard?.writeText(value)
    showToast(`${label} copiado`, 'success')
  }

  const steps = [
    {
      num: 1,
      title: 'Inicia sesión en Mi Fonasa con ClaveÚnica',
      body: 'Entra a beneficiarios.fonasa.cl y presiona "Iniciar sesión" con tu ClaveÚnica. Si te aparece la ventana para confirmar tus datos de contacto, presiona "Mantener datos" o "Actualizar datos".',
      img: paso1LoginImg,
      alt: 'Pantalla de inicio de sesión en Mi Fonasa con ClaveÚnica',
    },
    {
      num: 2,
      title: 'Haz clic en "Comprar bono"',
      body: 'En la pantalla principal de Accesos rápidos, haz clic en el botón azul "Comprar bono".',
      img: paso2ComprarImg,
      alt: 'Accesos rápidos de Mi Fonasa destacando el botón Comprar bono',
    },
    {
      num: 3,
      title: 'Elige beneficiario y "Comprar bonos web"',
      body: 'Selecciona tu nombre (o carga familiar) en el desplegable "Beneficiario para el Bono" y luego presiona "Comprar" en la tarjeta izquierda ("Comprar bonos web").',
      img: paso3BeneficiarioImg,
      alt: 'Selección de beneficiario y opción Comprar bonos web en Mi Fonasa',
    },
    {
      num: 4,
      title: 'Confirma tu celular y correo electrónico',
      body: 'Ingresa y repite tu celular y email (ahí Mi Fonasa te enviará la confirmación y el comprobante del bono) y presiona "Siguiente".',
      img: paso4ContactoImg,
      alt: 'Formulario de celular y correo en Mi Sucursal Virtual de Fonasa',
    },
    {
      num: 5,
      title: 'Busca por RUT de Institución: 77225631-0',
      body: `En "Tipo de Profesional" selecciona "Por Rut Institución", escribe ${CENTRO_RUT_FONASA} (sin puntos y con guión) en "Rut Institución" y presiona "Buscar".`,
      img: paso5BuscarImg,
      alt: 'Búsqueda por RUT de Institución en Mi Fonasa',
    },
    {
      num: 6,
      title: 'Selecciona "CENTRO DE SALUD MENTAL SER Y HACER"',
      body: 'Aparecerán nuestras 3 prestaciones en Guardia Vieja 255, Of. 1005 (Providencia). Presiona "Seleccionar" en PSICOTERAPIA INDIVIDUAL (o Consulta / Pareja según tu sesión).',
      img: paso6ResultadosImg,
      alt: 'Resultados de búsqueda mostrando Centro de Salud Mental Ser y Hacer en Providencia',
    },
    {
      num: 7,
      title: 'Revisa el resumen y presiona "Valorizar"',
      body: 'Verifica que aparezca RUT 77225631-0 · CENTRO DE SALUD MENTAL SER Y HACER y el código 0902002 (Psicoterapia Individual), luego haz clic en "Valorizar".',
      img: paso7ResumenImg,
      alt: 'Resumen de prestación 0902002 Centro de Salud Mental Ser y Hacer con botón Valorizar',
    },
    {
      num: 8,
      title: 'Completa el copago en Webpay',
      body: 'Verás el valor total, la bonificación FONASA y tu copago a pagar. Ingresa el RUT del titular de la tarjeta, elige Webpay y haz clic en "Confirmar Pago".',
      img: paso8PagoImg,
      alt: 'Pantalla de valorización y pago con Webpay en Mi Fonasa',
    },
    {
      num: 9,
      title: 'Copia tu N.º de folio y adjunta el bono aquí',
      body: 'Al terminar el pago recibirás/descargarás tu bono. Copia el N.º de folio de la esquina superior derecha (círculo azul) y adjunta el PDF o captura en nuestro formulario para confirmar tu hora.',
      img: ejemploBonoImg,
      alt: 'Ejemplo de Bono FONASA con el número de folio señalado en la esquina superior derecha',
    },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fonasa-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="bg-gradient-to-r from-[#13B0B9] via-[#0E8E96] to-[#7D4EC2] px-5 py-4 sm:px-6 sm:py-5 text-white flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
              <FileText size={13} aria-hidden="true" />
              Convenio FONASA · Modalidad Libre Elección
            </div>
            <h3 id="fonasa-guide-title" className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
              Guía paso a paso para comprar tu Bono FONASA
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Barra rápida de datos para copiar */}
        <div className="bg-[#F5F0FC] border-b border-secondary/20 px-5 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">RUT Institución:</span>
            <button
              type="button"
              onClick={() => copyText(CENTRO_RUT_FONASA, 'RUT de Centro Ser y Hacer')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-secondary/35 px-2.5 py-1 font-mono font-bold text-[#552691] hover:bg-secondary/10 transition"
            >
              <span>{CENTRO_RUT_FONASA}</span>
              <Copy size={12} aria-hidden="true" />
            </button>
            <span className="font-semibold text-slate-700 ml-1">Código:</span>
            <button
              type="button"
              onClick={() => copyText('0902002', 'Código 0902002')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-brand/35 px-2.5 py-1 font-mono font-bold text-[#07595F] hover:bg-brand/10 transition"
            >
              <span>0902002</span>
              <Copy size={12} aria-hidden="true" />
            </button>
          </div>
          <a
            href="https://beneficiarios.fonasa.cl"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6F3FB0] text-white px-3 py-1.5 font-bold hover:bg-[#552691] transition"
          >
            <span>Abrir Mi Fonasa</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>

        {/* Cuerpo scrollable */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {psicologo?.nombre && (
            <div className="rounded-xl bg-[#EFF8F9] border border-brand/25 px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>
                Profesional seleccionado: <strong className="text-surface-fg">{psicologo.nombre}</strong>
              </span>
              <span className="text-[11px] font-semibold text-[#0B7A81]">
                Haz clic en cualquier imagen para ampliarla
              </span>
            </div>
          )}

          <div className="space-y-4">
            {steps.map((s) => (
              <div
                key={s.num}
                className="grid md:grid-cols-[0.95fr_1.15fr] gap-4 items-center rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0D8E96] text-white text-xs font-extrabold shrink-0">
                      {s.num}
                    </span>
                    <h4 className="text-sm font-extrabold text-surface-fg">{s.title}</h4>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{s.body}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomedImg({ src: s.img, alt: s.alt, title: `Paso ${s.num}: ${s.title}` })}
                  className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  aria-label={`Ampliar imagen del paso ${s.num}`}
                >
                  <img
                    src={s.img}
                    alt={s.alt}
                    loading="lazy"
                    className="w-full h-auto max-h-56 object-contain bg-white transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-slate-900/75 text-white px-2.5 py-1 text-[10px] font-semibold opacity-90 group-hover:opacity-100">
                    <ZoomIn size={11} aria-hidden="true" />
                    Ampliar
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* Otros códigos de prestación */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
            <div className="font-bold text-surface-fg mb-2">Códigos de prestación FONASA aceptados:</div>
            <div className="flex flex-wrap gap-2">
              {FONASA_CODES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => copyText(c.code, `Código ${c.code}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 hover:border-brand/50 transition"
                >
                  <code className="font-bold text-[#07595F]">{c.code}</code>
                  <span className="text-slate-600">{c.label}</span>
                  <Copy size={11} className="text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pie del modal */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-surface-muted flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-600 shrink-0" aria-hidden="true" />
            Puedes reprogramar tu hora con al menos 24 h de anticipación.
          </span>
          <button type="button" onClick={onClose} className="btn btn-brand text-xs sm:text-sm px-5 py-2 min-h-[40px]">
            Entendido, volver al formulario
          </button>
        </div>
      </div>

      {/* Lightbox para ampliar imagen */}
      {zoomedImg && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setZoomedImg(null)}
        >
          <div className="relative max-w-5xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="text-sm font-bold text-surface-fg">{zoomedImg.title}</span>
              <button
                type="button"
                onClick={() => setZoomedImg(null)}
                aria-label="Cerrar vista ampliada"
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-3 bg-slate-50 max-h-[80vh] overflow-auto flex justify-center">
              <img src={zoomedImg.src} alt={zoomedImg.alt} className="max-w-full h-auto rounded-lg" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
