import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, Menu, X, ShieldCheck, MapPin, Clock, Video, Building2, UserCheck, LogIn } from 'lucide-react'
import Home from './pages/Home'
import Psicologos from './pages/Psicologos'
import PsicologoPerfil from './pages/PsicologoPerfil'
import Toast from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import CookieConsent from './components/CookieConsent'
import { openCookieSettings } from './lib/cookieConsent'
import { onAuthSessionChanged, useAuthStore } from './lib/authStore'

const Reservar = lazy(() => import('./pages/Reservar'))
const Confirmacion = lazy(() => import('./pages/Confirmacion'))
const GestionarReserva = lazy(() => import('./pages/GestionarReserva'))
const FAQ = lazy(() => import('./pages/FAQ'))
const Legales = lazy(() => import('./pages/Legales'))
const PagoResultado = lazy(() => import('./pages/PagoResultado'))
const ResumenReserva = lazy(() => import('./pages/ResumenReserva'))
const MiCuenta = lazy(() => import('./pages/MiCuenta'))
const MisSesionesRecurrentes = lazy(() => import('./pages/MisSesionesRecurrentes'))

const LOGO_URL = '/logo-centro-ser-y-hacer.png'

function Header() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const user = useAuthStore((s) => s.user)
  const authConfigured = useAuthStore((s) => s.configured)

  const navClass = ({ isActive }) =>
    isActive
      ? 'text-[#0E8C94] font-semibold relative after:content-[""] after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-brand'
      : 'text-surface-muted font-medium hover:text-surface-fg transition-colors'

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-surface-border/80">
      <div className="container flex items-center justify-between py-2.5 sm:py-3 gap-4">
        <Link to="/" className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg shrink-0">
          <img src={LOGO_URL} alt="Centro Ser y Hacer" className="h-12 sm:h-14 md:h-16 w-auto object-contain" />
        </Link>

        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7 text-sm">
          <NavLink to="/" end className={navClass}>Inicio</NavLink>
          <NavLink to="/psicologos" className={navClass}>Psicólogos</NavLink>
          <NavLink to="/ayuda" className={navClass}>Preguntas frecuentes</NavLink>
        </nav>

        <div className="flex items-center gap-2">
          {authConfigured && (
            <Link
              to="/mi-cuenta"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white px-3 py-2 text-xs font-semibold text-surface-fg hover:border-brand/50 hover:text-[#0B7A81] transition-colors"
              title={user ? `Sesión iniciada como ${user.email}` : 'Acceso para consultantes'}
            >
              {user ? <UserCheck size={15} className="text-[#0B7A81]" aria-hidden="true" /> : <LogIn size={15} className="text-surface-muted" aria-hidden="true" />}
              <span className="max-w-[130px] truncate">{user ? 'Mi cuenta' : 'Ingresar'}</span>
            </Link>
          )}
          <Link
            to={location.pathname.startsWith('/reservar') ? location.pathname : '/psicologos'}
            className="btn btn-brand text-xs sm:text-sm px-3.5 sm:px-5"
          >
            <CalendarCheck size={16} aria-hidden="true" />
            <span>Reservar hora</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl border border-surface-border bg-white text-surface-fg hover:bg-slate-50"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav aria-label="Navegación móvil" className="md:hidden border-t border-surface-border bg-white px-4 py-3 space-y-1">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">Inicio</NavLink>
          <NavLink to="/psicologos" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">Directorio de psicólogos</NavLink>
          <NavLink to="/ayuda" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">Preguntas frecuentes</NavLink>
          {authConfigured && (
            <NavLink to="/mi-cuenta" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">
              {user ? `Mi cuenta (${user.email})` : 'Ingresar a mi cuenta'}
            </NavLink>
          )}
        </nav>
      )}
    </header>
  )
}

function Footer(){
  return (
    <footer className="mt-20 bg-white border-t border-slate-300/90">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-slate-200">
          {/* Identidad */}
          <div className="space-y-4">
            <Link to="/" className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] rounded-lg">
              <img src={LOGO_URL} alt="Centro Ser y Hacer" className="h-14 sm:h-16 w-auto object-contain" />
            </Link>
            <p className="text-sm text-surface-muted leading-relaxed max-w-sm">
              Plataforma de atención psicológica clínica de Centro Ser y Hacer. Espacios cálidos, profesionales verificados y reserva online simple y segura.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#E6F6F7] border border-[#13B0B9]/35 px-3 py-1.5 text-xs font-bold text-[#07595F]">
              <ShieldCheck size={14} className="text-[#0D8E96] shrink-0" aria-hidden="true" />
              <span>Confidencialidad y ética clínica</span>
            </div>
          </div>

          {/* Navegación */}
          <div className="space-y-3">
            <h3 className="font-sans text-sm font-extrabold uppercase tracking-wider text-surface-fg">
              Navegación
            </h3>
            <ul className="space-y-2.5 text-sm font-semibold text-surface-muted">
              <li>
                <Link to="/" className="hover:text-[#0B7C84] transition-colors">Inicio</Link>
              </li>
              <li>
                <Link to="/psicologos" className="hover:text-[#0B7C84] transition-colors">Directorio de psicólogos</Link>
              </li>
              <li>
                <Link to="/ayuda" className="hover:text-[#0B7C84] transition-colors">Preguntas frecuentes</Link>
              </li>
              <li>
                <Link to="/terminos" className="hover:text-[#0B7C84] transition-colors">Términos y condiciones</Link>
              </li>
              <li>
                <Link to="/privacidad" className="hover:text-[#0B7C84] transition-colors">Política de privacidad</Link>
              </li>
            </ul>
          </div>

          {/* Atención */}
          <div className="space-y-3">
            <h3 className="font-sans text-sm font-extrabold uppercase tracking-wider text-surface-fg">
              Modalidades y horarios
            </h3>
            <ul className="space-y-2.5 text-sm text-surface-muted">
              <li className="flex items-start gap-2">
                <Building2 size={16} className="text-[#0D8E96] shrink-0 mt-0.5" aria-hidden="true" />
                <span><strong className="text-surface-fg">Presencial:</strong> Boxes clínicos en Providencia, Santiago.</span>
              </li>
              <li className="flex items-start gap-2">
                <Video size={16} className="text-[#6F3FB0] shrink-0 mt-0.5" aria-hidden="true" />
                <span><strong className="text-surface-fg">Online:</strong> Videollamada segura desde cualquier lugar.</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock size={16} className="text-[#B86A28] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Zona horaria de agenda: <strong className="text-surface-fg">America/Santiago</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin size={16} className="text-[#0D8E96] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Reprogramaciones o cancelaciones con al menos 24 h de anticipación directo con tu psicólogo.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-surface-muted">
          <p>© {new Date().getFullYear()} Centro Ser y Hacer · Todos los derechos reservados.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/terminos" className="hover:text-[#0B7C84] transition-colors">Términos</Link>
            <Link to="/privacidad" className="hover:text-[#0B7C84] transition-colors">Privacidad</Link>
            <Link to="/ayuda" className="hover:text-[#0B7C84] transition-colors">Ayuda</Link>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-[#0B7C84] transition-colors underline underline-offset-2"
            >
              Configurar cookies
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function App(){
  const queryClient = useQueryClient()

  useEffect(() => {
    useAuthStore.getState().init()
    const unsub = onAuthSessionChanged(() => {
      // Al cambiar de usuario o cerrar sesión, purgar de inmediato cualquier cotización privada en memoria
      queryClient.removeQueries({ queryKey: ['private-tariff-quote'] })
    })
    return unsub
  }, [queryClient])

  return (
    <div className="min-h-full flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white focus:font-semibold">
        Saltar al contenido principal
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        <ErrorBoundary>
        <Suspense
          fallback={
            <div className="container py-16 text-center text-sm text-surface-muted" role="status">
              Cargando…
            </div>
          }
        >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/psicologos" element={<Psicologos />} />
          <Route path="/psicologos/:id" element={<PsicologoPerfil />} />
          <Route path="/reservar/:psicologoId" element={<Reservar />} />
          <Route path="/confirmacion/:reservaId" element={<Confirmacion />} />
          <Route path="/gestionar/:reservaId" element={<GestionarReserva />} />
          <Route path="/mis-sesiones-recurrentes" element={<MisSesionesRecurrentes />} />
          <Route path="/pago/resultado" element={<PagoResultado />} />
          <Route path="/pago-resultado" element={<PagoResultado />} />
          <Route path="/reserva/resumen" element={<ResumenReserva />} />
          <Route path="/mi-cuenta" element={<MiCuenta />} />
          <Route path="/ayuda" element={<FAQ />} />
          <Route path="/terminos" element={<Legales view="terminos" />} />
          <Route path="/privacidad" element={<Legales view="privacidad" />} />
          <Route
            path="*"
            element={
              <div className="container py-16 max-w-lg text-center">
                <div className="card p-8 space-y-4">
                  <h1 className="text-2xl font-bold text-surface-fg">Página no encontrada</h1>
                  <p className="text-sm text-surface-muted">El enlace que abriste no existe o ya no está disponible.</p>
                  <Link to="/psicologos" className="btn btn-brand">Ir al directorio de psicólogos</Link>
                </div>
              </div>
            }
          />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Toast />
      <CookieConsent />
    </div>
  )
}
