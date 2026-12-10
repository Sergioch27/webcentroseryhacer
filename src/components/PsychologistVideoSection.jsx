import { useEffect, useRef, useState } from 'react'
import { Video, Clock, ShieldCheck, Volume2 } from 'lucide-react'

function formatDuration(sec){
  const total = Math.max(0, Math.round(Number(sec) || 0))
  if (!total) return null
  const mins = Math.floor(total / 60)
  const rem = total % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

export default function PsychologistVideoSection({ psicologo }){
  const videoRef = useRef(null)
  const [needsUnmute, setNeedsUnmute] = useState(false)
  const video = psicologo?.presentationVideo

  useEffect(() => {
    const el = videoRef.current
    if (!el || !video?.hasVideo || !video?.videoUrl) return

    let cancelled = false
    el.volume = 0.7

    const tryAutoplay = async () => {
      if (cancelled) return
      try {
        el.muted = false
        el.volume = 0.7
        await el.play()
        if (!cancelled) setNeedsUnmute(false)
      } catch {
        // Si el navegador bloquea autoplay con sonido en carga directa sin clic previo,
        // iniciar automáticamente silenciado y mostrar botón destacado "Activar sonido".
        try {
          el.muted = true
          await el.play()
          if (!cancelled) setNeedsUnmute(true)
        } catch {
          if (!cancelled) setNeedsUnmute(false)
        }
      }
    }

    tryAutoplay()

    return () => {
      cancelled = true
    }
  }, [video?.hasVideo, video?.videoUrl])

  if (!video?.hasVideo || !video?.videoUrl) return null

  const isVertical = video.orientation === 'vertical'
  const durationLabel = formatDuration(video.durationSec)

  const handleUnmute = () => {
    const el = videoRef.current
    if (!el) return
    el.muted = false
    el.volume = 0.7
    el.play?.().catch(() => {})
    setNeedsUnmute(false)
  }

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
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.thumbnailUrl || undefined}
              controls
              autoPlay
              playsInline
              preload="auto"
              onVolumeChange={(e) => {
                if (!e.currentTarget.muted && e.currentTarget.volume > 0) {
                  setNeedsUnmute(false)
                }
              }}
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

            {needsUnmute && (
              <button
                type="button"
                onClick={handleUnmute}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#13B0B9] hover:bg-[#0D8E96] text-white px-3.5 py-1.5 text-xs font-bold shadow-lg ring-2 ring-white/80 transition"
              >
                <Volume2 size={14} aria-hidden="true" />
                <span>Activar sonido</span>
              </button>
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
