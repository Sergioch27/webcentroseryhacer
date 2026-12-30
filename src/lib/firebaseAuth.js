import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

export function isFirebaseAuthConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
}

let cachedAuth = null

export function getClientAuth() {
  if (!isFirebaseAuthConfigured()) return null
  if (cachedAuth) return cachedAuth
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
  cachedAuth = getAuth(app)
  return cachedAuth
}

export function subscribeAuthState(callback) {
  const auth = getClientAuth()
  if (!auth) {
    callback(null)
    return () => {}
  }
  return onAuthStateChanged(auth, callback)
}

export async function signInEmailPassword(email, password) {
  const auth = getClientAuth()
  if (!auth) throw new Error('La autenticación de consultantes no está configurada en este entorno.')
  const cred = await signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''))
  return cred.user
}

export async function registerEmailPassword({ email, password, displayName }) {
  const auth = getClientAuth()
  if (!auth) throw new Error('La autenticación de consultantes no está configurada en este entorno.')
  const cred = await createUserWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''))
  if (displayName && cred.user) {
    await updateProfile(cred.user, { displayName: String(displayName).trim() }).catch(() => {})
  }
  return cred.user
}

export async function requestPasswordReset(email) {
  const auth = getClientAuth()
  if (!auth) throw new Error('La autenticación de consultantes no está configurada en este entorno.')
  await sendPasswordResetEmail(auth, String(email || '').trim())
}

export async function signInWithGooglePopup() {
  const auth = getClientAuth()
  if (!auth) throw new Error('La autenticación de consultantes no está configurada en este entorno.')
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const cred = await signInWithPopup(auth, provider)
  return cred.user
}

export async function signOutClient() {
  const auth = getClientAuth()
  if (!auth) return
  await firebaseSignOut(auth)
}

export async function getCurrentUserIdToken(forceRefresh = false) {
  const auth = getClientAuth()
  const user = auth?.currentUser
  if (!user) return null
  return user.getIdToken(forceRefresh)
}

export function mapFirebaseAuthError(err) {
  const code = err?.code || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.'
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.'
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo. Inicia sesión o recupera tu contraseña.'
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.'
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera unos minutos antes de volver a intentar.'
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de acceso con Google antes de completar el inicio de sesión.'
    case 'auth/network-request-failed':
      return 'No pudimos conectar con el servicio de autenticación. Revisa tu conexión a internet.'
    default:
      return err?.message || 'No se pudo completar la autenticación.'
  }
}
