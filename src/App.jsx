import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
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

function Header() {
  const location = useLocation()
  return (
    <header className="sticky top-0 z-40 bg-white/70 backdrop-blur border-b border-surface-border">
      <div className="container flex items-center justify-between py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="https://www.espacioseryhacer.com/wp-content/uploads/2023/08/Nuevo_logo_header.png" alt="Centro Ser y Hacer" className="h-8 w-auto" />
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          <NavLink to="/" className={({isActive}) => isActive ? 'text-brand font-medium' : 'text-surface-muted hover:text-surface'}>Inicio</NavLink>
          <NavLink to="/psicologos" className={({isActive}) => isActive ? 'text-brand font-medium' : 'text-surface-muted hover:text-surface'}>Psicólogos</NavLink>
          <NavLink to="/ayuda" className={({isActive}) => isActive ? 'text-brand font-medium' : 'text-surface-muted hover:text-surface'}>Ayuda</NavLink>
        </nav>
        <Link to={location.pathname.startsWith('/reservar') ? location.pathname : '/psicologos'} className="btn btn-brand">Reservar hora</Link>
      </div>
    </header>
  )
}

function Footer(){
  return (
    <footer className="mt-16 border-t border-surface-border">
      <div className="container py-10 text-sm text-surface-muted flex flex-col md:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} Centro Ser y Hacer</p>
        <div className="flex items-center gap-4">
          <Link to="/terminos" className="hover:text-surface">Términos</Link>
          <Link to="/privacidad" className="hover:text-surface">Privacidad</Link>
          <Link to="/ayuda" className="hover:text-surface">Ayuda</Link>
        </div>
      </div>
    </footer>
  )
}

export default function App(){
  return (
    <div className="min-h-full flex flex-col">
      <Header />
      <main className="flex-1">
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
