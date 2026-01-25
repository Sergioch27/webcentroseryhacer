import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { usePsychologist } from '../hooks/usePsychologists'
import SlotPicker from '../components/SlotPicker'
import BookingSummary from '../components/BookingSummary'
import { useBookingStore } from '../lib/store'
import { useCreateBooking } from '../hooks/useCreateBooking'
import { validateBooking, isEmail } from '../lib/validation'
import { showToast } from '../components/Toast'
import { addMinutes, toPeso } from '../lib/dates'
import { Api } from '../lib/api'
import { db } from '../lib/firebase'
import { sendBookingEmails } from '../lib/email'

// Usamos proxy de Vite (`/pago-api`) para evitar CORS en dev
const PAYMENT_ENDPOINT = '/pago-api/iniciar_pago'
const PAYMENT_TOKEN = '1db446ec47b6f3cf4b044056ffd4a70407e6a0f3911c5dce3f7950d3d68f5960'
const PAYMENT_CLIENT = { commerceCode: '597052985393', APIKey: 'b748fd77-cce4-483f-89c7-a7dd3c807a7b' }
const PAYMENT_SERVICE_NAME = 'Sesion Psicoterapia Individual'
const PAYMENT_COMERCIO = 'Josegregorio Canga'
const PAYMENT_RUT = '25904073-6'
const PAYMENT_CALLBACK = 'https://hook.us2.make.com/83jgm4jgpyktwfpikud7pky13d9uwvyl'
const getPaymentSummaryUrl = () => `${location.origin}/reserva/resumen`

const normalizeEmail = (email) => (email || '').trim().toLowerCase()

async function fetchPacienteByEmail(email){
  if (!db || !email) return null
  try {
    const q = query(collection(db, 'pacientes'), where('email', '==', email))
    const snap = await getDocs(q)
    const doc = snap?.docs?.[0]
    return doc ? { id: doc.id, ...doc.data() } : null
  } catch (err){
    console.warn('fetchPacienteByEmail error', err)
    return null
  }
}

function buildFichaLink(email){
  const base = import.meta.env.VITE_FICHA_URL || import.meta.env.VITE_FICHA_FORM_URL
  if (base) return `${base}${base.includes('?') ? '&' : '?'}email=${encodeURIComponent(email)}`
  return `${location.origin}/reserva/resumen?email=${encodeURIComponent(email)}`
}

async function sendFichaEmail({ to, nombre, fichaLink }){
  const subject = 'Completa tu ficha de ingreso'
  const saludo = nombre ? `Hola ${nombre},` : 'Hola,'
  const body = `${saludo}\n\nPara continuar con tu atencion necesitamos que completes tu ficha de ingreso: ${fichaLink}\n\nGracias.`
  const html = `<p>${saludo}</p><p>Para continuar con tu atencion necesitamos que completes tu ficha de ingreso:</p><p><a href="${fichaLink}">${fichaLink}</a></p><p>Gracias.</p>`
  const webhook = import.meta.env.VITE_EMAIL_WEBHOOK || import.meta.env.VITE_EMAIL_HOOK

  if (webhook){
    try {
      await fetch(webhook, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ to, subject, text: body, html }) })
      return { sent: true, via: 'webhook' }
    } catch (err){
      console.warn('sendFichaEmail webhook error', err)
    }
  }

  // Fallback local: guarda en localStorage para ver el email simulado
  try {
    const outboxRaw = localStorage.getItem('devEmailOutbox')
    const outbox = outboxRaw ? JSON.parse(outboxRaw) : []
    const item = { to, subject, body, fichaLink, createdAt: new Date().toISOString() }
    outbox.push(item)
    localStorage.setItem('devEmailOutbox', JSON.stringify(outbox))
    console.info('DEV EMAIL (mock) guardado en devEmailOutbox', item)
    showToast('Email de ficha generado (modo local)', 'success')
  } catch (err){
    console.warn('sendFichaEmail local fallback error', err)
  }
  return { sent: true, via: 'local' }
}

async function ensureFichaEmail(paciente){
  const email = normalizeEmail(paciente?.email)
  if (!isEmail(email)) return { alreadyExists: false }
  const exists = await fetchPacienteByEmail(email)
  if (exists) return { alreadyExists: true }
  const fichaLink = buildFichaLink(email)
  await sendFichaEmail({ to: email, nombre: paciente?.nombre, fichaLink })
  return { alreadyExists: false, fichaLink }
}

export default function Reservar(){
  const { psicologoId } = useParams()
  const { data: p } = usePsychologist(psicologoId)
  const navigate = useNavigate()
  const {
    psicologo, setPsicologo,
    servicio, setServicio,
    fechaHoraIso, setFechaHoraIso,
    paciente, updatePaciente,
    reset
  } = useBookingStore()
  const [step, setStep] = useState(1)
  const [isPaying, setIsPaying] = useState(false)
  const createBooking = useCreateBooking()

  useEffect(() => { if (p) setPsicologo(p); return () => {} }, [p, setPsicologo])

  const servicios = useMemo(() => (p?.duraciones||[]).map(d => ({ duracionMin: d.minutos, precio: d.precio, modalidad: (p.modalidades?.[0]||'online') })), [p])

  const onConfirm = async () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      return
    }
    await ensureFichaEmail(paciente)
    try {
      const payload = {
        psicologoUid: psicologo.uid,
        pacienteNombre: paciente.nombre,
        pacienteEmail: paciente.email,
        pacienteTel: paciente.tel,
        servicio: { duracionMin: servicio.duracionMin, precio: servicio.precio, modalidad: servicio.modalidad },
        inicioIso: fechaHoraIso,
        finIso: addMinutes(fechaHoraIso, servicio.duracionMin).toISO(),
        timezone: 'America/Santiago',
        estado: 'confirmada',
        origen: 'web_public'
      }
      // Zoom meeting (handled ideally in backend). Here we request via proxy if enabled and modalidad online.
      if (import.meta.env.VITE_ZOOM_ENABLED === 'true' && payload.servicio.modalidad === 'online'){
        const zm = await Api.createZoomMeeting({ topic: `Sesion con ${psicologo.nombre}`, startIso: payload.inicioIso, durationMin: payload.servicio.duracionMin })
        payload.meetingUrl = zm.joinUrl
      }

      // Payment gate (Transbank) - redirect and finish booking on return
      if (import.meta.env.VITE_TBK_ENABLED === 'true'){
        const tbPayload = {
          modo: import.meta.env.VITE_TBK_MODO || 'PRODUCCION',
          cliente: {
            commerceCode: import.meta.env.VITE_TBK_COMMERCE_CODE || '',
            APIKey: import.meta.env.VITE_TBK_API_KEY || ''
          },
          id: `pre_${Date.now()}`,
          serviceName: 'Sesion Psicoterapia Individual',
          amount: payload.servicio.precio,
          comercio: import.meta.env.VITE_TBK_COMERCIO || '',
          rut_comercio: import.meta.env.VITE_TBK_RUT_COMERCIO || '',
          UrlService: `${location.origin}/pago/resultado`
        }
        // Persist pending booking to complete after return
        localStorage.setItem('pendingBooking', JSON.stringify(payload))
        const { redirectUrl } = await Api.initPayment(tbPayload)
        location.href = redirectUrl
        return
      }

      // No payment: create immediately
      const res = await createBooking.mutateAsync(payload)
      const fullBooking = {
        ...payload,
        id: res.reservaId,
        reservaId: res.reservaId,
        psicologoNombre: psicologo?.nombre || p?.nombre,
      }
      void sendBookingEmails({ booking: fullBooking, psicologo: psicologo || p })
        .catch(err => console.warn('sendBookingEmails error', err))
      reset()
      navigate(`/confirmacion/${res.reservaId}`)
    } catch (e){
      showToast(e.message || 'Error al confirmar la reserva', 'error')
    }
  }

  const goToReview = () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      return
    }
    setStep(4)
  }

  const onPayDirect = async () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      setStep(Math.max(step, 3))
      return
    }
    await ensureFichaEmail(paciente)

    const externalId = paciente?.tel?.replace(/\D/g, '') || `pre_${Date.now()}`
    const payload = {
      psicologoUid: psicologo.uid,
      pacienteNombre: paciente.nombre,
      pacienteEmail: paciente.email,
      pacienteTel: paciente.tel,
      servicio: { duracionMin: servicio.duracionMin, precio: servicio.precio, modalidad: servicio.modalidad },
      inicioIso: fechaHoraIso,
      finIso: addMinutes(fechaHoraIso, servicio.duracionMin).toISO(),
      timezone: 'America/Santiago',
      estado: 'pendiente_pago',
      origen: 'web_public'
    }

    // Persistimos para crear la reserva al volver del pago
    localStorage.setItem('pendingBooking', JSON.stringify(payload))

    // Pago directo usando el servicio pagospsicologos
    const pagoPayload = {
      modo: 'INTEGRACION',
      cliente: PAYMENT_CLIENT,
      id: externalId,
      serviceName: PAYMENT_SERVICE_NAME,
      amount: payload.servicio.precio,
      comercio: PAYMENT_COMERCIO,
      rut_comercio: PAYMENT_RUT,
      UrlService: import.meta.env.VITE_PAGO_CALLBACK || PAYMENT_CALLBACK,
      chatUrl: getPaymentSummaryUrl()
    }

    try {
      setIsPaying(true)
      const res = await fetch(PAYMENT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-token': PAYMENT_TOKEN
        },
        body: JSON.stringify(pagoPayload)
      })
      const contentType = res.headers.get('content-type') || ''
      if (!res.ok){
        showToast('No se pudo iniciar el pago (Transbank)', 'error')
        return
      }
      if (contentType.includes('application/json')){
        const data = await res.json()
        const redirectUrl = data.redirectUrl || (data.url && data.token ? `${data.url}?token_ws=${data.token}` : null) || data.url || data.redirect
        if (redirectUrl){ location.href = redirectUrl; return }
      }
      const text = await res.text()
      const match = text.match(/https?:\/\/[^\s"']+/)
      if (match?.[0]){ location.href = match[0]; return }
      // Fallback: continuar flujo local en modo integracion
      location.href = `/pago/resultado?status=APROBADO&mock=1`
    } catch (e){
      showToast('Error de red al iniciar pago', 'error')
    } finally {
      setIsPaying(false)
    }
  }

  if (!p) return <div className="container py-10 text-sm text-surface-muted">Cargando...</div>

  const canPay = step >= 4

  return (
    <div className="relative overflow-hidden bg-slate-50">
      <div className="pointer-events-none absolute -top-24 right-[-80px] h-64 w-64 rounded-full bg-brand/15 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-40 -left-24 h-72 w-72 rounded-full bg-secondary/15 blur-3xl" aria-hidden="true" />
      <div className="container relative z-10 py-10">
        <header className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand shadow-sm">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Reserva tu sesion
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h1 className="text-3xl md:text-4xl font-semibold text-surface">Reservar con {p.nombre}</h1>
              <p className="mt-2 text-sm text-surface-muted">Selecciona servicio, fecha y datos para confirmar tu sesion. Todo queda guardado y recibiras un email con el detalle.</p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                {p.modalidades?.length ? <span className="rounded-full bg-brand/10 px-3 py-1 text-brand">{p.modalidades.join(', ')}</span> : null}
                {p.comuna ? <span className="rounded-full bg-secondary/10 px-3 py-1 text-secondary">{p.comuna}</span> : null}
                {p.idiomas?.length ? <span className="rounded-full bg-accent/10 px-3 py-1 text-accent">{p.idiomas.join(', ')}</span> : null}
              </div>
            </div>
            <div className="card p-5 bg-white/90 border border-surface-border/70 shadow-lg backdrop-blur">
              <div className="flex items-start gap-4">
                <img src={p.fotoUrl} alt={p.nombre} className="h-16 w-16 rounded-full object-cover ring-2 ring-white" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-surface">{p.enfoques?.join(', ')}</div>
                  <div className="text-sm text-surface-muted">Especialidades: {p.especialidades?.join(', ')}</div>
                  <div className="text-sm text-surface-muted">Modalidad: {p.modalidades?.join(', ')} | Comuna: {p.comuna}</div>
                  {p.idiomas?.length ? <div className="text-sm text-surface-muted">Idiomas: {p.idiomas.join(', ')}</div> : null}
                </div>
                <div className="text-right">
                  <div className="text-xs text-surface-muted">Desde</div>
                  <div className="text-lg font-semibold text-surface">{toPeso(p.precio_base)}</div>
                </div>
              </div>
              <p className="text-sm text-surface-muted mt-3">{p.bio}</p>
            </div>
          </div>
        </header>

        <div className="grid md:grid-cols-[1fr_340px] gap-8">
          <section className="flex flex-col gap-6">
            <div className="card p-5 bg-white/90 border border-surface-border/70 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white text-xs font-semibold">1</span>
                <h3 className="font-semibold text-surface">Servicio</h3>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {servicios.map(s => {
                  const active = servicio?.duracionMin === s.duracionMin
                  return (
                    <button key={s.duracionMin} onClick={()=>{ setServicio(s); setStep(2) }} className={`p-3 rounded-lg border text-left transition shadow-sm ${active ? 'border-brand bg-brand/10 ring-1 ring-brand/30 shadow' : 'bg-white hover:border-brand hover:bg-brand/5'}`}>
                      <div className="font-medium">{s.modalidad} - {s.duracionMin} min</div>
                      <div className="text-surface-muted text-sm">{toPeso(s.precio)}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="card p-5 bg-white/90 border border-surface-border/70 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white text-xs font-semibold">2</span>
                <h3 className="font-semibold text-surface">Fecha y hora</h3>
              </div>
              <SlotPicker psicologoUid={p.uid} value={fechaHoraIso} onChange={(v)=>{ setFechaHoraIso(v); setStep(3) }} />
            </div>

            <div className="card p-5 bg-white/90 border border-surface-border/70 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white text-xs font-semibold">3</span>
                <h3 className="font-semibold text-surface">Datos del paciente</h3>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <div className="label">Nombre</div>
                  <input className="input" value={paciente.nombre} onChange={e=>updatePaciente({nombre:e.target.value})} placeholder="Tu nombre" />
                </div>
                <div>
                  <div className="label">Email</div>
                  <input className="input" value={paciente.email} onChange={e=>updatePaciente({email:e.target.value})} placeholder="tucorreo@email.cl" />
                </div>
                <div>
                  <div className="label">Telefono</div>
                  <input className="input" value={paciente.tel} onChange={e=>updatePaciente({tel:e.target.value})} placeholder="+56 9 ..." />
                </div>
                <div className="flex items-center gap-2 mt-6">
                  <input id="cons" type="checkbox" checked={paciente.consentimiento} onChange={e=>updatePaciente({consentimiento:e.target.checked})} className="rounded border-surface-border" />
                  <label htmlFor="cons" className="text-sm">Acepto las politicas de <a href="/terminos" className="text-brand hover:underline">servicio</a> y <a href="/privacidad" className="text-brand hover:underline">privacidad</a>.</label>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-3">
                <button onClick={goToReview} className="btn btn-brand">Continuar al paso 4</button>
              </div>
            </div>

            <div className="card p-5 bg-white/90 border border-surface-border/70 shadow-sm" id="paso-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white text-xs font-semibold">4</span>
                <h3 className="font-semibold text-surface">Revisar y pagar</h3>
              </div>
              <div className="text-sm text-surface-muted mb-3">Revisa tu reserva y continua al pago seguro.</div>
              <BookingSummary psicologo={p} servicio={servicio} fechaHoraIso={fechaHoraIso} />
              <div className="mt-4 flex justify-end">
                <button disabled={!canPay || isPaying} onClick={onPayDirect} className="btn btn-brand disabled:opacity-50">
                  {isPaying ? 'Redirigiendo...' : 'Pagar'}
                </button>
              </div>
            </div>
          </section>
          <aside className="space-y-4 md:sticky md:top-6 h-fit">
            <div className="card p-4 bg-white/90 border border-surface-border/70 shadow-sm">
              <BookingSummary psicologo={p} servicio={servicio} fechaHoraIso={fechaHoraIso} />
            </div>
            <div className="card p-4 text-xs text-surface-muted bg-brand/10 border border-brand/20">Recibiras un email con el detalle de la reserva y un enlace para modificar/cancelar si es necesario.</div>
          </aside>
        </div>
      </div>
    </div>
  )
}
