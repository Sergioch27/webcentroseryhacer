import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import {
  Star,
  ShieldCheck,
  MessageSquarePlus,
  CheckCircle2,
  Building2,
  Video,
  Sparkles,
  Lock,
  Mail,
} from 'lucide-react'
import ReviewStars from './ReviewStars'
import { usePsychologistReviews } from '../hooks/usePsychologists'
import { Api } from '../lib/api'
import { TZ } from '../lib/dates'
import { showToast } from './Toast'

const REVIEW_TAG_LABELS = {
  empatia: 'Empatía y calidez',
  puntualidad: 'Puntualidad',
  claridad: 'Claridad terapéutica',
  escucha: 'Escucha activa',
  espacio: 'Espacio cómodo',
  recomendado: 'Lo recomendaría',
}

const RATING_LABELS = {
  1: 'Muy mala',
  2: 'Regular',
  3: 'Buena',
  4: 'Muy buena',
  5: 'Excelente',
}

const DISPLAY_MODES = [
  { id: 'anonymous', label: 'Anónimo', example: 'Paciente verificado' },
  { id: 'initials', label: 'Solo iniciales', example: 'Ej. M. G.' },
  { id: 'first_name', label: 'Primer nombre', example: 'Ej. María G.' },
]

function formatReviewDate(iso){
  if (!iso) return ''
  const dt = DateTime.fromISO(iso, { zone: TZ }).setLocale('es')
  if (!dt.isValid) return ''
  return dt.toFormat("d 'de' LLLL yyyy")
}

const INITIAL_VISIBLE_REVIEWS = 3

function scoreReviewRelevance(rev){
  const textLen = String(rev?.comment || '').trim().length
  const ratingScore = Number(rev?.rating || 0) * 10
  const hasGoodComment = textLen >= 40 ? 30 : textLen > 0 ? 12 : 0
  const verifiedBonus = rev?.verified !== false ? 8 : 0
  const dateTs = rev?.createdAtIso ? Date.parse(rev.createdAtIso) || 0 : 0
  return { primary: ratingScore + hasGoodComment + verifiedBonus, dateTs, textLen }
}

export default function PsychologistReviews({ psicologo }){
  const queryClient = useQueryClient()
  const { data, isLoading, error, refetch } = usePsychologistReviews(psicologo?.id)

  const [formOpen, setFormOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [selectedTags, setSelectedTags] = useState([])
  const [modality, setModality] = useState(psicologo?.modalidades?.[0] || 'online')
  const [comment, setComment] = useState('')
  const [email, setEmail] = useState('')
  const [displayMode, setDisplayMode] = useState('initials')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_REVIEWS)

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_REVIEWS)
  }, [psicologo?.id])

  const summary = data?.summary || {
    ratingAvg: Number(psicologo?.ratingAvg || 0),
    ratingCount: Number(psicologo?.ratingCount || 0),
    distribution: psicologo?.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    topTags: psicologo?.ratingTags || [],
  }
  const items = useMemo(() => {
    const raw = Array.isArray(data?.items) ? data.items : []
    return [...raw].sort((a, b) => {
      const sa = scoreReviewRelevance(a)
      const sb = scoreReviewRelevance(b)
      if (sb.primary !== sa.primary) return sb.primary - sa.primary
      if (sb.dateTs !== sa.dateTs) return sb.dateTs - sa.dateTs
      return sb.textLen - sa.textLen
    })
  }, [data?.items])

  const activeStarValue = hoverRating || rating

  const toggleTag = (tagId) => {
    setSelectedTags(prev => {
      if (prev.includes(tagId)) return prev.filter(t => t !== tagId)
      if (prev.length >= 4) return prev
      return [...prev, tagId]
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (rating < 1 || rating > 5) {
      setFormError('Selecciona una puntuación entre 1 y 5 estrellas.')
      return
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Ingresa el correo electrónico con el que te atendiste o reservaste.')
      return
    }
    try {
      setSubmitting(true)
      await Api.createReview(psicologo.id, {
        rating,
        email: email.trim(),
        comment: comment.trim(),
        tags: selectedTags,
        modality,
        displayMode,
      })
      setSubmitted(true)
      setFormOpen(false)
      setRating(0)
      setSelectedTags([])
      setComment('')
      setEmail('')
      showToast('¡Gracias! Tu valoración verificada fue publicada.', 'success')
      queryClient.invalidateQueries({ queryKey: ['psicologo-reviews', psicologo.id] })
      queryClient.invalidateQueries({ queryKey: ['psicologo', psicologo.id] })
      queryClient.invalidateQueries({ queryKey: ['psicologos'] })
    } catch (err) {
      setFormError(err.message || 'No se pudo enviar tu valoración.')
    } finally {
      setSubmitting(false)
    }
  }

  const distributionRows = useMemo(() => {
    const total = summary.ratingCount || 0
    return [5, 4, 3, 2, 1].map(star => {
      const count = Number(summary.distribution?.[star] || 0)
      const pct = total > 0 ? Math.round((count / total) * 100) : 0
      return { star, count, pct }
    })
  }, [summary])

  return (
    <section id="valoraciones" className="card p-6 space-y-6 scroll-mt-28">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-surface-fg flex items-center gap-2">
            <Star size={19} className="text-amber-400" fill="currentColor" aria-hidden="true" />
            Valoraciones de pacientes
          </h2>
          <p className="text-xs sm:text-sm text-surface-muted mt-0.5">
            Opiniones verificadas con correo de atención para cuidar la confianza y privacidad clínica.
          </p>
        </div>
        {!submitted && (
          <button
            type="button"
            onClick={() => { setFormOpen(v => !v); setFormError('') }}
            className={`btn text-xs sm:text-sm shrink-0 ${formOpen ? 'btn-outline' : 'btn-brand'}`}
          >
            <MessageSquarePlus size={16} aria-hidden="true" />
            <span>{formOpen ? 'Cerrar formulario' : 'Valorar atención'}</span>
          </button>
        )}
      </div>

      {/* Confirmación reciente */}
      {submitted && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold">¡Valoración publicada con éxito!</div>
            <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
              Gracias por compartir tu experiencia. Tu opinión ayuda a otros pacientes a elegir profesional con tranquilidad.
            </p>
          </div>
        </div>
      )}

      {/* Formulario de valoración verificada */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-brand/25 bg-[#FAFDFD] p-5 space-y-5">
          <div className="flex items-start gap-2.5 text-xs text-[#0B7A81] bg-brand/10 border border-brand/20 rounded-xl p-3">
            <Lock size={15} className="shrink-0 mt-0.5 text-brand" aria-hidden="true" />
            <span>
              Tu correo se valida de forma privada contra los registros de atención con <strong>{psicologo.nombre}</strong> y <strong>nunca se muestra</strong> ni se comparte públicamente.
            </span>
          </div>

          {/* Selector de estrellas */}
          <div className="space-y-2">
            <span className="label">1. ¿Cómo evaluarías tu experiencia general?</span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Puntuación de 1 a 5 estrellas">
                {[1, 2, 3, 4, 5].map(star => {
                  const filled = star <= activeStarValue
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'} - ${RATING_LABELS[star]}`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1.5 rounded-xl hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand transition"
                    >
                      <Star
                        size={30}
                        className={filled ? 'text-amber-400 scale-105 transition-transform' : 'text-slate-300'}
                        fill={filled ? 'currentColor' : 'transparent'}
                        strokeWidth={1.6}
                      />
                    </button>
                  )
                })}
              </div>
              {activeStarValue > 0 && (
                <span className="text-sm font-bold text-surface-fg bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                  {activeStarValue}.0 · {RATING_LABELS[activeStarValue]}
                </span>
              )}
            </div>
          </div>

          {/* Aspectos destacados */}
          <div className="space-y-2">
            <span className="label">2. ¿Qué aspectos destacarías? <span className="text-xs font-normal text-surface-muted">(opcional, hasta 4)</span></span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(REVIEW_TAG_LABELS).map(([tagId, label]) => {
                const active = selectedTags.includes(tagId)
                return (
                  <button
                    key={tagId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tagId)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                      active
                        ? 'bg-brand text-white border-brand shadow-sm'
                        : 'bg-white text-surface-fg border-surface-border hover:border-brand/60'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Modalidad + Privacidad */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="label">3. Modalidad de tu atención</span>
              <div className="grid grid-cols-2 gap-2">
                {['presencial', 'online'].map(m => {
                  const active = modality === m
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setModality(m)}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold capitalize transition ${
                        active ? 'border-brand bg-brand/10 text-[#0B7A81]' : 'bg-white border-surface-border text-surface-muted hover:border-brand/50'
                      }`}
                    >
                      {m === 'presencial' ? <Building2 size={15} aria-hidden="true" /> : <Video size={15} aria-hidden="true" />}
                      {m}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="rev-email" className="label">4. Tu correo de paciente (verificación)</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="rev-email"
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.cl"
                  className="input pl-10"
                />
              </div>
            </div>
          </div>

          {/* Cómo mostrar nombre */}
          <div className="space-y-2">
            <span className="label">5. ¿Cómo prefieres aparecer en tu opinión?</span>
            <div className="grid sm:grid-cols-3 gap-2">
              {DISPLAY_MODES.map(mode => {
                const active = displayMode === mode.id
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDisplayMode(mode.id)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active ? 'border-brand bg-brand/10 ring-1 ring-brand/25' : 'bg-white border-surface-border hover:border-brand/50'
                    }`}
                  >
                    <div className="text-xs font-bold text-surface-fg">{mode.label}</div>
                    <div className="text-[11px] text-surface-muted">{mode.example}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Comentario */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="rev-comment" className="text-sm font-medium text-surface-fg">
                6. Comentario breve <span className="text-xs font-normal text-surface-muted">(opcional)</span>
              </label>
              <span className="text-xs text-surface-muted">{comment.length}/600</span>
            </div>
            <textarea
              id="rev-comment"
              rows={3}
              maxLength={600}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Comparte cómo te sentiste en tus sesiones, sin incluir datos clínicos sensibles..."
              className="input min-h-[96px] resize-y"
            />
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-800">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-outline text-sm">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="btn btn-brand px-6 text-sm">
              {submitting ? 'Verificando y publicando...' : 'Publicar valoración'}
            </button>
          </div>
        </form>
      )}

      {/* Resumen estadístico con desglose por estrellas */}
      {summary.ratingCount > 0 && (
        <div className="grid sm:grid-cols-[180px_1fr] gap-6 items-center rounded-2xl bg-[#F7FAFA] border border-surface-border/70 p-5">
          <div className="text-center sm:border-r sm:border-surface-border/70 sm:pr-5 space-y-1.5">
            <div className="text-4xl font-extrabold text-surface-fg leading-none">
              {Number(summary.ratingAvg || 0).toFixed(1)}
            </div>
            <ReviewStars value={summary.ratingAvg} count={summary.ratingCount} size="md" showCount={false} />
            <div className="text-xs font-medium text-surface-muted">
              {summary.ratingCount} {summary.ratingCount === 1 ? 'valoración verificada' : 'valoraciones verificadas'}
            </div>
          </div>

          <div className="space-y-2">
            {distributionRows.map(row => (
              <div key={row.star} className="flex items-center gap-3 text-xs">
                <span className="w-10 font-semibold text-surface-fg inline-flex items-center gap-1 shrink-0">
                  {row.star} <Star size={12} className="text-amber-400" fill="currentColor" aria-hidden="true" />
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 overflow-hidden" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-surface-muted font-medium shrink-0">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Atributos más valorados */}
      {summary.topTags?.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-surface-muted flex items-center gap-1.5">
            <Sparkles size={13} className="text-brand" aria-hidden="true" />
            Lo que más destacan sus pacientes
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.topTags.map(t => (
              <span key={t.id} className="badge text-xs py-1 px-3">
                {REVIEW_TAG_LABELS[t.id] || t.id}
                <span className="ml-1 font-bold text-[#0E8C94]">· {t.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Listado de opiniones */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse" aria-label="Cargando valoraciones">
          <div className="h-24 rounded-2xl bg-slate-100" />
          <div className="h-24 rounded-2xl bg-slate-100" />
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-center justify-between gap-3">
          <span>No pudimos cargar las opiniones en este momento.</span>
          <button type="button" onClick={() => refetch()} className="btn btn-outline text-xs py-1.5 min-h-[34px]">
            Reintentar
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-surface-border bg-[#FAFDFD] p-6 text-center space-y-2">
          <div className="text-sm font-bold text-surface-fg">Aún no hay valoraciones publicadas</div>
          <p className="text-xs sm:text-sm text-surface-muted max-w-md mx-auto">
            Si ya te atendiste con {psicologo.nombre}, puedes dejar la primera valoración verificada con tu correo (incluso de forma anónima).
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.slice(0, visibleCount).map((rev, idx) => {
            const authorLabel = String(rev?.authorLabel || rev?.authorInitials || 'Paciente verificado').trim() || 'Paciente verificado'
            const initials = String(rev?.initials || authorLabel.slice(0, 2)).toUpperCase()
            return (
            <article key={rev?.id || `rev-${idx}`} className="rounded-2xl border border-surface-border/80 bg-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-brand/10 text-[#0B7A81] font-bold text-xs flex items-center justify-center shrink-0" aria-hidden="true">
                    {authorLabel === 'Paciente verificado' ? <ShieldCheck size={16} /> : initials}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-surface-fg flex flex-wrap items-center gap-1.5">
                      <span>{authorLabel}</span>
                      {rev.verified && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <ShieldCheck size={11} aria-hidden="true" />
                          Verificado
                        </span>
                      )}
                      {(rev.source === 'doctoralia' || rev.sourceLabel) && (
                        <span className="inline-flex items-center text-[11px] font-semibold text-[#0B7A81] bg-[#E6F7F8] border border-brand/30 px-2 py-0.5 rounded-full">
                          {rev.sourceLabel || 'Doctoralia'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-surface-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {rev.createdAtIso && <span>{formatReviewDate(rev.createdAtIso)}</span>}
                      {rev.service && rev.service !== 'Otro' && (
                        <span>· {rev.service}</span>
                      )}
                      {rev.modality && (
                        <span className="capitalize">· Atención {rev.modality}</span>
                      )}
                    </div>
                  </div>
                </div>
                <ReviewStars value={rev.rating} count={1} size="sm" showCount={false} />
              </div>

              {rev.comment && (
                <p className="text-sm text-surface-fg/90 leading-relaxed whitespace-pre-line">
                  {rev.comment}
                </p>
              )}

              {rev.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rev.tags.map(tagId => (
                    <span key={tagId} className="badge-neutral text-[11px]">
                      {REVIEW_TAG_LABELS[tagId] || tagId}
                    </span>
                  ))}
                </div>
              )}
            </article>
            )
          })}

          {(items.length > visibleCount || visibleCount > INITIAL_VISIBLE_REVIEWS) && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {items.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(c => c + 6)}
                  className="btn btn-outline text-xs sm:text-sm"
                >
                  Ver más valoraciones ({items.length - visibleCount} restantes)
                </button>
              )}
              {visibleCount > INITIAL_VISIBLE_REVIEWS && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(INITIAL_VISIBLE_REVIEWS)}
                  className="btn btn-outline text-xs sm:text-sm"
                >
                  Ver menos
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
