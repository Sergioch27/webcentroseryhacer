import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { usePsychologist } from '../hooks/usePsychologists'
import SlotPicker from '../components/SlotPicker'
import BookingSummary from '../components/BookingSummary'
import { useBookingStore } from '../lib/store'
import { validateBooking } from '../lib/validation'
import { showToast } from '../components/Toast'
import { toPeso } from '../lib/dates'
import { Api } from '../lib/api'

export default function Reservar(){
  const { psicologoId } = useParams()
  const { data: p, isLoading, error, refetch } = usePsychologist(psicologoId)
  const navigate = useNavigate()
  const {
    psicologo, setPsicologo,
    servicio, setServicio,
    fechaHoraIso, setFechaHoraIso,
    paciente, updatePaciente,
  } = useBookingStore()
  const [step, setStep] = useState(() => (servicio && fechaHoraIso ? 3 : servicio ? 2 : 1))
  const [isPaying, setIsPaying] = useState(false)

  useEffect(() => {
    if (p) setPsicologo(p)
  }, [p, setPsicologo])

  const servicios = useMemo(() => {
    const duraciones = Array.isArray(p?.duraciones) && p.duraciones.length
      ? p.duraciones
      : (p?.precio_base ? [{ minutos: 50, precio: p.precio_base }] : [])
    const modalidades = Array.isArray(p?.modalidades) && p.modalidades.length
      ? p.modalidades
      : ['online']
    return modalidades.flatMap(modalidad =>
      duraciones.map(d => ({
        duracionMin: Number(d.minutos),
        precio: d.precio,
        modalidad
      }))
    )
  }, [p])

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
    try {
      setIsPaying(true)
      const payload = {
        psicologoUid: psicologo.uid,
        pacienteNombre: paciente.nombre,
        pacienteEmail: paciente.email,
        pacienteTel: paciente.tel,
        servicio: { duracionMin: servicio.duracionMin, modalidad: servicio.modalidad },
        inicioIso: fechaHoraIso,
        booking_origin: 'centro_paciente',
      }
      const result = await Api.createBooking(payload)
      if (result.status === 'confirmed') { navigate(`/confirmacion/${result.reservaId}`); return }
      if (!result.redirectUrl) throw new Error('La prerreserva venció o requiere revisión del Centro.')
      location.assign(result.redirectUrl)
    } catch (e) {
      showToast(e.message || 'No se pudo iniciar el pago', 'error')
    } finally {
      setIsPaying(false)
    }
  }

  if (isLoading) return <div className="container py-10 text-sm text-surface-muted">Cargando...</div>
  if (error) {
    return (
      <div className="container py-10">
        <div role="alert" className="card p-4 border border-red-200 bg-red-50 text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>No se pudo cargar la información del profesional: {error.message || 'Error de conexión'}</div>
          <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
        </div>
      </div>
    )
  }
  if (!p) return <div className="container py-10 text-sm text-surface-muted">Profesional no encontrado.</div>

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
                  const active = servicio?.duracionMin === s.duracionMin && servicio?.modalidad === s.modalidad
                  return (
                    <button
                      key={`${s.modalidad}-${s.duracionMin}`}
                      type="button"
                      onClick={()=>{ setServicio(s); setStep(2) }}
                      className={`p-3 rounded-lg border text-left transition shadow-sm ${active ? 'border-brand bg-brand/10 ring-1 ring-brand/30 shadow' : 'bg-white hover:border-brand hover:bg-brand/5'}`}
                    >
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
              <SlotPicker servicio={servicio} psicologoUid={p.uid} value={fechaHoraIso} onChange={(v)=>{ setFechaHoraIso(v); setStep(3) }} />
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
