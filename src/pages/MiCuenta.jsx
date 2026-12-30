import { Link } from 'react-router-dom'
import { CalendarCheck, ShieldCheck, Mail } from 'lucide-react'
import SeoHead from '../components/SeoHead'

export default function MiCuenta() {
  return (
    <div className="container py-10 sm:py-14 max-w-2xl">
      <SeoHead title="Gestión de reservas | Centro Ser y Hacer" noIndex />
      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-surface-fg">
              Sin contraseñas ni registro
            </h1>
            <p className="text-sm text-surface-muted mt-1 leading-relaxed">
              En Centro Ser y Hacer no necesitas crear una cuenta ni iniciar sesión para reservar o gestionar tus sesiones.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAFDFD] border border-surface-border p-5 space-y-3 text-sm text-surface-muted leading-relaxed">
            <div className="flex items-start gap-2.5">
              <Mail size={17} className="text-[#0D8E96] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Para <strong>ver, reagendar o cancelar</strong> una reserva existente, abre el enlace privado enviado en tu correo de confirmación.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={17} className="text-[#6F3FB0] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Si ya te atiendes con un profesional del centro y cuentas con tarifa de continuidad o personalizada, se aplicará automáticamente al ingresar tu <strong>correo y RUT</strong> en el formulario de reserva.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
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
    </div>
  )
}
