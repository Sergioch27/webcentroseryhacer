import { useEffect } from 'react'
import { X, ExternalLink, Copy, CheckCircle2, FileText } from 'lucide-react'
import ejemploBonoImg from '../assets/ejemplo-bono-fonasa.jpg'
import { showToast } from './Toast'

export const CENTRO_RUT_FONASA = '77225631-0'
export const FONASA_CODES = [
  { code: '0902002', label: 'Psicoterapia Individual (más común)' },
  { code: '0902001', label: 'Consulta Psicólogo Clínico' },
  { code: '0902003', label: 'Psicoterapia de Pareja' },
]

function StepIllustration({ step }){
  if (step === 1) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-[11px] font-extrabold text-[#0051A2]">Mi Fonasa · Trámites más visitados</span>
          <span className="rounded bg-[#0051A2] px-2 py-0.5 text-[10px] font-bold text-white">ClaveÚnica</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="relative rounded-lg border-2 border-[#0D8E96] bg-[#E6F7F8] p-2.5 shadow-sm">
            <div className="text-[11px] font-extrabold text-[#07595F]">Comprar Bono</div>
            <div className="mt-1 inline-block rounded bg-[#0051A2] px-2 py-0.5 text-[9px] font-bold text-white">
              Haz clic aquí
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 opacity-60">
            <div className="text-[10px] font-semibold text-slate-600">Valorizar Bono</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 opacity-60">
            <div className="text-[10px] font-semibold text-slate-600">Ver mis Bonos</div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5">
        <div className="text-[11px] font-bold text-slate-700">Comprar Bonos Web</div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 flex items-center justify-between">
          <span>* Beneficiario para el bono: <strong>Tu nombre</strong></span>
          <span className="text-slate-400">▾</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border-2 border-[#0D8E96] bg-[#E6F7F8] p-2 text-center">
            <div className="text-[10px] font-bold text-[#07595F]">Compra de Bonos Web</div>
            <div className="mt-1 inline-block rounded bg-[#0051A2] px-2.5 py-0.5 text-[9px] font-bold text-white">
              Comprar →
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center opacity-55">
            <div className="text-[10px] font-semibold text-slate-500">Pago Caja Vecina / Klap</div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 3) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div className="rounded-lg border-2 border-[#0D8E96] bg-[#E6F7F8] px-2 py-1.5">
            <div className="text-slate-500">Tipo de profesional</div>
            <div className="font-bold text-[#07595F]">Por RUT de Institución</div>
          </div>
          <div className="rounded-lg border-2 border-[#A168DE] bg-[#F5F0FC] px-2 py-1.5">
            <div className="text-slate-500">RUT Institución</div>
            <div className="font-mono font-extrabold text-[#552691]">{CENTRO_RUT_FONASA}</div>
          </div>
        </div>
        <div className="rounded-lg border-2 border-[#E0A067] bg-[#FFF8EB] px-2.5 py-1.5 text-[10px] flex items-center justify-between">
          <span>
            Código prestación: <strong className="font-mono text-slate-900">0902002</strong> (Psicoterapia Individual)
          </span>
          <span className="rounded bg-[#0051A2] px-2 py-0.5 text-[9px] font-bold text-white">Buscar</span>
        </div>
      </div>
    )
  }

  if (step === 4) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
        <div className="text-[10px] font-semibold text-slate-500">Resultados encontrados en Mi Fonasa</div>
        <div className="rounded-lg border-2 border-[#0D8E96] bg-[#E6F7F8] px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="text-[10px] leading-tight">
            <div className="font-extrabold text-[#07595F]">SERVICIOS DE PSICOLOGÍA SER Y HACER LTDA</div>
            <div className="text-slate-600">0902002 · Psicoterapia Individual</div>
          </div>
          <span className="rounded bg-[#0051A2] px-2 py-1 text-[9px] font-bold text-white shrink-0">
            Seleccionar
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-secondary/35 bg-white p-2 shadow-xs">
      <img
        src={ejemploBonoImg}
        alt="Ejemplo de Bono FONASA con el número de folio destacado en la esquina superior derecha"
        className="w-full h-auto rounded-lg border border-slate-200"
      />
    </div>
  )
}

export default function FonasaGuideModal({ open, onClose, psicologo }){
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const copyText = (value, label) => {
    navigator.clipboard?.writeText(value)
    showToast(`${label} copiado`, 'success')
  }

  const steps = [
    {
      num: 1,
      title: 'Ingresa a Mi Fonasa con tu ClaveÚnica',
      body: 'Entra a beneficiarios.fonasa.cl, inicia sesión con tu ClaveÚnica y selecciona "Comprar Bono" en los trámites más visitados.',
    },
    {
      num: 2,
      title: 'Elige beneficiario y "Compra de Bonos Web"',
      body: 'Selecciona tu nombre (o el de tu carga familiar) en el desplegable y haz clic en la opción "Compra de Bonos Web".',
    },
    {
      num: 3,
      title: 'Busca por RUT de Institución y código de prestación',
      body: `Cambia el filtro "Tipo de profesional" a "Por RUT de Institución", ingresa el RUT ${CENTRO_RUT_FONASA} (sin puntos y con guión) y escribe el código 0902002 (Psicoterapia Individual).`,
    },
    {
      num: 4,
      title: 'Selecciona Centro Ser y Hacer y paga tu bono',
      body: 'Haz clic en "Buscar", elige Servicios de Psicología Ser y Hacer Ltda., selecciona la prestación correspondiente y completa el pago en Mi Fonasa.',
    },
    {
      num: 5,
      title: 'Ubica tu N.º de folio y adjunta el bono aquí',
      body: 'Al descargar tu bono verás el N.º de folio en la esquina superior derecha (encerrado en el círculo azul). Cópialo en el formulario y adjunta el PDF o captura para reservar tu hora.',
    },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fonasa-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="bg-gradient-to-r from-[#13B0B9] via-[#0E8E96] to-[#7D4EC2] px-5 py-4 sm:px-6 sm:py-5 text-white flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
              <FileText size={13} aria-hidden="true" />
              Convenio FONASA · Modalidad Libre Elección
            </div>
            <h3 id="fonasa-guide-title" className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
              Cómo comprar tu Bono FONASA en 5 pasos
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
                {psicologo.rut ? ` (RUT ${psicologo.rut})` : ''}
              </span>
              <span className="text-[11px] font-semibold text-[#0B7A81]">
                Recuerda tener tu bono listo antes de confirmar
              </span>
            </div>
          )}

          <div className="space-y-4">
            {steps.map((s) => (
              <div
                key={s.num}
                className="grid md:grid-cols-[1fr_1.05fr] gap-4 items-center rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0D8E96] text-white text-xs font-extrabold">
                      {s.num}
                    </span>
                    <h4 className="text-sm font-extrabold text-surface-fg">{s.title}</h4>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{s.body}</p>
                </div>
                <div>
                  <StepIllustration step={s.num} />
                </div>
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
    </div>
  )
}
