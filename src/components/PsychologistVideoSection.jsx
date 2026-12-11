import { useEffect, useRef, useState } from 'react'
import { Video, Clock, ShieldCheck, Volume2, VolumeX, Play, Pause, Maximize2 } from 'lucide-react'

function formatDuration(sec){
  const total = Math.max(0, Math.round(Number(sec) || 0))
  if (!total) return '0:00'
  const mins = Math.floor(total / 60)
  const rem = total % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

export default function PsychologistVideoSection({ psicologo }){
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [needsUnmute, setNeedsUnmute] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(Number(psicologo?.presentationVideo?.durationSec) || 0)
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
        if (!cancelled) {
          setIsPlaying(true)
          setIsMuted(false)
          setNeedsUnmute(false)
        }
      } catch {
        try {
          el.muted = true
          await el.play()
          if (!cancelled) {
            setIsPlaying(true)
            setIsMuted(true)
            setNeedsUnmute(true)
          }
        } catch {
          if (!cancelled) {
            setIsPlaying(false)
            setNeedsUnmute(false)
          }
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
  const durationLabel = video.durationSec ? formatDuration(video.durationSec) : null
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      el.play().catch(() => {})
    } else {
      el.pause()
    }
  }

  const toggleMute = () => {
    const el = videoRef.current
    if (!el) return
    if (el.muted || el.volume === 0) {
      el.muted = false
      el.volume = 0.7
      setIsMuted(false)
      setNeedsUnmute(false)
    } else {
      el.muted = true
      setIsMuted(true)
    }
  }

  const handleUnmute = () => {
    const el = videoRef.current
    if (!el) return
    el.muted = false
    el.volume = 0.7
    el.play?.().catch(() => {})
    setIsMuted(false)
    setNeedsUnmute(false)
  }

  const handleSeek = (e) => {
    const el = videoRef.current
    if (!el || !duration) return
    const nextTime = Number(e.target.value)
    el.currentTime = nextTime
    setCurrentTime(nextTime)
  }

  const handleFullscreen = () => {
    const target = containerRef.current || videoRef.current
    if (!target) return
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    } else {
      target.requestFullscreen?.().catch(() => {})
    }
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

        {/* Contenedor protegido (sin menú contextual, sin botón descargar ni abrir en pestaña nueva) */}
        <div
          onContextMenu={(e) => e.preventDefault()}
          className={`relative rounded-2xl overflow-hidden border border-slate-200 select-none ${
            isVertical
              ? 'bg-gradient-to-br from-[#DFF5F6] via-[#EFE6FB] to-[#FAF0E4] py-4 px-3 flex justify-center'
              : 'bg-slate-900'
          }`}
        >
          <div
            ref={containerRef}
            onContextMenu={(e) => e.preventDefault()}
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
              autoPlay
              playsInline
              preload="auto"
              controlsList="nodownload noplaybackrate noremoteplayback"
              disablePictureInPicture
              disableRemotePlayback
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => {
                if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                  setDuration(e.currentTarget.duration)
                }
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onVolumeChange={(e) => {
                const mutedNow = e.currentTarget.muted || e.currentTarget.volume === 0
                setIsMuted(mutedNow)
                if (!mutedNow) setNeedsUnmute(false)
              }}
              className="h-full w-full object-contain bg-black cursor-pointer"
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

            {/* Botón central de Play cuando está pausado */}
            {!isPlaying && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Reproducir vídeo"
                className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-[#13B0B9]/95 hover:bg-[#0D8E96] text-white shadow-2xl ring-4 ring-white/40 flex items-center justify-center transition"
              >
                <Play size={26} fill="currentColor" className="ml-0.5" />
              </button>
            )}

            {/* Botón destacado si el navegador inició en silencio */}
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

            {/* Barra de controles personalizada (sin opción de descarga) */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent px-3 pt-6 pb-2.5 flex items-center gap-2.5 text-white">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar vídeo' : 'Reproducir vídeo'}
                className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition"
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
              </button>

              <span className="text-[11px] font-mono tabular-nums text-white/90 shrink-0">
                {formatDuration(currentTime)}
              </span>

              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.25}
                value={Math.min(currentTime, duration || 1)}
                onChange={handleSeek}
                aria-label="Progreso del vídeo"
                className="flex-1 h-1.5 accent-[#13B0B9] cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #13B0B9 ${progressPct}%, rgba(255,255,255,0.3) ${progressPct}%)`,
                }}
              />

              <span className="text-[11px] font-mono tabular-nums text-white/80 shrink-0">
                {formatDuration(duration)}
              </span>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar vídeo'}
                className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition"
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                aria-label="Pantalla completa"
                className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition"
              >
                <Maximize2 size={14} />
              </button>
            </div>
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
