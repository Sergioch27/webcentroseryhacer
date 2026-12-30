import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DateTime } from 'luxon'
import { getPsychologistPath } from '../lib/slugs'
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
  IdCard,
  CreditCard,
  FileText,
  Upload,
  ExternalLink,
  Copy,
  X,
  AlertCircle,
  BookOpen,
  LogIn,
  LogOut,
  UserCheck,
  AlertTriangle,
} from 'lucide-react'
import { usePsychologist } from '../hooks/usePsychologists'
import { useSlots } from '../hooks/useSlots'
import { usePrivateTariffQuote } from '../hooks/usePrivateTariffQuote'
import SlotPicker from '../components/SlotPicker'
import BookingSummary from '../components/BookingSummary'
import TimezoneBanner from '../components/TimezoneBanner'
import SeoHead from '../components/SeoHead'
import FonasaGuideModal, { CENTRO_RUT_FONASA } from '../components/FonasaGuideModal'
import PatientAuthModal from '../components/PatientAuthModal'
import ejemploBonoImg from '../assets/ejemplo-bono-fonasa.jpg'
import { useBookingStore } from '../lib/store'
import { useAuthStore } from '../lib/authStore'
import { useTimezoneStore } from '../lib/timezoneStore'
import { validateBooking, formatRut, isValidChileanRut } from '../lib/validation'
import {
  classifyTariffError,
  formatClp,
  hasQuotePriceChanged,
  isQuoteExpired,
} from '../lib/tariffHelpers'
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
  const [fonasaBonoFile, setFonasaBonoFile] = useState(null) // { fileName, mimeType, size, dataBase64 }
  const [fonasaSlotNotice, setFonasaSlotNotice] = useState('')
  const [showFonasaGuide, setShowFonasaGuide] = useState(false)
  const [showFolioHelp, setShowFolioHelp] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [priceChangeNotice, setPriceChangeNotice] = useState(null) // { previousPrice, nextPrice, quoteId }
  const { displayTimezone, isOutsideChile } = useTimezoneStore()
  const authUser = useAuthStore((s) => s.user)
  const authConfigured = useAuthStore((s) => s.configured)
  const signOut = useAuthStore((s) => s.signOut)
  const isAuthenticated = Boolean(authUser?.uid)
  const isFonasa = paciente?.prevision === 'fonasa'
  const rutEntered = Boolean(paciente?.rut && paciente.rut.trim().length > 0)
  const rutValid = isValidChileanRut(paciente?.rut)

  useEffect(() => {
    if (p) setPsicologo(p)
  }, [p, setPsicologo])

  // Cuando el consultante inicia sesión, sincronizar su correo para que coincida con la cotización autorizada
  useEffect(() => {
    if (!authUser?.email) return
    if (String(paciente?.email || '').trim().toLowerCase() !== authUser.email) {
      updatePaciente({ email: authUser.email })
    }
    if (!paciente?.nombre && authUser.displayName) {
      updatePaciente({ nombre: authUser.displayName })
    }
  }, [authUser?.email, authUser?.displayName, paciente?.email, paciente?.nombre, updatePaciente])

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

  // Verificar anticipadamente si el profesional tiene horas habilitadas para FONASA (próximos 30 días)
  const fonasaCheckParams = useMemo(() => {
    const activeSrv = servicio || servicios[0]
    if (!p?.uid && !p?.id) return null
    if (!activeSrv) return null
    const start = DateTime.now().setZone(displayTimezone).startOf('day')
    return {
      from: start.toISO(),
      to: start.plus({ days: 29 }).endOf('day').toISO(),
      duration: activeSrv.duracionMin,
      modality: activeSrv.modalidad,
      fonasa: true,
    }
  }, [p?.uid, p?.id, servicio, servicios, displayTimezone])

  const {
    data: fonasaCheckData,
    isLoading: fonasaCheckLoading,
    error: fonasaCheckError,
  } = useSlots(fonasaCheckParams ? (p?.uid || p?.id) : null, fonasaCheckParams)

  // Cotización tarifaria centralizada (solo consultante autenticado + Particular/Isapre)
  const shouldQuotePrivateTariff = Boolean(isAuthenticated && !isFonasa && p?.uid && servicio?.modalidad)
  const {
    data: tariffQuote,
    isLoading: tariffQuoteLoading,
    isFetching: tariffQuoteFetching,
    error: tariffQuoteErrorObj,
    refetch: refetchTariffQuote,
  } = usePrivateTariffQuote({
    psicologoUid: p?.uid || '',
    modalidad: servicio?.modalidad || '',
    duracionMin: servicio?.duracionMin || 50,
    fechaHoraIso,
    enabled: shouldQuotePrivateTariff,
  })

  const tariffErrorInfo = tariffQuoteErrorObj ? classifyTariffError(tariffQuoteErrorObj) : null
  const tariffErrorMsg = tariffErrorInfo?.message || ''
  const isTariffBusy = shouldQuotePrivateTariff && (tariffQuoteLoading || tariffQuoteFetching)
  // Fail-closed: si está autenticado en Particular/Isapre, nunca pagar sin cotización válida del servidor
  const hasValidPrivateTariff = !shouldQuotePrivateTariff || Boolean(tariffQuote?.quoteId && !tariffQuoteErrorObj)
  const effectivePayAmount = shouldQuotePrivateTariff
    ? (tariffQuote?.finalPrice ?? null)
    : (servicio?.precio ?? null)

  // Si cambia profesional, servicio, previsión o usuario, limpiar cualquier aviso pendiente de cambio de precio
  useEffect(() => {
    setPriceChangeNotice(null)
  }, [p?.uid, servicio?.modalidad, servicio?.duracionMin, isFonasa, authUser?.uid])

  const fonasaChecked = Boolean(fonasaCheckParams && !fonasaCheckLoading && !fonasaCheckError)
  const fonasaSlotTimestamps = useMemo(() => {
    const set = new Set()
    const nowMs = Date.now()
    for (const s of fonasaCheckData?.slots || []) {
      const ts = Date.parse(s.start)
      if (Number.isFinite(ts) && ts > nowMs) set.add(ts)
    }
    return set
  }, [fonasaCheckData?.slots])
  const hasFonasaSlots = !fonasaChecked || fonasaSlotTimestamps.size > 0

  // Si el profesional no tiene horas FONASA disponibles en esta modalidad, volver a Particular / Isapre
  useEffect(() => {
    if (fonasaChecked && !hasFonasaSlots && isFonasa) {
      updatePaciente({ prevision: 'particular' })
      setFechaHoraIso(null)
      setFonasaSlotNotice('')
    }
  }, [fonasaChecked, hasFonasaSlots, isFonasa, updatePaciente, setFechaHoraIso])

  // Si el paciente eligió FONASA y ya traía un horario previo: conservarlo si es elegible para FONASA;
  // si NO es elegible, limpiarlo y guiar al Paso 2 con aviso claro.
  useEffect(() => {
    if (!isFonasa || !fonasaChecked || !hasFonasaSlots || !fechaHoraIso) return
    const selectedTs = Date.parse(fechaHoraIso)
    if (Number.isFinite(selectedTs) && !fonasaSlotTimestamps.has(selectedTs)) {
      setFechaHoraIso(null)
      setStep(2)
      setFonasaSlotNotice('El horario seleccionado previamente no está habilitado para Bono FONASA. Selecciona un horario disponible para FONASA.')
    }
  }, [isFonasa, fonasaChecked, hasFonasaSlots, fechaHoraIso, fonasaSlotTimestamps, setFechaHoraIso])

  const handleSelectFonasaFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    const extMap = {
      '.pdf': 'application/pdf',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    }
    const lowerName = String(file.name || '').toLowerCase()
    const matchedExt = Object.keys(extMap).find(ext => lowerName.endsWith(ext))
    const resolvedMime = file.type || (matchedExt ? extMap[matchedExt] : '')
    if (!allowed.includes(resolvedMime)) {
      showToast('Solo se aceptan archivos PDF, JPG, PNG o WebP.', 'error')
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('El archivo del bono no debe superar los 5 MB.', 'error')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const resultStr = String(reader.result || '')
      const base64 = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr
      setFonasaBonoFile({
        fileName: file.name,
        mimeType: resolvedMime,
        size: file.size,
        dataBase64: base64,
      })
    }
    reader.onerror = () => {
      showToast('No se pudo leer el archivo seleccionado.', 'error')
    }
    reader.readAsDataURL(file)
  }

  const goToReview = () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente, fonasaBonoFile })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      if (errors.fechaHoraIso) {
        setStep(2)
        if (isFonasa) {
          setFonasaSlotNotice('Selecciona un horario habilitado para Bono FONASA antes de continuar.')
        }
        document.getElementById('paso-2')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }
    setFonasaSlotNotice('')
    setStep(4)
    document.getElementById('paso-4')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const onPayDirect = async () => {
    const errors = validateBooking({ servicio, fechaHoraIso, paciente, fonasaBonoFile })
    if (Object.keys(errors).length){
      showToast(Object.values(errors)[0], 'error')
      setStep(Math.max(step, 3))
      return
    }

    // Fail-closed: si está autenticado en Particular/Isapre y falló la cotización, impedir pago
    if (shouldQuotePrivateTariff) {
      if (priceChangeNotice) {
        showToast('Confirma el nuevo valor informado antes de continuar al pago.', 'error')
        return
      }
      if (!tariffQuote?.quoteId || tariffQuoteErrorObj) {
        showToast(
          tariffErrorMsg || 'No pudimos verificar tu tarifa autorizada. Reintenta la cotización antes de pagar.',
          'error'
        )
        return
      }
    }

    let activeQuote = tariffQuote
    try {
      setIsPaying(true)

      // Si la cotización venció antes de pagar, solicitar una nueva y exigir aceptación si cambió el precio
      if (shouldQuotePrivateTariff && isQuoteExpired(activeQuote)) {
        const refreshed = await refetchTariffQuote()
        const freshQuote = refreshed?.data
        if (!freshQuote?.quoteId) {
          throw new Error('Tu cotización expiró y no pudimos actualizarla. Intenta nuevamente.')
        }
        if (hasQuotePriceChanged(activeQuote, freshQuote)) {
          setPriceChangeNotice({
            previousPrice: activeQuote.finalPrice,
            nextPrice: freshQuote.finalPrice,
            quoteId: freshQuote.quoteId,
          })
          showToast(
            `Tu tarifa se actualizó a ${formatClp(freshQuote.finalPrice)}. Revisa y confirma el nuevo valor para continuar.`,
            'error'
          )
          return
        }
        activeQuote = freshQuote
      }

      const payload = {
        psicologoUid: psicologo.uid,
        pacienteNombre: paciente.nombre,
        pacienteRut: formatRut(paciente.rut),
        pacienteEmail: isAuthenticated && authUser?.email ? authUser.email : paciente.email,
        pacienteTel: paciente.tel,
        tipoPago: isFonasa ? 'fonasa' : 'particular',
        prevision: isFonasa ? 'fonasa' : 'particular',
        ...(!isFonasa && activeQuote?.quoteId ? { quoteId: activeQuote.quoteId } : {}),
        ...(isFonasa && fonasaBonoFile
          ? {
              fonasaBono: {
                folio: String(paciente.fonasaFolio || '').trim(),
                fileName: fonasaBonoFile.fileName,
                mimeType: fonasaBonoFile.mimeType,
                size: fonasaBonoFile.size,
                dataBase64: fonasaBonoFile.dataBase64,
              },
            }
          : {}),
        servicio: { duracionMin: servicio.duracionMin, modalidad: servicio.modalidad },
        inicioIso: fechaHoraIso,
        booking_origin: 'centro_paciente',
      }
      const result = await Api.createBooking(payload)
      const isFonasaResponse =
        result?.tipoPago === 'fonasa' ||
        result?.status === 'pending_fonasa' ||
        result?.bookingStatus === 'pendiente_validacion_fonasa' ||
        result?.paymentStatus === 'pendiente_validacion_fonasa'

      if (
        result.status === 'confirmed' ||
        result.bookingStatus === 'confirmada' ||
        isFonasaResponse
      ) {
        if (result?.reservaId && result?.accessToken) {
          navigate(`/pago/resultado?ref=${encodeURIComponent(result.reservaId)}&t=${encodeURIComponent(result.accessToken)}`)
          return
        }
        navigate(`/confirmacion/${result.reservaId}`)
        return
      }

      // Bloqueo de seguridad: una reserva FONASA JAMÁS debe redirigir a Transbank/Webpay
      if (isFonasa) {
        throw new Error(
          'El servidor aún no tiene habilitada la recepción de reservas FONASA sin Transbank. Actualiza el backend del Panel Admin antes de confirmar con bono FONASA.'
        )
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
      const classified = classifyTariffError(e)
      if (shouldQuotePrivateTariff && classified.shouldRequote) {
        const refreshed = await refetchTariffQuote().catch(() => null)
        const freshQuote = refreshed?.data
        if (freshQuote?.quoteId && activeQuote && hasQuotePriceChanged(activeQuote, freshQuote)) {
          setPriceChangeNotice({
            previousPrice: activeQuote.finalPrice,
            nextPrice: freshQuote.finalPrice,
            quoteId: freshQuote.quoteId,
          })
          showToast(
            `El valor de tu sesión cambió a ${formatClp(freshQuote.finalPrice)}. Acepta el nuevo valor para continuar.`,
            'error'
          )
          return
        }
        showToast(classified.message, 'error')
        return
      }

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
    3: Object.keys(validateBooking({ servicio, fechaHoraIso, paciente, fonasaBonoFile })).length === 0,
    4: false,
  }
  const canPay =
    step >= 4 &&
    stepDone[3] &&
    (isFonasa || (!isTariffBusy && hasValidPrivateTariff && !priceChangeNotice))

  return (
    <div className="min-h-full">
      <SeoHead
        title={`Reservar hora con ${p.nombre} | Centro Ser y Hacer`}
        description="Reserva de consulta psicológica en línea."
        noIndex
      />
      <div className="container py-6 sm:py-10">
        {/* Navegación de regreso */}
        <div className="mb-4">
          <Link to={getPsychologistPath(p)} className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-muted hover:text-[#0E8C94] transition-colors">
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

          {/* Acceso opcional de consultante para verificar tarifa de continuidad o personalizada */}
          {authConfigured && !isFonasa && (
            <div className="rounded-2xl border border-brand/25 bg-[#F0FAFB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand/15 text-[#0B7A81] shrink-0">
                      <UserCheck size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 text-xs sm:text-sm">
                      <span className="font-bold text-surface-fg">Sesión activa: </span>
                      <span className="text-[#0B7A81] font-semibold truncate">{authUser.email}</span>
                      <span className="block text-[11px] text-surface-muted">
                        Tu tarifa se verifica automáticamente con el profesional seleccionado.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut()
                      setPriceChangeNotice(null)
                      showToast('Sesión cerrada. Se mostrará la tarifa pública vigente.', 'success')
                    }}
                    className="btn btn-outline text-xs py-1.5 min-h-[34px] shrink-0"
                  >
                    <LogOut size={13} aria-hidden="true" />
                    <span>Cambiar cuenta / Salir</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="text-xs sm:text-sm text-surface-fg leading-snug">
                    <strong className="text-[#0B7A81]">¿Ya te atiendes en Centro Ser y Hacer?</strong>{' '}
                    <span className="text-surface-muted">
                      Inicia sesión para verificar si cuentas con tarifa de continuidad o personalizada con este profesional.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="btn btn-outline border-brand/40 text-[#0B7A81] hover:bg-brand/10 text-xs py-1.5 min-h-[36px] shrink-0"
                  >
                    <LogIn size={14} aria-hidden="true" />
                    <span>Iniciar sesión</span>
                  </button>
                </>
              )}
            </div>
          )}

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

              {/* Selector de previsión / tipo de pago */}
              <div className="mb-4 pb-4 border-b border-surface-border/70">
                <div className="text-xs font-bold uppercase tracking-wide text-surface-muted mb-2">
                  Previsión / Medio de pago
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={!isFonasa}
                    onClick={() => {
                      if (isFonasa) {
                        updatePaciente({ prevision: 'particular' })
                        setFonasaSlotNotice('')
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                      !isFonasa
                        ? 'border-brand bg-brand/10 ring-1 ring-brand/30'
                        : 'border-surface-border bg-white hover:border-brand/50'
                    }`}
                  >
                    <span className="h-9 w-9 rounded-lg bg-brand/15 text-[#0B7A81] flex items-center justify-center shrink-0">
                      <CreditCard size={17} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-surface-fg">Particular / Isapre</div>
                      <div className="text-[11px] text-surface-muted">Pago Webpay + boleta reembolsable</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={isFonasa}
                    disabled={fonasaChecked && !hasFonasaSlots}
                    onClick={() => {
                      if (fonasaChecked && !hasFonasaSlots) return
                      if (!isFonasa) {
                        updatePaciente({ prevision: 'fonasa' })
                        if (fechaHoraIso && fonasaChecked) {
                          const selectedTs = Date.parse(fechaHoraIso)
                          if (Number.isFinite(selectedTs) && !fonasaSlotTimestamps.has(selectedTs)) {
                            setFechaHoraIso(null)
                            setStep(2)
                            setFonasaSlotNotice('Selecciona un horario habilitado para Bono FONASA.')
                            document.getElementById('paso-2')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          } else {
                            setFonasaSlotNotice('')
                          }
                        }
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                      fonasaChecked && !hasFonasaSlots
                        ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed opacity-75'
                        : isFonasa
                          ? 'border-secondary bg-secondary/10 ring-1 ring-secondary/30'
                          : 'border-surface-border bg-white hover:border-secondary/50'
                    }`}
                  >
                    <span className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                      fonasaChecked && !hasFonasaSlots
                        ? 'bg-slate-200/80 text-slate-400'
                        : 'bg-secondary/15 text-[#552691]'
                    }`}>
                      <FileText size={17} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className={`text-sm font-bold ${fonasaChecked && !hasFonasaSlots ? 'text-slate-500' : 'text-surface-fg'}`}>
                        FONASA (Bono MLE)
                      </div>
                      <div className={`text-[11px] ${fonasaChecked && !hasFonasaSlots ? 'text-amber-700 font-semibold' : 'text-surface-muted'}`}>
                        {fonasaCheckLoading
                          ? 'Verificando horas FONASA…'
                          : fonasaChecked && !hasFonasaSlots
                            ? 'No hay horas FONASA disponibles'
                            : 'Compra tu bono y adjúntalo aquí'}
                      </div>
                    </div>
                  </button>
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
                        {isFonasa ? (
                          <div className="inline-flex items-center rounded-full bg-[#EFE6FB] text-[#552691] border border-[#A168DE]/35 px-2.5 py-0.5 text-xs font-bold">
                            Bono FONASA
                          </div>
                        ) : active && shouldQuotePrivateTariff && tariffQuote ? (
                          <div>
                            {tariffQuote.adjustment > 0 && (
                              <div className="text-[11px] text-surface-muted line-through tabular-nums">
                                {formatClp(tariffQuote.publicPrice)}
                              </div>
                            )}
                            <div className="text-base font-extrabold text-surface-fg tabular-nums">
                              {formatClp(tariffQuote.finalPrice)}
                            </div>
                          </div>
                        ) : (
                          <div className="text-base font-extrabold text-surface-fg tabular-nums">{toPeso(s.precio)}</div>
                        )}
                        {active && <div className="text-[11px] font-semibold text-[#0B7A81] mt-0.5">Seleccionado</div>}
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
              {fonasaSlotNotice && (
                <div role="alert" className="mb-4 rounded-xl border border-secondary/35 bg-secondary/10 px-3.5 py-2.5 text-xs font-semibold text-[#552691] flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{fonasaSlotNotice}</span>
                </div>
              )}
              <SlotPicker
                servicio={servicio}
                psicologoUid={p.uid}
                fonasaOnly={isFonasa}
                availableModalities={p.modalidades || []}
                onChangeModality={(nextModality) => {
                  const match =
                    servicios.find(s => s.modalidad === nextModality && s.duracionMin === servicio?.duracionMin) ||
                    servicios.find(s => s.modalidad === nextModality)
                  if (match) {
                    setFechaHoraIso(null)
                    setFonasaSlotNotice('')
                    setServicio(match)
                    setStep(2)
                  }
                }}
                value={fechaHoraIso}
                onChange={(v) => {
                  setFechaHoraIso(v)
                  if (v) setFonasaSlotNotice('')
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
                <div>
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
                  <label htmlFor="pac-rut" className="label flex items-center justify-between gap-2">
                    <span>RUT del paciente</span>
                    {rutEntered && (
                      <span className={`text-[11px] font-semibold ${rutValid ? 'text-emerald-700' : 'text-red-600'}`}>
                        {rutValid ? 'RUT válido' : 'RUT inválido'}
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <IdCard size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="pac-rut"
                      type="text"
                      inputMode="text"
                      maxLength={12}
                      className={`input pl-10 ${
                        rutEntered && !rutValid
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : rutValid
                            ? 'border-emerald-400'
                            : ''
                      }`}
                      value={paciente.rut || ''}
                      onChange={e => updatePaciente({ rut: formatRut(e.target.value) })}
                      placeholder="12.345.678-9"
                      aria-invalid={rutEntered && !rutValid}
                    />
                  </div>
                  <p className="text-[11px] text-surface-muted mt-1">
                    Necesario para emitir tu boleta electrónica.
                  </p>
                </div>

                <div>
                  <label htmlFor="pac-email" className="label flex items-center justify-between gap-2">
                    <span>Correo electrónico</span>
                    {isAuthenticated && !isFonasa && (
                      <span className="text-[11px] font-semibold text-[#0B7A81]">Vinculado a tu sesión</span>
                    )}
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="pac-email"
                      type="email"
                      autoComplete="email"
                      readOnly={Boolean(isAuthenticated && !isFonasa)}
                      className={`input pl-10 ${isAuthenticated && !isFonasa ? 'bg-slate-50 text-slate-700 cursor-not-allowed' : ''}`}
                      value={isAuthenticated && !isFonasa ? authUser.email : paciente.email}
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

                {isFonasa && (
                  <div className="sm:col-span-2 rounded-2xl border border-secondary/35 bg-[#F7F3FD] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-[#552691] flex items-center gap-2">
                        <FileText size={16} aria-hidden="true" />
                        Instrucciones para reservar con Bono FONASA
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowFonasaGuide(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-secondary/40 text-[#552691] px-3 py-1.5 text-xs font-bold hover:bg-secondary/10 transition"
                        >
                          <BookOpen size={13} aria-hidden="true" />
                          <span>Ver guía paso a paso</span>
                        </button>
                        <a
                          href="https://beneficiarios.fonasa.cl"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6F3FB0] text-white px-3 py-1.5 text-xs font-bold hover:bg-[#552691] transition"
                        >
                          <span>Ir a Mi Fonasa</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    <ol className="text-xs text-slate-700 space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>
                        Ingresa a <strong>Mi Fonasa</strong> con tu ClaveÚnica y selecciona <strong>Comprar Bono → Compra de Bonos Web</strong>.
                      </li>
                      <li>
                        Busca <strong>Por RUT de Institución</strong> con el RUT{' '}
                        <code className="px-1.5 py-0.5 rounded bg-white border border-secondary/30 font-bold text-[#552691]">
                          {CENTRO_RUT_FONASA}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(CENTRO_RUT_FONASA)
                            showToast('RUT de Centro Ser y Hacer copiado', 'success')
                          }}
                          className="inline-flex items-center gap-1 ml-1.5 text-[11px] font-bold text-[#552691] hover:underline"
                        >
                          <Copy size={11} aria-hidden="true" /> Copiar
                        </button>
                        {' '}y código de prestación{' '}
                        <code className="px-1.5 py-0.5 rounded bg-white border border-brand/30 font-bold text-[#07595F]">
                          0902002
                        </code>{' '}
                        (Psicoterapia Individual).
                      </li>
                      <li>
                        Una vez comprado, ingresa el <strong>N.º de folio</strong> y <strong>adjunta el PDF o captura del bono</strong> aquí abajo.
                      </li>
                    </ol>

                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <label htmlFor="pac-folio" className="block text-xs font-bold text-surface-fg">
                            N.º de folio del bono *
                          </label>
                          <div
                            className="relative inline-flex items-center"
                            onMouseEnter={() => setShowFolioHelp(true)}
                            onMouseLeave={() => setShowFolioHelp(false)}
                          >
                            <button
                              type="button"
                              onClick={() => setShowFolioHelp(v => !v)}
                              aria-label="Ver dónde está el número de folio en el bono FONASA"
                              aria-expanded={showFolioHelp}
                              className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-[#6F3FB0] text-white hover:bg-[#552691] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition"
                            >
                              <AlertCircle size={13} aria-hidden="true" />
                            </button>

                            {showFolioHelp && (
                              <div
                                role="tooltip"
                                className="absolute z-40 bottom-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mb-2 w-72 sm:w-80 rounded-2xl bg-white border border-secondary/35 shadow-2xl p-3 text-left"
                              >
                                <div className="text-xs font-extrabold text-[#552691] mb-1.5">
                                  ¿Dónde está el N.º de folio?
                                </div>
                                <img
                                  src={ejemploBonoImg}
                                  alt="Ejemplo de bono FONASA señalando el número de folio arriba a la derecha"
                                  className="w-full h-auto rounded-lg border border-slate-200 mb-2"
                                />
                                <p className="text-[11px] text-slate-600 leading-snug">
                                  Lo encuentras en la <strong>esquina superior derecha</strong> de tu bono (donde dice <code>N° ...</code>).
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowFolioHelp(false)
                                    setShowFonasaGuide(true)
                                  }}
                                  className="mt-1.5 text-[11px] font-bold text-[#0D8E96] hover:underline"
                                >
                                  Ver guía detallada paso a paso →
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <input
                          id="pac-folio"
                          type="text"
                          required
                          className="input text-sm"
                          value={paciente.fonasaFolio || ''}
                          onChange={e => updatePaciente({ fonasaFolio: e.target.value.replace(/\s+/g, '') })}
                          placeholder="Ej. 425453281"
                        />
                        <p className="text-[11px] text-surface-muted mt-1">
                          Obligatorio para que el profesional active tu bono en FONASA.
                        </p>
                      </div>

                      <div>
                        <label htmlFor="pac-bono" className="block text-xs font-bold text-surface-fg mb-1">
                          Adjuntar bono comprado (PDF o imagen) *
                        </label>
                        {fonasaBonoFile ? (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-xs">
                            <span className="truncate font-semibold text-emerald-900">
                              {fonasaBonoFile.fileName} ({Math.max(1, Math.round(fonasaBonoFile.size / 1024))} KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => setFonasaBonoFile(null)}
                              aria-label="Quitar archivo del bono"
                              className="text-emerald-800 hover:text-red-600 shrink-0"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="pac-bono"
                            className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-secondary/45 bg-white px-3 py-2.5 text-xs font-bold text-[#552691] hover:bg-secondary/5 cursor-pointer min-h-[44px] transition"
                          >
                            <Upload size={15} aria-hidden="true" />
                            <span>Seleccionar PDF / JPG / PNG (máx. 5 MB)</span>
                            <input
                              id="pac-bono"
                              type="file"
                              accept=".pdf,image/jpeg,image/png,image/webp"
                              onChange={handleSelectFonasaFile}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}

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
                  {isFonasa ? 'Revisar y enviar bono FONASA' : 'Revisar y continuar al pago'}
                </button>
              </div>
            </div>

            {/* Paso 4: Revisar y pagar */}
            <div className="card p-5 sm:p-6 border-brand/25" id="paso-4">
              <div className="flex items-center gap-3 mb-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold bg-brand text-white">4</span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-surface-fg">
                    {isFonasa ? 'Confirmar reserva con Bono FONASA' : 'Confirmar y pagar'}
                  </h2>
                  <p className="text-xs text-surface-muted">
                    {isFonasa
                      ? 'Verifica que el horario, tus datos y el bono adjunto estén correctos antes de enviar.'
                      : 'Verifica que el horario y los datos estén correctos antes de ir al pago.'}
                  </p>
                </div>
              </div>

              {priceChangeNotice && !isFonasa && (
                <div role="alert" className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5 text-xs sm:text-sm text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={17} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold">Actualización de tarifa antes de pagar</div>
                      <p className="text-amber-900 mt-0.5">
                        Tu cotización anterior de <strong>{formatClp(priceChangeNotice.previousPrice)}</strong> venció y el nuevo valor autorizado es{' '}
                        <strong>{formatClp(priceChangeNotice.nextPrice)}</strong>. Confirma si deseas continuar con este monto.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPriceChangeNotice(null)}
                      className="btn btn-brand text-xs py-1.5 min-h-[36px]"
                    >
                      Aceptar nuevo valor ({formatClp(priceChangeNotice.nextPrice)})
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[#FAFDFD] border border-surface-border p-4">
                <BookingSummary
                  psicologo={p}
                  servicio={servicio}
                  fechaHoraIso={fechaHoraIso}
                  isFonasa={isFonasa}
                  isAuthenticated={isAuthenticated}
                  tariffQuote={tariffQuote}
                  tariffLoading={isTariffBusy}
                  tariffError={tariffErrorMsg}
                  onRetryTariff={() => refetchTariffQuote()}
                />
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-surface-muted flex items-center gap-1.5">
                  <Lock size={14} className="text-brand shrink-0" aria-hidden="true" />
                  {isFonasa
                    ? 'Sin cobro en Webpay · Se validará tu bono FONASA adjunto'
                    : 'Conexión cifrada · Tu horario se reserva al iniciar el pago'}
                </span>
                <button
                  type="button"
                  disabled={!canPay || isPaying}
                  onClick={onPayDirect}
                  className="btn btn-brand px-7 py-3 text-base"
                >
                  {isPaying
                    ? (isFonasa ? 'Enviando reserva y bono...' : 'Iniciando pago seguro...')
                    : isFonasa
                      ? 'Confirmar reserva con bono FONASA'
                      : isTariffBusy
                        ? 'Verificando tarifa…'
                        : effectivePayAmount
                          ? `Pagar ${formatClp(effectivePayAmount)}`
                          : 'Continuar al pago'}
                </button>
              </div>
            </div>
          </section>

          {/* Barra lateral fija con resumen */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="card p-5">
              <BookingSummary
                psicologo={p}
                servicio={servicio}
                fechaHoraIso={fechaHoraIso}
                isFonasa={isFonasa}
                isAuthenticated={isAuthenticated}
                tariffQuote={tariffQuote}
                tariffLoading={isTariffBusy}
                tariffError={tariffErrorMsg}
                onRetryTariff={() => refetchTariffQuote()}
              />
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
      <FonasaGuideModal
        open={showFonasaGuide}
        onClose={() => setShowFonasaGuide(false)}
        psicologo={p}
      />
      <PatientAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialEmail={paciente?.email || ''}
      />
    </div>
  )
}
