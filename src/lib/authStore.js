import { create } from 'zustand'
import {
  getCurrentUserIdToken,
  isFirebaseAuthConfigured,
  mapFirebaseAuthError,
  registerEmailPassword,
  requestPasswordReset,
  signInEmailPassword,
  signInWithGooglePopup,
  signOutClient,
  subscribeAuthState,
} from './firebaseAuth'

const authListeners = new Set()

export function onAuthSessionChanged(fn) {
  authListeners.add(fn)
  return () => authListeners.delete(fn)
}

function notifySessionChange(user) {
  for (const fn of authListeners) {
    try {
      fn(user)
    } catch {
      // ignore listener errors
    }
  }
}

function serializeUser(u) {
  if (!u) return null
  return {
    uid: u.uid,
    email: String(u.email || '').trim().toLowerCase(),
    displayName: u.displayName || '',
    emailVerified: Boolean(u.emailVerified),
  }
}

let initialized = false

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: isFirebaseAuthConfigured(),
  configured: isFirebaseAuthConfigured(),
  authError: '',

  init() {
    if (initialized) return
    initialized = true
    if (!isFirebaseAuthConfigured()) {
      set({ user: null, loading: false, configured: false })
      return
    }
    subscribeAuthState((fbUser) => {
      const prevUid = get().user?.uid || null
      const nextUser = serializeUser(fbUser)
      const nextUid = nextUser?.uid || null
      set({ user: nextUser, loading: false, authError: '' })
      if (prevUid !== nextUid) {
        notifySessionChange(nextUser)
      }
    })
  },

  clearError() {
    set({ authError: '' })
  },

  async signIn(email, password) {
    set({ authError: '' })
    try {
      const u = await signInEmailPassword(email, password)
      const nextUser = serializeUser(u)
      set({ user: nextUser, loading: false })
      notifySessionChange(nextUser)
      return nextUser
    } catch (err) {
      const message = mapFirebaseAuthError(err)
      set({ authError: message })
      throw new Error(message)
    }
  },

  async register({ email, password, displayName }) {
    set({ authError: '' })
    try {
      const u = await registerEmailPassword({ email, password, displayName })
      const nextUser = serializeUser(u)
      set({ user: nextUser, loading: false })
      notifySessionChange(nextUser)
      return nextUser
    } catch (err) {
      const message = mapFirebaseAuthError(err)
      set({ authError: message })
      throw new Error(message)
    }
  },

  async resetPassword(email) {
    set({ authError: '' })
    try {
      await requestPasswordReset(email)
    } catch (err) {
      const message = mapFirebaseAuthError(err)
      set({ authError: message })
      throw new Error(message)
    }
  },

  async signInWithGoogle() {
    set({ authError: '' })
    try {
      const u = await signInWithGooglePopup()
      const nextUser = serializeUser(u)
      set({ user: nextUser, loading: false })
      notifySessionChange(nextUser)
      return nextUser
    } catch (err) {
      const message = mapFirebaseAuthError(err)
      set({ authError: message })
      throw new Error(message)
    }
  },

  async signOut() {
    set({ authError: '' })
    await signOutClient()
    set({ user: null, loading: false })
    notifySessionChange(null)
  },

  async getIdToken(forceRefresh = false) {
    return getCurrentUserIdToken(forceRefresh)
  },
}))
