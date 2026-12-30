import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cookie, ShieldCheck, SlidersHorizontal, BarChart3, X } from 'lucide-react'
import {
  COOKIE_OPEN_MODAL_EVENT,
  getCookieConsent,
  hasDecidedCookieConsent,
  saveCookieConsent,
} from '../lib/cookieConsent'

export default function CookieConsent() {
  const [decided, setDecided] = useState(() => hasDecidedCookieConsent())
  const [modalOpen, setModalOpen] = useState(false)
  const [preferences, setPreferences] = useState(() => Boolean(getCookieConsent()?.preferences))
  const [analytics, setAnalytics] = useState(() => Boolean(getCookieConsent()?.analytics))

  // Escuchar apertura manual desde el Footer ("Configurar cookies")
  useEffect(() => {
    const handleOpen = () => {
      const current = getCookieConsent()
      setPreferences(Boolean(current?.preferences))
      setAnalytics(Boolean(current?.analytics))
      setModalOpen(true)
    }
    window.addEventListener(COOKIE_OPEN_MODAL_EVENT, handleOpen)
    return () => window.removeEventListener(COOKIE_OPEN_MODAL_EVENT, handleOpen)
  }, [])

  // Cerrar modal con tecla Escape
  useEffect(() => {
    if (!modalOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen])

  const handleAcceptAll = () => {
    saveCookieConsent({ preferences: true, analytics: true })
    setPreferences(true)
    setAnalytics(true)
    setDecided(true)
    setModalOpen(false)
  }

  const handleNecessaryOnly = () => {
    saveCookieConsent({ preferences: false, analytics: false })
    setPreferences(false)
    setAnalytics(false)
    setDecided(true)
    setModalOpen(false)
  }

  const handleSaveCustom = () => {
    saveCookieConsent({ preferences, analytics })
    setDecided(true)
    setModalOpen(false)
  }

  const handleOpenSettings = () => {
    const current = getCookieConsent()
    setPreferences(Boolean(current?.preferences))
    setAnalytics(Boolean(current?.analytics))
    setModalOpen(true)
  }

  if (decided && !modalOpen) return null

  return (
    <>
      {/* Banner inferior no intrusivo */}
      {!decided && !modalOpen && (
        <aside
          aria-label="Aviso de cookies y almacenamiento local"
          className="fixed bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 z-40 pointer-events-none"
        >
          <div className="pointer-events-auto max-w-4xl mx-auto rounded-2xl bg-white/98 backdrop-blur-md border border-slate-300 shadow-2xl overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
            <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="h-9 w-9 rounded-xl bg-[#E6F6F7] text-[#0B7A81] flex items-center justify-center shrink-0 mt-0.5">
                  <Cookie size={18} aria-hidden="true" />
                </span>
                <div className="text-xs sm:text-[13px] text-surface-muted leading-relaxed">
                  <p className="font-bold text-surface-fg text-sm mb-0.5">
                    Tu privacidad en Centro Ser y Hacer
                  </p>
                  <p>
                    Usamos almacenamiento técnico necesario para el agendamiento y pagos seguros, además de opciones configurables de preferencias y analítica. Puedes aceptar todas, mantener solo las necesarias o ajustar tu elección en cualquier momento.{' '}
                    <Link to="/privacidad" className="font-semibold text-[#0E8C94] hover:underline whitespace-nowrap">
                      Política de Privacidad
                    </Link>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenSettings}
                  className="btn btn-outline text-xs px-3 py-2 min-h-[38px] flex-1 sm:flex-none"
                >
                  Configurar cookies
                </button>
                <button
                  type="button"
                  onClick={handleNecessaryOnly}
                  className="btn btn-outline text-xs px-3 py-2 min-h-[38px] flex-1 sm:flex-none"
                >
                  Solo necesarias
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="btn btn-brand text-xs px-4 py-2 min-h-[38px] w-full sm:w-auto"
                >
                  Aceptar todas
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Modal de configuración detallada */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false)
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Cabecera del modal */}
            <div className="bg-gradient-to-r from-[#13B0B9] via-[#0E8E96] to-[#7D4EC2] px-5 py-4 sm:px-6 text-white flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
                  <Cookie size={13} aria-hidden="true" />
                  Preferencias de privacidad
                </div>
                <h2 id="cookie-modal-title" className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                  Configuración de cookies y almacenamiento local
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar configuración de cookies"
                className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Contenido scrollable */}
            <div className="overflow-y-auto p-5 sm:p-6 space-y-4">
              <p className="text-xs sm:text-sm text-surface-muted leading-relaxed">
                Elige qué categorías de almacenamiento deseas habilitar. Nunca vendemos tus datos ni utilizamos cookies publicitarias de terceros. Más información en nuestra{' '}
                <Link
                  to="/privacidad"
                  onClick={() => setModalOpen(false)}
                  className="font-semibold text-[#0E8C94] hover:underline"
                >
                  Política de Privacidad
                </Link>
                .
              </p>

              {/* Categoría 1: Estrictamente necesarias */}
              <div className="rounded-2xl border border-[#13B0B9]/35 bg-[#F4FAFA] p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={17} className="text-[#0B7A81] shrink-0" aria-hidden="true" />
                    <label htmlFor="cookie-cat-necessary" className="text-sm font-extrabold text-surface-fg">
                      Estrictamente necesarias
                    </label>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center rounded-full bg-[#DDF3F5] text-[#07595F] px-2.5 py-0.5 text-[11px] font-bold">
                      Siempre activas
                    </span>
                    <input
                      id="cookie-cat-necessary"
                      type="checkbox"
                      checked
                      disabled
                      className="h-4 w-4 rounded border-slate-300 text-brand cursor-not-allowed opacity-80"
                    />
                  </div>
                </div>
                <p className="text-xs text-surface-muted leading-relaxed">
                  Imprescindibles para el funcionamiento seguro del agendamiento: mantienen la continuidad de tu reserva, la clave anti-doble cobro (<code>syhBookingIdemp</code>) y la verificación segura del retorno de Webpay mediante <code>sessionStorage</code>. No pueden desactivarse.
                </p>
              </div>

              {/* Categoría 2: Preferencias funcionales */}
              <div className="rounded-2xl border border-surface-border bg-white p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal size={17} className="text-[#6F3FB0] shrink-0" aria-hidden="true" />
                    <label htmlFor="cookie-cat-preferences" className="text-sm font-extrabold text-surface-fg cursor-pointer">
                      Preferencias funcionales
                    </label>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-surface-muted">Opcional</span>
                    <input
                      id="cookie-cat-preferences"
                      type="checkbox"
                      checked={preferences}
                      onChange={(e) => setPreferences(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand cursor-pointer"
                    />
                  </div>
                </div>
                <p className="text-xs text-surface-muted leading-relaxed">
                  Permite recordar tu preferencia de zona horaria (<code>America/Santiago</code> vs. tu hora local cuando reservas desde fuera de Chile). Si la desactivas, tu selección funcionará solo durante la visita actual sin guardarse en <code>localStorage</code>.
                </p>
              </div>

              {/* Categoría 3: Analítica y mejora */}
              <div className="rounded-2xl border border-surface-border bg-white p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 size={17} className="text-accent shrink-0" aria-hidden="true" />
                    <label htmlFor="cookie-cat-analytics" className="text-sm font-extrabold text-surface-fg cursor-pointer">
                      Analítica y mejora del servicio
                    </label>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-surface-muted">Opcional</span>
                    <input
                      id="cookie-cat-analytics"
                      type="checkbox"
                      checked={analytics}
                      onChange={(e) => setAnalytics(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand cursor-pointer"
                    />
                  </div>
                </div>
                <p className="text-xs text-surface-muted leading-relaxed">
                  Permite medición agregada y anónima del uso del sitio para mejorar la experiencia de agendamiento. Actualmente no utilizamos cookies publicitarias ni compartimos ni vendemos datos a terceros.
                </p>
              </div>
            </div>

            {/* Pie del modal */}
            <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleNecessaryOnly}
                className="btn btn-outline text-xs sm:text-sm px-3.5 py-2 min-h-[40px]"
              >
                Solo necesarias
              </button>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="btn btn-outline text-xs sm:text-sm px-4 py-2 min-h-[40px] border-brand text-[#07595F]"
              >
                Guardar preferencias
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="btn btn-brand text-xs sm:text-sm px-4 py-2 min-h-[40px]"
              >
                Aceptar todas
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
