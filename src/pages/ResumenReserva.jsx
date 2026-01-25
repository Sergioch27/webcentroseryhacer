import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePsychologist } from '../hooks/usePsychologists'
import BookingSummary from '../components/BookingSummary'
import { isEmail } from '../lib/validation'
import { showToast } from '../components/Toast'

export default function ResumenReserva(){
  const [pending, setPending] = useState(null)
  const [account, setAccount] = useState({ nombre: '', email: '', password: '' })

  useEffect(() => {
    const stored = localStorage.getItem('pendingBooking')
    if (stored){
      try {
        const parsed = JSON.parse(stored)
        setPending(parsed)
        setAccount(a => ({
          ...a,
          nombre: parsed?.pacienteNombre || a.nombre,
          email: parsed?.pacienteEmail || a.email
        }))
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

  const onCreateAccount = () => {
    if (!isEmail(account.email)){
      showToast('Ingresa un email valido', 'error')
      return
    }
    if (!account.password || account.password.length < 6){
      showToast('La clave debe tener al menos 6 caracteres', 'error')
      return
    }
    localStorage.setItem('pendingAccount', JSON.stringify({
      ...account,
      reservaId: pending?.id || pending?.reservaId || pending?.psicologoUid,
      createdAt: Date.now()
    }))
    showToast('Cuenta registrada (pendiente de integracion con Auth)', 'success')
  }

  return (
    <div className="container py-10">
      <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
        <section className="card p-6">
          <h1 className="text-2xl font-semibold mb-2">Resumen de tu reserva</h1>
          <p className="text-sm text-surface-muted mb-4">Revisa los detalles y crea tu cuenta para gestionar tus reservas y pagos.</p>
          {!pending && (
            <div className="text-sm text-surface-muted">No encontramos una reserva pendiente en este navegador.</div>
          )}
          {pending && (
            <>
              <BookingSummary psicologo={bookingSummary?.psicologo} servicio={bookingSummary?.servicio} fechaHoraIso={bookingSummary?.fechaHoraIso} />
              <div className="mt-4 text-xs text-surface-muted">
                Podras ver tus reservas, pagar, cancelar o solicitar cancelacion desde tu perfil.
              </div>
            </>
          )}
        </section>

        <aside className="card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Crear tu cuenta</h2>
            <p className="text-sm text-surface-muted">Usaremos este correo para mostrarte tus reservas y confirmar cambios.</p>
          </div>
          <div className="space-y-3">
            <div>
              <div className="label">Nombre</div>
              <input className="input" value={account.nombre} onChange={e=>setAccount({...account, nombre: e.target.value})} placeholder="Tu nombre" />
            </div>
            <div>
              <div className="label">Email</div>
              <input className="input" value={account.email} onChange={e=>setAccount({...account, email: e.target.value})} placeholder="correo@email.cl" />
            </div>
            <div>
              <div className="label">Clave</div>
              <input className="input" type="password" value={account.password} onChange={e=>setAccount({...account, password: e.target.value})} placeholder="Minimo 6 caracteres" />
            </div>
            <button className="btn btn-brand w-full" onClick={onCreateAccount}>Crear cuenta</button>
          </div>
          <div className="text-xs text-surface-muted">
            Ya tienes cuenta? <Link to="/mi-cuenta" className="text-brand hover:underline">Ingresar</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
