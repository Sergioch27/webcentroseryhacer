import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePsychologist } from '../hooks/usePsychologists'
import BookingSummary from '../components/BookingSummary'

export default function ResumenReserva(){
  const [pending, setPending] = useState(null)

  useEffect(() => {
    localStorage.removeItem('pendingAccount')
    const stored = localStorage.getItem('pendingBooking')
    if (stored){
      try {
        const parsed = JSON.parse(stored)
        setPending(parsed)
      } catch {}
    }
  }, [])

  const { data: psicologo } = usePsychologist(pending?.psicologoUid)

  const bookingSummary = useMemo(() => {
    if (!pending) return null
    return {
      psicologo,
      servicio: pending.servicio,
      fechaHoraIso: pending.inicioIso || pending.fechaHoraIso
    }
  }, [pending, psicologo])

  return (
    <div className="container py-10">
      <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
        <section className="card p-6">
          <h1 className="text-2xl font-semibold mb-2">Resumen de tu reserva</h1>
          <p className="text-sm text-surface-muted mb-4">Revisa los detalles de tu solicitud de hora.</p>
          {!pending && (
            <div className="text-sm text-surface-muted">No encontramos una reserva pendiente en este navegador.</div>
          )}
          {pending && (
            <>
              <BookingSummary psicologo={bookingSummary?.psicologo} servicio={bookingSummary?.servicio} fechaHoraIso={bookingSummary?.fechaHoraIso} />
              <div className="mt-4 text-xs text-surface-muted">
                Recibirás la confirmación y los enlaces de gestión en el correo electrónico registrado durante la reserva.
              </div>
            </>
          )}
        </section>

        <aside className="card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Acceso a tus reservas</h2>
            <p className="text-sm text-surface-muted">
              Por seguridad no almacenamos contraseñas en el navegador. Puedes consultar el estado de tu reserva desde el enlace de confirmación o en la sección Mi Cuenta.
            </p>
          </div>
          <Link to="/mi-cuenta" className="btn btn-brand w-full">Ir a Mi Cuenta</Link>
        </aside>
      </div>
    </div>
  )
}
