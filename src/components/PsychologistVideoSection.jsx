import { useState } from 'react'
import { Play, Video, Clock, ShieldCheck } from 'lucide-react'

function formatDuration(sec){
  const total = Math.max(0, Math.round(Number(sec) || 0))
  if (!total) return null
  const mins = Math.floor(total / 60)
  const rem = total % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

export default function PsychologistVideoSection({ psicologo }){
  const [activated, setActivated] = useState(false)
  const video = psicologo?.presentationVideo

  if (!video?.hasVideo || !video?.videoUrl) return null

  const isVertical = video.orientation === 'vertical'
  const durationLabel = formatDuration(video.durationSec)

  return (
    <section
      aria-labelledby="conoce-psicologo-heading"
      className="card overflow-hidden border-brand/25"
    >
      <div className="h-1 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B7A81]">
              <Video size={13} aria-hidden="true" />
              Presentación personal
            </span>
            <h2 id="conoce-psicologo-heading" className="text-lg sm:text-xl font-extrabold text-surface-fg mt-0.5">
              Conoce a tu psicólogo
            </h2>
          </div>
          {durationLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF8F9] border border-brand/25 px-3 py-1 text-xs font-bold text-[#07595F]">
              <Clock size={12} aria-hidden="true" />
              {durationLabel} min
            </span>
          )}
        </div>

        {/* Contenedor con relación de aspecto reservada (evita CLS) */}
        <div
          className={`relative rounded-2xl overflow-hidden border border-slate-200 ${
            isVertical
              ? 'bg-gradient-to-br from-[#DFF5F6] via-[#EFE6FB] to-[#FAF0E4] py-4 px-3 flex justify-center'
              : 'bg-slate-900'
          }`}
        >
          <div
            className={
              isVertical
                ? 'relative w-full max-w-[320px] aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 shadow-lg'
                : 'relative w-full aspect-video bg-slate-900'
            }
          >
            {!activated ? (
              <button
                type="button"
                onClick={() => setActivated(true)}
                aria-label={`Reproducir vídeo de presentación de ${psicologo.nombre}`}
                className="group relative h-full w-full block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {video.thumbnailUrl ? (
                  <img
                    src={video.thumbnailUrl}
                    alt={`Miniatura del vídeo de presentación de ${psicologo.nombre}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#0E8E96] via-[#5E4798] to-[#C8844A] flex items-center justify-center">
                    <span className="text-white/90 text-sm font-semibold px-4 text-center">
                      Vídeo de presentación de {psicologo.nombre}
                    </span>
                  </div>
                )}

                <div
                  className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/20 transition-colors flex flex-col items-center justify-center gap-3 p-4"
                  aria-hidden="true"
                >
                  <span className="h-16 w-16 sm:h-18 sm:w-18 rounded-full bg-[#13B0B9] group-hover:bg-[#0D8E96] text-white shadow-2xl ring-4 ring-white/40 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <Play size={28} fill="currentColor" className="ml-1" />
                  </span>
                  <span className="rounded-full bg-white/95 text-surface-fg px-4 py-1.5 text-xs sm:text-sm font-bold shadow-md">
                    Ver presentación{durationLabel ? ` (${durationLabel})` : ''}
                  </span>
                </div>
              </button>
            ) : (
              <video
                src={video.videoUrl}
                poster={video.thumbnailUrl || undefined}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="h-full w-full object-contain bg-black"
              >
                {video.subtitleUrl && (
                  <track
                    kind="subtitles"
                    src={video.subtitleUrl}
                    srcLang="es"
                    label="Español"
                    default
                  />
                )}
                Tu navegador no soporta reproducción de vídeo HTML5.
              </video>
            )}
          </div>
        </div>

        <p className="text-xs text-surface-muted flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-brand shrink-0" aria-hidden="true" />
          <span>Vídeo grabado y publicado directamente por {psicologo.nombre} para ayudarte a elegir con confianza.</span>
        </p>
      </div>
    </section>
  )
}
