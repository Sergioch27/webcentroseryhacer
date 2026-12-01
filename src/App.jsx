import { useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { CalendarCheck, Menu, X, UserCircle2, ShieldCheck } from 'lucide-react'
import Home from './pages/Home'
import Psicologos from './pages/Psicologos'
import PsicologoPerfil from './pages/PsicologoPerfil'
import Reservar from './pages/Reservar'
import Confirmacion from './pages/Confirmacion'
import FAQ from './pages/FAQ'
import Legales from './pages/Legales'
import PagoResultado from './pages/PagoResultado'
import ResumenReserva from './pages/ResumenReserva'
import MiCuenta from './pages/MiCuenta'
import Toast from './components/Toast'

const LOGO_URL = 'https://www.espacioseryhacer.com/wp-content/uploads/2023/08/Nuevo_logo_header.png'

function Header() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navClass = ({ isActive }) =>
    isActive
      ? 'text-[#0E8C94] font-semibold relative after:content-[""] after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-brand'
      : 'text-surface-muted font-medium hover:text-surface-fg transition-colors'

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-surface-border/80">
      <div className="container flex items-center justify-between py-3 gap-4">
        <Link to="/" className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg">
          <img src={LOGO_URL} alt="Centro Ser y Hacer" className="h-9 w-auto object-contain" />
        </Link>

        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7 text-sm">
          <NavLink to="/" end className={navClass}>Inicio</NavLink>
          <NavLink to="/psicologos" className={navClass}>Psicólogos</NavLink>
          <NavLink to="/ayuda" className={navClass}>Preguntas frecuentes</NavLink>
          <NavLink to="/mi-cuenta" className={navClass}>
            <span className="inline-flex items-center gap-1.5">
              <UserCircle2 size={16} aria-hidden="true" />
              Mi reserva
            </span>
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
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
          <NavLink to="/mi-cuenta" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">Mi reserva</NavLink>
          <NavLink to="/ayuda" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-surface-fg hover:bg-brand/5">Preguntas frecuentes</NavLink>
        </nav>
      )}
    </header>
  )
}

function Footer(){
  return (
    <footer className="mt-20 border-t border-surface-border bg-white">
      <div className="container py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <img src={LOGO_URL} alt="Centro Ser y Hacer" className="h-7 w-auto object-contain" />
          <p className="text-xs text-surface-muted flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-brand shrink-0" aria-hidden="true" />
            Atención psicológica presencial y online · Horarios en zona America/Santiago
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-surface-muted">
          <Link to="/psicologos" className="hover:text-[#0E8C94] transition-colors">Psicólogos</Link>
          <Link to="/ayuda" className="hover:text-[#0E8C94] transition-colors">Ayuda</Link>
          <Link to="/terminos" className="hover:text-[#0E8C94] transition-colors">Términos</Link>
          <Link to="/privacidad" className="hover:text-[#0E8C94] transition-colors">Privacidad</Link>
          <span className="text-xs text-slate-400">© {new Date().getFullYear()} Centro Ser y Hacer</span>
        </div>
      </div>
    </footer>
  )
}

export default function App(){
  return (
    <div className="min-h-full flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white focus:font-semibold">
        Saltar al contenido principal
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/psicologos" element={<Psicologos />} />
          <Route path="/psicologos/:id" element={<PsicologoPerfil />} />
          <Route path="/reservar/:psicologoId" element={<Reservar />} />
          <Route path="/confirmacion/:reservaId" element={<Confirmacion />} />
          <Route path="/pago/resultado" element={<PagoResultado />} />
          <Route path="/reserva/resumen" element={<ResumenReserva />} />
          <Route path="/mi-cuenta" element={<MiCuenta />} />
          <Route path="/ayuda" element={<FAQ />} />
          <Route path="/terminos" element={<Legales view="terminos" />} />
          <Route path="/privacidad" element={<Legales view="privacidad" />} />
        </Routes>
      </main>
      <Footer />
      <Toast />
    </div>
  )
}
