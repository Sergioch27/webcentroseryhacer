import { create } from 'zustand'
import { CHILE_TZ, detectUserTimezone, isChileTimezone } from './dates'
import {
  canUsePreferences,
  COOKIE_CONSENT_EVENT,
  TIMEZONE_STORAGE_KEY,
} from './cookieConsent'

const detectedTz = detectUserTimezone()
const outsideChile = !isChileTimezone(detectedTz)

function readInitialDisplayTz() {
  if (!canUsePreferences()) return detectedTz
  try {
    const saved = window.localStorage.getItem(TIMEZONE_STORAGE_KEY)
    if (saved === CHILE_TZ || saved === detectedTz) return saved
  } catch {
    // ignore storage errors
  }
  return detectedTz
}

function persistDisplayTzIfAllowed(tz) {
  try {
    if (canUsePreferences()) {
      window.localStorage.setItem(TIMEZONE_STORAGE_KEY, tz)
    } else {
      window.localStorage.removeItem(TIMEZONE_STORAGE_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export const useTimezoneStore = create((set) => ({
  userTimezone: detectedTz,
  isOutsideChile: outsideChile,
  displayTimezone: readInitialDisplayTz(),
  setDisplayTimezone: (tz) => {
    const next = tz === CHILE_TZ ? CHILE_TZ : detectedTz
    persistDisplayTzIfAllowed(next)
    set({ displayTimezone: next })
  },
  toggleDisplayTimezone: () =>
    set((state) => {
      const next = state.displayTimezone === CHILE_TZ ? state.userTimezone : CHILE_TZ
      persistDisplayTzIfAllowed(next)
      return { displayTimezone: next }
    }),
}))

// Si el usuario revoca "Preferencias funcionales", limpiar la clave de localStorage
if (typeof window !== 'undefined') {
  window.addEventListener(COOKIE_CONSENT_EVENT, (event) => {
    if (event?.detail && !event.detail.preferences) {
      try {
        window.localStorage.removeItem(TIMEZONE_STORAGE_KEY)
      } catch {
        // ignore
      }
    }
  })
}
