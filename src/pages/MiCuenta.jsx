import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, UserCheck, CalendarCheck, ShieldCheck, LogIn } from 'lucide-react'
import { useAuthStore } from '../lib/authStore'
import PatientAuthModal from '../components/PatientAuthModal'
import SeoHead from '../components/SeoHead'
import { showToast } from '../components/Toast'

export default function MiCuenta() {
  const { user, loading, configured, signOut } = useAuthStore()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    try {
      setSigningOut(true)
      await signOut()
      showToast('Sesión cerrada correctamente.', 'success')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="container py-10 sm:py-14 max-w-2xl">
      <SeoHead title="Mi cuenta | Centro Ser y Hacer" noIndex />
      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">Mi cuenta</h1>
            <p className="text-sm text-surface-muted mt-1 leading-relaxed">
              Accede con el correo asociado a tus atenciones en Centro Ser y Hacer para verificar automáticamente tu tarifa autorizada al reservar.
            </p>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-slate-50 border border-surface-border p-5 text-sm text-surface-muted animate-pulse">
              Verificando sesión…
            </div>
          ) : user ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#F0FAFB] border border-brand/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-brand/15 text-[#0B7A81] flex items-center justify-center shrink-0">
                    <UserCheck size={22} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-surface-fg truncate">
                      {user.displayName || 'Consultante verificado'}
                    </div>
                    <div className="text-xs text-surface-muted truncate">{user.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="btn btn-outline text-xs sm:text-sm shrink-0"
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>{signingOut ? 'Cerrando…' : 'Cerrar sesión'}</span>
                </button>
              </div>

              <div className="rounded-2xl bg-white border border-surface-border p-5 space-y-3">
                <h2 className="text-base font-bold text-surface-fg">¿Cómo funciona tu tarifa?</h2>
                <p className="text-sm text-surface-muted leading-relaxed">
                  Al seleccionar a tu profesional y horario en modalidad Particular / Isapre, el sistema consultará automáticamente tu tarifa vigente o acordada de forma privada antes de pasar al pago.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link to="/psicologos" className="btn btn-brand text-sm">
                    <CalendarCheck size={16} aria-hidden="true" />
                    <span>Reservar una hora</span>
                  </Link>
                  <Link to="/ayuda" className="btn btn-outline text-sm">
                    Preguntas frecuentes
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#FAFDFD] border border-surface-border p-5 space-y-3">
                <p className="text-sm text-surface-muted leading-relaxed">
                  Si ya te atiendes en Centro Ser y Hacer y cuentas con una tarifa de continuidad o un acuerdo tarifario vigente con tu profesional, inicia sesión antes de pagar para aplicarla automáticamente.
                </p>
                {!configured ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    El inicio de sesión de consultantes aún no está configurado en este entorno.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="btn btn-brand text-sm"
                    >
                      <LogIn size={16} aria-hidden="true" />
                      <span>Iniciar sesión o crear cuenta</span>
                    </button>
                    <Link to="/psicologos" className="btn btn-outline text-sm">
                      Explorar psicólogos
                    </Link>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[#F0FAFB] border border-brand/20 px-4 py-3 text-xs text-[#0B7A81] flex items-start gap-2.5">
                <ShieldCheck size={16} className="shrink-0 mt-0.5 text-brand" aria-hidden="true" />
                <span>
                  También puedes gestionar o reagendar tus reservas individuales directamente desde el enlace privado que enviamos a tu correo de confirmación.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <PatientAuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  )
}
