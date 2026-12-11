import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DateTime } from 'luxon'
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Video,
  Building2,
  User,
  CreditCard,
  RefreshCw,
  Send,
  ShieldCheck,
  Mail,
  Loader2,
  Repeat,
} from 'lucide-react'
import { Api, submitTransbankPostForm } from '../lib/api'
import { CHILE_TZ, toPeso } from '../lib/dates'
import { showToast } from '../components/Toast'
import SeoHead from '../components/SeoHead'

const DAYS_ES = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
}

const FREQ_LABELS = {
  weekly: 'Semanal',
  semanal: 'Semanal',
  biweekly: 'Quincenal',
  quincenal: 'Quincenal',
  monthly: 'Mensual',
  mensual: 'Mensual',
}

const OCC_STATUS_META = {
  programada: { label: 'Programada', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  pendiente_pago: { label: 'Pendiente de pago', cls: 'bg-amber-50 text-amber-900 border-amber-300' },
  pago_en_proceso: { label: 'Pago en proceso', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  pagada: { label: 'Pagada', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  liberada: { label: 'Liberada', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  omitida: { label: 'Omitida', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  reprogramada: { label: 'Reprogramada', cls: 'bg-purple-50 text-purple-800 border-purple-200' },
  cancelada: { label: 'Cancelada', cls: 'bg-red-50 text-red-800 border-red-200' },
}

const REC_STATUS_META = {
  activa: { label: 'Activa', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  pausada: { label: 'Pausada', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
  finalizada: { label: 'Finalizada', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  cancelada: { label: 'Cancelada', cls: 'bg-red-50 text-red-800 border-red-200' },
}

function formatChileSlot(inicioIso, finIso){
  if (!inicioIso) return null
  const start = DateTime.fromISO(inicioIso).setZone(CHILE_TZ).setLocale('es')
  if (!start.isValid) return null
  const datePart = start.toFormat("cccc d 'de' LLLL yyyy")
  const capDate = datePart.charAt(0).toUpperCase() + datePart.slice(1)
  const startTime = start.toFormat('HH:mm')
  if (finIso) {
    const end = DateTime.fromISO(finIso).setZone(CHILE_TZ)
    if (end.isValid) {
      return `${capDate} · ${startTime} – ${end.toFormat('HH:mm')} hrs (Chile)`
    }
  }
  return `${capDate} · ${startTime} hrs (Chile)`
}

function StatusBadge({ status, map = OCC_STATUS_META }){
  const key = String(status || '').toLowerCase()
  const meta = map[key] || { label: status || 'Estado', cls: 'bg-slate-100 text-slate-700 border-slate-300' }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.cls}`}>
      {meta.label}
    </span>
  )
}

function ContactSupportCard({ title, message }){
  return (
    <div className="container py-10 sm:py-14 max-w-xl">
      <SeoHead title="Mis sesiones recurrentes | Centro Ser y Hacer" noIndex />
      <div role="alert" className="card p-6 sm:p-8 text-center space-y-4 border-amber-200">
        <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} aria-hidden="true" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-surface-fg">{title}</h1>
        <p className="text-sm text-surface-muted leading-relaxed">{message}</p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <a
            href="mailto:contacto@centroseryhacer.com?subject=Ayuda%20con%20mis%20sesiones%20recurrentes"
            className="btn btn-brand text-sm"
          >
            <Mail size={16} aria-hidden="true" />
            Contactar a Centro Ser y Hacer
          </a>
          <Link to="/psicologos" className="btn btn-outline text-sm">
            Ir al directorio
          </Link>
        </div>
      </div>
    </div>
  )
}

function mapRecurrenceConflictError(err){
  const code = String(err?.code || err?.data?.code || '').toUpperCase()
  if (code === 'ALREADY_PAID') {
    return {
      phase: 'paid',
      toastType: 'success',
      message: 'Esta sesión ya fue pagada y confirmada anteriormente. No es necesario volver a pagar.',
    }
  }
  if (code === 'PAYMENT_IN_PROGRESS') {
    return {
      phase: 'in_progress',
      toastType: 'info',
      message:
        'Ya existe un pago en proceso para esta sesión. Si ya completaste Webpay, presiona «Verificar estado del pago» o espera unos segundos.',
    }
  }
  if (code === 'SESSION_NO_LONGER_AVAILABLE') {
    return {
      phase: 'unavailable',
      toastType: 'error',
      message:
        'El plazo de pago venció y este horario fue liberado o cancelado. Si necesitas reagendar, contáctanos o solicita un cambio desde tu portal.',
    }
  }
  return {
    phase: 'unavailable',
    toastType: 'error',
    message:
      err?.message ||
      'Esta sesión ya no está disponible para pago (puede haber sido liberada, omitida o cancelada).',
  }
}

/* ============================================================================
 * MODO 1: Pago y confirmación de sesión individual (?occ=<occId>&t=<paymentToken>)
 * ============================================================================ */
function OccurrencePaymentView({ occId, paymentToken, hasTbkReturn }){
  const [phase, setPhase] = useState('loading') // loading | ready | confirming | in_progress | paid | rejected | unavailable | error
  const [occInfo, setOccInfo] = useState(() => {
    try {
      const raw = sessionStorage.getItem(`syhRecOccInfo:${occId}`)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [message, setMessage] = useState('')
  const [reservaId, setReservaId] = useState(null)
  const [busyPay, setBusyPay] = useState(false)
  const payLockRef = useRef(false)

  const refreshOccurrenceSilently = useCallback(async () => {
    try {
      const data = await Api.getRecurrenceOccurrence(occId, paymentToken)
      const occ = data?.occurrence || data?.sesion || data
      if (occ && typeof occ === 'object') {
        setOccInfo(occ)
        if (occ.reservaId) setReservaId(occ.reservaId)
      }
    } catch {
      // Silencioso si el backend no expone GET /sesiones/:occId
    }
  }, [occId, paymentToken])

  const runConfirmPayment = useCallback(async () => {
    setPhase('confirming')
    setMessage('Verificando el resultado de tu pago con Transbank…')
    try {
      const res = await Api.confirmRecurrencePayment(occId, paymentToken)
      sessionStorage.removeItem(`syhRecPending:${occId}`)
      if (res?.ok && res?.status === 'pagada') {
        setReservaId(res.reservaId || null)
        setPhase('paid')
        setMessage(
          res.alreadyPaid
            ? 'Tu sesión recurrente ya se encontraba pagada y confirmada.'
            : '¡Tu pago fue aprobado y tu sesión quedó confirmada!'
        )
        return
      }
      setPhase('rejected')
      setMessage(res?.reason || 'No se pudo confirmar el pago de tu sesión. Puedes reintentarlo.')
    } catch (err) {
      sessionStorage.removeItem(`syhRecPending:${occId}`)
      if (err?.status === 402) {
        setPhase('rejected')
        setMessage(err.message || 'El pago fue rechazado o anulado en Webpay. No se realizó ningún cargo y puedes reintentar.')
        return
      }
      if (err?.status === 409) {
        const mapped = mapRecurrenceConflictError(err)
        setPhase(mapped.phase)
        setMessage(mapped.message)
        await refreshOccurrenceSilently()
        return
      }
      if ([401, 403, 404].includes(err?.status)) {
        setPhase('error')
        setMessage(err.message || 'Este enlace de pago expiró o no es válido.')
        return
      }
      setPhase('rejected')
      setMessage(err?.message || 'Error temporal confirmando el pago. Puedes reintentar.')
    }
  }, [occId, paymentToken])

  useEffect(() => {
    let active = true
    const init = async () => {
      const hadPendingReturn = hasTbkReturn || Boolean(sessionStorage.getItem(`syhRecPending:${occId}`))
      if (hadPendingReturn) {
        await runConfirmPayment()
        return
      }

      // Intentar obtener metadata de la sesión si el backend expone GET /sesiones/:occId
      try {
        const data = await Api.getRecurrenceOccurrence(occId, paymentToken)
        if (!active) return
        const occ = data?.occurrence || data?.sesion || data
        if (occ && typeof occ === 'object') {
          setOccInfo(occ)
          const st = String(occ.status || '').toLowerCase()
          if (st === 'pagada') {
            setReservaId(occ.reservaId || null)
            setPhase('paid')
            setMessage('Esta sesión ya se encuentra pagada y confirmada.')
            return
          }
          if (['liberada', 'cancelada', 'omitida'].includes(st)) {
            setPhase('unavailable')
            setMessage('Esta sesión ya no está disponible para pago.')
            return
          }
        }
        setPhase('ready')
      } catch (err) {
        if (!active) return
        if (err?.status === 401 || err?.status === 403) {
          setPhase('error')
          setMessage(err.message || 'Este enlace de pago no está autorizado o expiró.')
          return
        }
        // Si el backend no tiene GET /sesiones/:occId (404), permitir continuar al botón de pago directamente
        setPhase('ready')
      }
    }
    init()
    return () => { active = false }
  }, [occId, paymentToken, hasTbkReturn, runConfirmPayment])

  const handleStartPayment = async () => {
    if (payLockRef.current || busyPay) return
    payLockRef.current = true
    try {
      setBusyPay(true)
      const res = await Api.initRecurrencePayment(occId, paymentToken)
      if (res?.payment?.url && res?.payment?.token) {
        sessionStorage.setItem(`syhRecPending:${occId}`, '1')
        if (occInfo || res?.payment?.amount) {
          sessionStorage.setItem(
            `syhRecOccInfo:${occId}`,
            JSON.stringify({ ...(occInfo || {}), amount: res.payment.amount || occInfo?.amount, orderId: res.orderId })
          )
        }
        submitTransbankPostForm(res.payment.url, res.payment.token)
        return
      }
      throw new Error('No se recibió el enlace de Webpay. Intenta nuevamente.')
    } catch (err) {
      if (err?.status === 409) {
        const mapped = mapRecurrenceConflictError(err)
        setPhase(mapped.phase)
        setMessage(mapped.message)
        showToast(mapped.message, mapped.toastType)
        await refreshOccurrenceSilently()
        return
      }
      if ([401, 403, 404].includes(err?.status)) {
        setPhase('error')
        setMessage(err.message || 'Este enlace de pago expiró o no es válido.')
        return
      }
      showToast(err?.message || 'No se pudo iniciar el pago con Webpay.', 'error')
    } finally {
      payLockRef.current = false
      setBusyPay(false)
    }
  }

  if (phase === 'error') {
    return (
      <ContactSupportCard
        title="Enlace expirado o inválido"
        message={message || 'No pudimos validar tu enlace de pago. Si necesitas ayuda, contáctanos.'}
      />
    )
  }

  const slotFormatted = formatChileSlot(occInfo?.inicioIso, occInfo?.finIso)
  const isPresencial = occInfo?.modalidad === 'presencial'

  return (
    <div className="container py-10 sm:py-14 max-w-2xl space-y-6">
      <SeoHead title="Pago de sesión recurrente | Centro Ser y Hacer" noIndex />

      <div className="card overflow-hidden border-brand/25 shadow-lg">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Cabecera según fase */}
          {phase === 'loading' || phase === 'confirming' ? (
            <div className="text-center py-6 space-y-3">
              <Loader2 size={36} className="animate-spin text-brand mx-auto" aria-hidden="true" />
              <h1 className="text-xl font-extrabold text-surface-fg">
                {phase === 'confirming' ? 'Confirmando tu pago…' : 'Cargando tu sesión…'}
              </h1>
              <p className="text-sm text-surface-muted">{message || 'Un momento por favor.'}</p>
            </div>
          ) : phase === 'paid' ? (
            <div className="text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 size={30} aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                Sesión confirmada y pagada
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg">
                ¡Gracias! Tu sesión está confirmada
              </h1>
              <p className="text-sm text-surface-muted max-w-md mx-auto">{message}</p>
              {reservaId && (
                <div className="inline-block rounded-xl bg-slate-50 border border-slate-200 px-4 py-2 text-xs font-mono text-slate-700">
                  Código de reserva: <strong>{reservaId}</strong>
                </div>
              )}
            </div>
          ) : phase === 'in_progress' ? (
            <div className="text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
                <Clock size={28} aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800">
                Pago en proceso
              </span>
              <h1 className="text-2xl font-extrabold text-surface-fg">Ya hay un pago en curso</h1>
              <p className="text-sm text-surface-muted max-w-md mx-auto">{message}</p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={runConfirmPayment}
                  className="btn btn-brand text-sm"
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Verificar estado del pago
                </button>
              </div>
            </div>
          ) : phase === 'unavailable' ? (
            <div className="text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
                <AlertTriangle size={28} aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-extrabold text-surface-fg">Sesión no disponible para pago</h1>
              <p className="text-sm text-surface-muted max-w-md mx-auto">{message}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF8F9] border border-brand/25 px-3 py-1 text-xs font-bold text-[#07595F]">
                <CalendarCheck size={13} aria-hidden="true" />
                Sesión recurrente · Centro Ser y Hacer
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg">
                Confirma y paga tu próxima sesión
              </h1>
              <p className="text-sm text-surface-muted">
                Al completar el pago con Webpay tu horario queda confirmado automáticamente.
              </p>
            </div>
          )}

          {/* Aviso de rechazo si phase === 'rejected' */}
          {phase === 'rejected' && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-900">
              <XCircle size={20} className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="font-bold">Pago rechazado o anulado</div>
                <p className="text-xs sm:text-sm text-red-800">{message}</p>
              </div>
            </div>
          )}

          {/* Detalle de la sesión (si tenemos metadata) */}
          {phase !== 'loading' && phase !== 'confirming' && (
            <div className="rounded-2xl bg-[#FAFDFD] border border-surface-border p-4 sm:p-5 space-y-3 text-sm">
              {occInfo?.psicologoNombre && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-surface-border/70">
                  <span className="text-surface-muted flex items-center gap-1.5">
                    <User size={15} className="text-brand" aria-hidden="true" />
                    Profesional
                  </span>
                  <span className="font-bold text-surface-fg">{occInfo.psicologoNombre}</span>
                </div>
              )}
              {slotFormatted && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-surface-border/70">
                  <span className="text-surface-muted flex items-center gap-1.5">
                    <Clock size={15} className="text-accent" aria-hidden="true" />
                    Fecha y hora
                  </span>
                  <span className="font-semibold text-surface-fg text-right">{slotFormatted}</span>
                </div>
              )}
              {occInfo?.modalidad && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-surface-border/70">
                  <span className="text-surface-muted flex items-center gap-1.5">
                    {isPresencial ? <Building2 size={15} className="text-brand" aria-hidden="true" /> : <Video size={15} className="text-secondary" aria-hidden="true" />}
                    Modalidad
                  </span>
                  <span className="font-semibold text-surface-fg capitalize">{occInfo.modalidad}</span>
                </div>
              )}
              {occInfo?.amount > 0 && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-surface-border/70">
                  <span className="text-surface-muted flex items-center gap-1.5">
                    <CreditCard size={15} className="text-brand" aria-hidden="true" />
                    Valor de la sesión
                  </span>
                  <span className="text-lg font-extrabold text-surface-fg">{toPeso(occInfo.amount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-surface-muted">Referencia de sesión</span>
                <span className="font-mono text-xs text-surface-fg">{occId}</span>
              </div>
              {occInfo?.status && phase !== 'paid' && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-surface-muted">Estado actual</span>
                  <StatusBadge status={occInfo.status} />
                </div>
              )}
            </div>
          )}

          {/* Botones de acción */}
          {(phase === 'ready' || phase === 'rejected') && (
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={busyPay}
                onClick={handleStartPayment}
                className="btn btn-brand w-full py-3.5 text-base"
              >
                {busyPay ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    <span>Conectando con Webpay…</span>
                  </>
                ) : (
                  <>
                    {phase === 'rejected' ? <RefreshCw size={18} aria-hidden="true" /> : <CreditCard size={18} aria-hidden="true" />}
                    <span>
                      {phase === 'rejected' ? 'Reintentar pago con Webpay' : 'Pagar y confirmar mi sesión'}
                      {occInfo?.amount > 0 ? ` (${toPeso(occInfo.amount)})` : ''}
                    </span>
                  </>
                )}
              </button>
              <p className="text-xs text-center text-surface-muted flex items-center justify-center gap-1.5">
                <ShieldCheck size={14} className="text-brand shrink-0" aria-hidden="true" />
                Pago seguro a través de Transbank Webpay Plus.
              </p>
            </div>
          )}

          {(phase === 'paid' || phase === 'unavailable') && (
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/" className="btn btn-brand text-sm">
                Ir al inicio
              </Link>
              <a
                href="mailto:contacto@centroseryhacer.com?subject=Consulta%20sesi%C3%B3n%20recurrente"
                className="btn btn-outline text-sm"
              >
                ¿Necesitas ayuda? Contáctanos
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
 * MODO 2: Portal de sesiones recurrentes (?rec=<recurrenceId>&t=<portalToken>)
 * ============================================================================ */
function RecurrencePortalView({ recurrenceId, portalToken }){
  const [loading, setLoading] = useState(true)
  const [errorState, setErrorState] = useState(null)
  const [recurrence, setRecurrence] = useState(null)
  const [sesiones, setSesiones] = useState([])
  const [payingOccId, setPayingOccId] = useState(null)
  const portalPayLockRef = useRef(false)
  const [portalNotice, setPortalNotice] = useState(null)

  const [reqTipo, setReqTipo] = useState('modificar')
  const [reqMensaje, setReqMensaje] = useState('')
  const [sendingReq, setSendingReq] = useState(false)
  const [reqSent, setReqSent] = useState(null)

  const loadPortal = useCallback(async () => {
    try {
      setLoading(true)
      setErrorState(null)
      const data = await Api.getRecurrencePortal(recurrenceId, portalToken)
      setRecurrence(data?.recurrence || null)
      setSesiones(Array.isArray(data?.sesiones) ? data.sesiones : [])
    } catch (err) {
      setErrorState({
        status: err?.status || 500,
        message: err?.message || 'No pudimos cargar tus sesiones recurrentes.',
      })
    } finally {
      setLoading(false)
    }
  }, [recurrenceId, portalToken])

  useEffect(() => {
    loadPortal()
  }, [loadPortal])

  const { upcoming, past } = useMemo(() => {
    const nowMs = Date.now()
    const up = []
    const pa = []
    for (const s of sesiones) {
      const ms = Date.parse(s.inicioIso || 0)
      if (Number.isFinite(ms) && ms >= nowMs - 60 * 60 * 1000) up.push(s)
      else pa.push(s)
    }
    return { upcoming: up, past: pa.reverse() }
  }, [sesiones])

  const handlePayFromPortal = async (sesion) => {
    if (!sesion?.id || !sesion?.paymentToken || portalPayLockRef.current || payingOccId) return
    portalPayLockRef.current = true
    setPortalNotice(null)
    try {
      setPayingOccId(sesion.id)
      sessionStorage.setItem(
        `syhRecOccInfo:${sesion.id}`,
        JSON.stringify({
          ...sesion,
          psicologoNombre: recurrence?.psicologoNombre || '',
        })
      )
      const res = await Api.initRecurrencePayment(sesion.id, sesion.paymentToken)
      if (res?.payment?.url && res?.payment?.token) {
        sessionStorage.setItem(`syhRecPending:${sesion.id}`, '1')
        submitTransbankPostForm(res.payment.url, res.payment.token)
        return
      }
      throw new Error('No se recibió el enlace de pago de Webpay.')
    } catch (err) {
      if (err?.status === 409) {
        const mapped = mapRecurrenceConflictError(err)
        setPortalNotice({ type: mapped.phase === 'paid' ? 'success' : 'warning', text: mapped.message })
        showToast(mapped.message, mapped.toastType)
        await loadPortal()
      } else {
        showToast(err?.message || 'No se pudo iniciar el pago de esta sesión.', 'error')
      }
    } finally {
      portalPayLockRef.current = false
      setPayingOccId(null)
    }
  }

  const handleSubmitRequest = async (e) => {
    e.preventDefault()
    if (!reqMensaje.trim()) {
      showToast('Cuéntanos brevemente qué cambio, pausa o término necesitas.', 'error')
      return
    }
    try {
      setSendingReq(true)
      const res = await Api.submitRecurrenceRequest(recurrenceId, portalToken, {
        tipo: reqTipo,
        mensaje: reqMensaje.trim(),
      })
      setReqSent(res?.solicitud || { tipo: reqTipo })
      setReqMensaje('')
      showToast('Solicitud registrada. Tu psicólogo la revisará pronto.', 'success')
    } catch (err) {
      showToast(err?.message || 'No se pudo enviar tu solicitud.', 'error')
    } finally {
      setSendingReq(false)
    }
  }

  if (loading) {
    return (
      <div className="container py-12 max-w-4xl space-y-4">
        <SeoHead title="Mis sesiones recurrentes | Centro Ser y Hacer" noIndex />
        <div className="card p-8 text-center space-y-3">
          <Loader2 size={32} className="animate-spin text-brand mx-auto" aria-hidden="true" />
          <p className="text-sm text-surface-muted">Cargando tu acuerdo y próximas sesiones…</p>
        </div>
      </div>
    )
  }

  if (errorState) {
    return (
      <ContactSupportCard
        title={[401, 403, 404].includes(errorState.status) ? 'Enlace expirado o inválido' : 'Error al cargar tus sesiones'}
        message={errorState.message}
      />
    )
  }

  const dayLabel = DAYS_ES[recurrence?.dayOfWeek] || ''
  const freqLabel = FREQ_LABELS[String(recurrence?.frequency || '').toLowerCase()] || recurrence?.frequency || 'Recurrente'

  const renderSessionRow = (s) => {
    const canPay = Boolean(s.paymentToken && ['programada', 'pendiente_pago'].includes(String(s.status || '').toLowerCase()))
    const isPres = s.modalidad === 'presencial'
    return (
      <div
        key={s.id}
        className="rounded-2xl border border-surface-border/80 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-surface-fg">
              {formatChileSlot(s.inicioIso, s.finIso) || s.inicioIso}
            </span>
            <StatusBadge status={s.status} />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-surface-muted">
            <span className="inline-flex items-center gap-1 capitalize">
              {isPres ? <Building2 size={13} className="text-brand" aria-hidden="true" /> : <Video size={13} className="text-secondary" aria-hidden="true" />}
              {s.modalidad || 'Online'}
            </span>
            {s.amount > 0 && <span className="font-bold text-surface-fg">{toPeso(s.amount)}</span>}
          </div>
        </div>

        {canPay && (
          <button
            type="button"
            disabled={Boolean(payingOccId)}
            onClick={() => handlePayFromPortal(s)}
            className="btn btn-brand text-xs sm:text-sm px-4 py-2 min-h-[40px] shrink-0"
          >
            {payingOccId === s.id ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                <span>Conectando…</span>
              </>
            ) : (
              <>
                <CreditCard size={15} aria-hidden="true" />
                <span>Pagar y confirmar</span>
              </>
            )}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="container py-8 sm:py-12 max-w-4xl space-y-6">
      <SeoHead title="Mis sesiones recurrentes | Centro Ser y Hacer" noIndex />

      {/* Resumen del acuerdo */}
      <section className="card overflow-hidden border-brand/25">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B7A81]">
                <Repeat size={13} aria-hidden="true" />
                Acuerdo de sesiones recurrentes
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg mt-0.5">
                Mis sesiones con {recurrence?.psicologoNombre || 'tu psicólogo'}
              </h1>
            </div>
            <StatusBadge status={recurrence?.status || 'activa'} map={REC_STATUS_META} />
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-sm pt-2">
            <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5">
              <div className="text-xs text-surface-muted">Frecuencia</div>
              <div className="font-bold text-surface-fg mt-0.5">{freqLabel}</div>
            </div>
            <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5">
              <div className="text-xs text-surface-muted">Horario habitual</div>
              <div className="font-bold text-surface-fg mt-0.5">
                {[dayLabel, recurrence?.startTime ? `${recurrence.startTime} hrs` : ''].filter(Boolean).join(' · ') || 'Acordado'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFDFD] border border-surface-border/70 p-3.5">
              <div className="text-xs text-surface-muted">Modalidad</div>
              <div className="font-bold text-surface-fg capitalize mt-0.5">{recurrence?.modalidad || 'Online'}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Próximas sesiones */}
      <section className="card p-6 space-y-4">
        <h2 className="text-lg font-bold text-surface-fg flex items-center gap-2">
          <CalendarClock size={19} className="text-brand" aria-hidden="true" />
          Próximas sesiones ({upcoming.length})
        </h2>
        {portalNotice && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
              portalNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            {portalNotice.text}
          </div>
        )}
        {upcoming.length === 0 ? (
          <p className="text-sm text-surface-muted">No hay próximas sesiones programadas en este momento.</p>
        ) : (
          <div className="space-y-3">{upcoming.map(renderSessionRow)}</div>
        )}
      </section>

      {/* Sesiones pasadas */}
      {past.length > 0 && (
        <section className="card p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-surface-fg">
            Historial de sesiones ({past.length})
          </h2>
          <div className="space-y-3">{past.map(renderSessionRow)}</div>
        </section>
      )}

      {/* Solicitud de cambio, pausa o término */}
      <section className="card p-6 space-y-4 border-secondary/25">
        <div>
          <h2 className="text-lg font-bold text-surface-fg">Solicitar cambio, pausa o término</h2>
          <p className="text-xs sm:text-sm text-surface-muted mt-0.5">
            Tu solicitud quedará registrada y sujeta a aprobación de tu psicólogo.
          </p>
        </div>

        {reqSent ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-sm text-emerald-900">
            <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-bold">¡Solicitud registrada con éxito!</div>
              <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                Tu profesional revisará tu solicitud de <strong>{reqSent.tipo}</strong> y se pondrá en contacto contigo.
              </p>
              <button
                type="button"
                onClick={() => setReqSent(null)}
                className="mt-2 text-xs font-bold text-emerald-800 underline"
              >
                Enviar otra solicitud
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            <div>
              <label className="label">Tipo de solicitud</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'modificar', label: 'Modificar horario' },
                  { id: 'pausar', label: 'Pausar acuerdo' },
                  { id: 'finalizar', label: 'Finalizar sesiones' },
                ].map((opt) => {
                  const active = reqTipo === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setReqTipo(opt.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition ${
                        active
                          ? 'border-[#A168DE] bg-[#EFE6FB] text-[#552691]'
                          : 'border-surface-border bg-white text-surface-muted hover:border-secondary/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="rec-req-msg" className="label">Detalle de tu solicitud</label>
              <textarea
                id="rec-req-msg"
                rows={3}
                maxLength={500}
                required
                className="input"
                value={reqMensaje}
                onChange={(e) => setReqMensaje(e.target.value)}
                placeholder="Ej. Me gustaría cambiar el horario de los jueves a las 18:00 o pausar por dos semanas…"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={sendingReq} className="btn btn-brand px-6">
                {sendingReq ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    <span>Enviando…</span>
                  </>
                ) : (
                  <>
                    <Send size={15} aria-hidden="true" />
                    <span>Enviar solicitud</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

export default function MisSesionesRecurrentes(){
  const [params] = useSearchParams()
  const occId = (params.get('occ') || '').trim()
  const recId = (params.get('rec') || '').trim()
  const token = (params.get('t') || params.get('token') || '').trim()
  const hasTbkReturn = Boolean(params.get('token_ws') || params.get('TBK_TOKEN'))

  if (occId && token) {
    return <OccurrencePaymentView occId={occId} paymentToken={token} hasTbkReturn={hasTbkReturn} />
  }

  if (recId && token) {
    return <RecurrencePortalView recurrenceId={recId} portalToken={token} />
  }

  return (
    <ContactSupportCard
      title="Enlace incompleto o inválido"
      message="Para revisar o pagar tus sesiones recurrentes, abre el enlace personalizado que enviamos a tu correo electrónico desde Centro Ser y Hacer."
    />
  )
}
