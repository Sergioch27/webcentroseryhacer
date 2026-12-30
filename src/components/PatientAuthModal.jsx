import { useEffect, useState } from 'react'
import { X, Mail, Lock, User, ShieldCheck, Loader2 } from 'lucide-react'
import { useAuthStore } from '../lib/authStore'
import { showToast } from './Toast'

export default function PatientAuthModal({ open, onClose, initialEmail = '', onAuthenticated = null }) {
  const { signIn, register, resetPassword, signInWithGoogle, configured } = useAuthStore()
  const [mode, setMode] = useState('login') // login | register | reset
  const [email, setEmail] = useState(initialEmail || '')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      setInfo('')
      if (initialEmail) setEmail(initialEmail)
    }
  }, [open, initialEmail])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const cleanEmail = String(email || '').trim()
    if (!cleanEmail) {
      setError('Ingresa tu correo electrónico.')
      return
    }
    try {
      setBusy(true)
      if (mode === 'reset') {
        await resetPassword(cleanEmail)
        setInfo('Te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada o spam.')
        return
      }
      if (!password || password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.')
        return
      }
      let user
      if (mode === 'register') {
        user = await register({ email: cleanEmail, password, displayName })
        showToast('Cuenta creada e iniciada correctamente.', 'success')
      } else {
        user = await signIn(cleanEmail, password)
        showToast('Sesión iniciada. Verificando tu tarifa autorizada…', 'success')
      }
      onAuthenticated?.(user)
      onClose?.()
    } catch (err) {
      setError(err?.message || 'No se pudo completar el acceso.')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setInfo('')
    try {
      setBusy(true)
      const user = await signInWithGoogle()
      showToast('Sesión iniciada con Google.', 'success')
      onAuthenticated?.(user)
      onClose?.()
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión con Google.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-surface-border shadow-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#13B0B9] via-[#A168DE] to-[#E0A067]" aria-hidden="true" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="patient-auth-title" className="text-lg sm:text-xl font-bold text-surface-fg">
                {mode === 'login' && 'Acceso para consultantes'}
                {mode === 'register' && 'Crear cuenta de consultante'}
                {mode === 'reset' && 'Recuperar contraseña'}
              </h2>
              <p className="text-xs text-surface-muted mt-1 leading-relaxed">
                Inicia sesión con el mismo correo de tus atenciones en Centro Ser y Hacer para verificar tu tarifa autorizada.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de acceso"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-surface-fg"
            >
              <X size={18} />
            </button>
          </div>

          {!configured && (
            <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              La autenticación de consultantes no está habilitada en este entorno. Puedes continuar reservando con la tarifa pública vigente.
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          {info && (
            <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="label">Nombre completo</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    className="input pl-10"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. María González"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="label">Correo electrónico</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@email.cl"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-pass" className="label">Contraseña</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="auth-pass"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="input pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !configured}
              className="btn btn-brand w-full"
            >
              {busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              <span>
                {mode === 'login' && 'Iniciar sesión'}
                {mode === 'register' && 'Crear cuenta e ingresar'}
                {mode === 'reset' && 'Enviar correo de recuperación'}
              </span>
            </button>
          </form>

          {mode !== 'reset' && configured && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-surface-border" />
                <span className="mx-3 text-[11px] font-semibold uppercase tracking-wide text-surface-muted">o</span>
                <div className="flex-grow border-t border-surface-border" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="btn btn-outline w-full text-sm"
              >
                Continuar con Google
              </button>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-border/70 text-xs">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => { setMode('register'); setError(''); setInfo('') }} className="font-semibold text-[#0E8C94] hover:underline">
                  ¿Primera vez? Crear cuenta
                </button>
                <button type="button" onClick={() => { setMode('reset'); setError(''); setInfo('') }} className="text-surface-muted hover:text-surface-fg hover:underline">
                  Olvidé mi contraseña
                </button>
              </>
            ) : (
              <button type="button" onClick={() => { setMode('login'); setError(''); setInfo('') }} className="font-semibold text-[#0E8C94] hover:underline">
                Volver a iniciar sesión
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#F0FAFB] border border-brand/20 px-3 py-2 text-[11px] text-[#0B7A81] flex items-start gap-2">
            <ShieldCheck size={14} className="shrink-0 mt-0.5 text-brand" aria-hidden="true" />
            <span>Tu identidad se verifica de forma privada para aplicar únicamente la tarifa que corresponde a tu proceso.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
