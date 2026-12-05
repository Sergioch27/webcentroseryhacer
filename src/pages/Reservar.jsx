import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Building2,
  Video,
  Check,
  User,
  Mail,
  Phone,
  Lock,
  ShieldCheck,
  Clock,
  MapPin,
} from 'lucide-react'
import { usePsychologist } from '../hooks/usePsychologists'
import SlotPicker from '../components/SlotPicker'
import BookingSummary from '../components/BookingSummary'
import TimezoneBanner from '../components/TimezoneBanner'
import { useBookingStore } from '../lib/store'
import { useTimezoneStore } from '../lib/timezoneStore'
import { validateBooking } from '../lib/validation'
import { showToast } from '../components/Toast'
import { toPeso, getTimezoneLabel } from '../lib/dates'
import { Api, submitTransbankPostForm } from '../lib/api'

const STEPS = [
  { id: 1, label: 'Servicio' },
  { id: 2, label: 'Fecha y hora' },
  { id: 3, label: 'Tus datos' },
  { id: 4, label: 'Confirmar y pagar' },
]

export default function Reservar(){
  const { psicologoId } = useParams()
  const { data: p, isLoading, error, refetch } = usePsychologist(psicologoId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const {
    psicologo, setPsicologo,
    servicio, setServicio,
    fechaHoraIso, setFechaHoraIso,
    paciente, updatePaciente,
  } = useBookingStore()
  const [step, setStep] = useState(() => (servicio && fechaHoraIso ? 3 : servicio ? 2 : 1))
  const [isPaying, setIsPaying] = useState(false)
  const { displayTimezone, isOutsideChile } = useTimezoneStore()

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
        precio: Number(d.precio ?? p?.precio_base ?? 0),
        modalidad
      }))
    )
  }, [p])

  // Si solo existe una combinación o el paciente está fuera de Chile y existe modalidad online, preseleccionar para agilizar
  useEffect(() => {
    if (servicio || !servicios.length) return
    if (servicios.length === 1) {
      setServicio(servicios[0])
      setStep(prev => Math.max(prev, 2))
      return
    }
    if (isOutsideChile) {
      const onlineOption = servicios.find(s => s.modalidad === 'online')
      if (onlineOption) {
        setServicio(onlineOption)
        setStep(prev => Math.max(prev, 2))
      }
    }
  }, [servicio, servicios, setServicio, isOutsideChile])

  const goToReview = () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      return
    }
    setStep(4)
    document.getElementById('paso-4')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
      if (result.status === 'confirmed' || result.bookingStatus === 'confirmada') {
        navigate(`/confirmacion/${result.reservaId}`)
        return
      }
      if (result?.payment?.url && result?.payment?.token) {
        submitTransbankPostForm(result.payment.url, result.payment.token)
        return
      }
      if (result?.redirectUrl) {
        location.assign(result.redirectUrl)
        return
      }
      throw new Error('No se recibió la URL de redirección de Webpay. Intenta nuevamente.')
    } catch (e) {
      const msg = e?.message || 'No se pudo iniciar el pago'
      const isSlotConflict =
        e?.status === 409 ||
        /disponib|ocupad|modalidad|bloque|conflicto|ya fue reserv/i.test(msg)
      if (isSlotConflict) {
        setFechaHoraIso(null)
        setStep(2)
        if (p?.uid) {
          queryClient.invalidateQueries({ queryKey: ['slots', p.uid] })
        }
        showToast(
          `${msg} Por favor elige otro horario disponible para modalidad ${servicio?.modalidad || ''}.`,
          'error'
        )
        document.getElementById('paso-2')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } else {
        showToast(msg, 'error')
      }
    } finally {
      setIsPaying(false)
    }
  }

  if (isLoading) {
    return (
      <div className="container py-10 space-y-6 animate-pulse">
        <div className="h-4 w-36 bg-slate-200 rounded" />
        <div className="h-10 w-80 bg-slate-200 rounded" />
        <div className="grid lg:grid-cols-[1fr_340px] gap-8">
          <div className="card p-6 h-96 bg-slate-100" />
          <div className="card p-6 h-64 bg-slate-100" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-10">
        <div role="alert" className="card p-5 border-red-200 bg-red-50 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>No se pudo cargar la información del profesional: {error.message || 'Error de conexión'}</div>
          <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
        </div>
      </div>
    )
  }

  if (!p) {
    return (
      <div className="container py-12 text-center space-y-3">
        <p className="text-lg font-bold text-surface-fg">Profesional no encontrado.</p>
        <Link to="/psicologos" className="btn btn-outline">Volver al directorio</Link>
      </div>
    )
  }

  const stepDone = {
    1: !!servicio,
    2: !!fechaHoraIso,
    3: Object.keys(validateBooking({ servicio, fechaHoraIso, paciente })).length === 0,
    4: false,
  }
  const canPay = step >= 4 && stepDone[3]

  return (
    <div className="min-h-full">
      <div className="container py-6 sm:py-10">
        {/* Navegación de regreso */}
        <div className="mb-4">
          <Link to={`/psicologos/${p.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-muted hover:text-[#0E8C94] transition-colors">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Volver al perfil de {p.nombre}</span>
          </Link>
        </div>

        {/* Cabecera y Stepper */}
        <header className="mb-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-fg">
                Reserva tu hora con {p.nombre}
              </h1>
              <p className="text-sm text-surface-muted mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                {p.comuna && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} className="text-accent" aria-hidden="true" />
                    {p.ubicacion || p.comuna}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} className="text-brand" aria-hidden="true" />
                  Zona horaria: {getTimezoneLabel(displayTimezone)}
                </span>
              </p>
            </div>
          </div>

          <TimezoneBanner />

          {/* Indicador de pasos */}
          <nav aria-label="Progreso de reserva" className="card p-3 sm:p-4">
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              {STEPS.map(s => {
                const isCompleted = stepDone[s.id]
                const isCurrent = step === s.id
                return (
                  <li
                    key={s.id}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition ${
                      isCurrent
                        ? 'bg-brand/10 text-[#0B7A81] ring-1 ring-brand/30'
                        : isCompleted
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'text-surface-muted'
                    }`}
                  >
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'bg-brand text-white'
                          : 'bg-slate-200 text-slate-600'
                    }`}>
                      {isCompleted ? <Check size={13} aria-hidden="true" /> : s.id}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </li>
                )
              })}
            </ol>
          </nav>
        </header>

        <div className="grid lg:grid-cols-[1fr_360px] gap-7 items-start">
          {/* Flujo de pasos */}
          <section className="space-y-6">
            {/* Paso 1: Servicio */}
            <div className="card p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold ${stepDone[1] ? 'bg-emerald-600 text-white' : 'bg-brand text-white'}`}>
                  {stepDone[1] ? <Check size={16} aria-hidden="true" /> : '1'}
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-surface-fg">Elige modalidad y duración</h2>
                  <p className="text-xs text-surface-muted">Selecciona si prefieres atención presencial en box o videollamada online.</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {servicios.map(s => {
                  const active = servicio?.duracionMin === s.duracionMin && servicio?.modalidad === s.modalidad
                  const isPresencial = s.modalidad === 'presencial'
                  return (
                    <button
                      key={`${s.modalidad}-${s.duracionMin}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (!active) setFechaHoraIso(null)
                        setServicio(s)
                        setStep(2)
                      }}
                      className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        active
                          ? 'border-brand bg-brand/10 ring-2 ring-brand/25 shadow-sm'
                          : 'bg-white border-surface-border hover:border-brand/60 hover:bg-brand/5'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isPresencial ? 'bg-brand/15 text-[#0B7A81]' : 'bg-secondary/15 text-[#6F3FB0]'
                        }`}>
                          {isPresencial ? <Building2 size={18} aria-hidden="true" /> : <Video size={18} aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-surface-fg capitalize">{s.modalidad}</span>
                            {isOutsideChile && s.modalidad === 'online' && (
                              <span className="inline-flex items-center rounded-full bg-[#EFE6FB] text-[#552691] border border-[#A168DE]/35 px-2 py-0.5 text-[10px] font-bold">
                                Recomendado
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-surface-muted">Sesión de {s.duracionMin} minutos</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold text-surface-fg">{toPeso(s.precio)}</div>
                        {active && <span className="text-[11px] font-semibold text-[#0B7A81]">Seleccionado</span>}
                      </div>
                    </button>
                  )
                })}
                {['online', 'presencial']
                  .filter(m => !(p.modalidades || []).includes(m))
                  .map(disabledMod => (
                    <button
                      key={`disabled-${disabledMod}`}
                      type="button"
                      disabled
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 text-left flex items-center justify-between gap-3 opacity-60 cursor-not-allowed"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-10 w-10 rounded-xl bg-slate-200/80 text-slate-400 flex items-center justify-center shrink-0">
                          {disabledMod === 'presencial' ? <Building2 size={18} aria-hidden="true" /> : <Video size={18} aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-500 capitalize">{disabledMod}</div>
                          <div className="text-xs text-slate-400">No disponible con este profesional</div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>

            {/* Paso 2: Fecha y hora */}
            <div id="paso-2" className="card p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold ${stepDone[2] ? 'bg-emerald-600 text-white' : 'bg-brand text-white'}`}>
                  {stepDone[2] ? <Check size={16} aria-hidden="true" /> : '2'}
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-surface-fg">Selecciona fecha y hora</h2>
                  <p className="text-xs text-surface-muted">Los días con horas libres aparecen destacados con un punto turquesa.</p>
                </div>
              </div>
              <SlotPicker
                servicio={servicio}
                psicologoUid={p.uid}
                availableModalities={p.modalidades || []}
                onChangeModality={(nextModality) => {
                  const match =
                    servicios.find(s => s.modalidad === nextModality && s.duracionMin === servicio?.duracionMin) ||
                    servicios.find(s => s.modalidad === nextModality)
                  if (match) {
                    setFechaHoraIso(null)
                    setServicio(match)
                    setStep(2)
                  }
                }}
                value={fechaHoraIso}
                onChange={(v) => {
                  setFechaHoraIso(v)
                  setStep(v ? 3 : 2)
                }}
              />
            </div>

            {/* Paso 3: Datos del paciente */}
            <div className="card p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold ${stepDone[3] ? 'bg-emerald-600 text-white' : 'bg-brand text-white'}`}>
                  {stepDone[3] ? <Check size={16} aria-hidden="true" /> : '3'}
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-surface-fg">Datos del paciente</h2>
                  <p className="text-xs text-surface-muted">Enviaremos la confirmación y recordatorio a tu correo electrónico.</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="pac-nombre" className="label">Nombre completo</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="pac-nombre"
                      type="text"
                      autoComplete="name"
                      className="input pl-10"
                      value={paciente.nombre}
                      onChange={e => updatePaciente({ nombre: e.target.value })}
                      placeholder="Ej. María González Pérez"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pac-email" className="label">Correo electrónico</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="pac-email"
                      type="email"
                      autoComplete="email"
                      className="input pl-10"
                      value={paciente.email}
                      onChange={e => updatePaciente({ email: e.target.value })}
                      placeholder="tucorreo@email.cl"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pac-tel" className="label">Teléfono / WhatsApp</label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="pac-tel"
                      type="tel"
                      autoComplete="tel"
                      className="input pl-10"
                      value={paciente.tel}
                      onChange={e => updatePaciente({ tel: e.target.value })}
                      placeholder="+56 9 1234 5678"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 pt-1">
                  <label htmlFor="cons" className="flex items-start gap-3 rounded-xl bg-[#FAFDFD] border border-surface-border p-3.5 cursor-pointer hover:border-brand/50 transition">
                    <input
                      id="cons"
                      type="checkbox"
                      checked={paciente.consentimiento}
                      onChange={e => updatePaciente({ consentimiento: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
                    />
                    <span className="text-sm text-surface-muted leading-snug">
                      Acepto las políticas de{' '}
                      <Link to="/terminos" className="font-semibold text-[#0E8C94] hover:underline">servicio y cancelación (24 h)</Link>{' '}
                      y la{' '}
                      <Link to="/privacidad" className="font-semibold text-[#0E8C94] hover:underline">política de privacidad</Link>.
                    </span>
                  </label>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <button type="button" onClick={goToReview} className="btn btn-brand px-6">
                  Revisar y continuar al pago
                </button>
              </div>
            </div>

            {/* Paso 4: Revisar y pagar */}
            <div className="card p-5 sm:p-6 border-brand/25" id="paso-4">
              <div className="flex items-center gap-3 mb-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold bg-brand text-white">4</span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-surface-fg">Confirmar y pagar</h2>
                  <p className="text-xs text-surface-muted">Verifica que el horario y los datos estén correctos antes de ir al pago.</p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAFDFD] border border-surface-border p-4">
                <BookingSummary psicologo={p} servicio={servicio} fechaHoraIso={fechaHoraIso} />
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-surface-muted flex items-center gap-1.5">
                  <Lock size={14} className="text-brand shrink-0" aria-hidden="true" />
                  Conexión cifrada · Tu horario se reserva al iniciar el pago
                </span>
                <button
                  type="button"
                  disabled={!canPay || isPaying}
                  onClick={onPayDirect}
                  className="btn btn-brand px-7 py-3 text-base"
                >
                  {isPaying ? 'Iniciando pago seguro...' : `Pagar ${servicio?.precio ? toPeso(servicio.precio) : ''}`}
                </button>
              </div>
            </div>
          </section>

          {/* Barra lateral fija con resumen */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="card p-5">
              <BookingSummary psicologo={p} servicio={servicio} fechaHoraIso={fechaHoraIso} />
            </div>
            <div className="card p-4 bg-white text-xs text-surface-muted flex items-start gap-2.5">
              <ShieldCheck size={16} className="text-secondary shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                ¿Necesitas cambiar tu hora después? Coordina la reprogramación o cancelación directamente con tu psicólogo con al menos 24 horas de anticipación.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
