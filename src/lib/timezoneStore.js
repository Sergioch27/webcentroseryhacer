import { create } from 'zustand'
import { CHILE_TZ, detectUserTimezone, isChileTimezone } from './dates'

const STORAGE_KEY = 'syh_display_tz'

const detectedTz = detectUserTimezone()
const outsideChile = !isChileTimezone(detectedTz)

function readInitialDisplayTz(){
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === CHILE_TZ || saved === detectedTz) return saved
  } catch {
    // ignore storage errors
  }
  return detectedTz
}

export const useTimezoneStore = create((set) => ({
  userTimezone: detectedTz,
  isOutsideChile: outsideChile,
  displayTimezone: readInitialDisplayTz(),
  setDisplayTimezone: (tz) => {
    const next = tz === CHILE_TZ ? CHILE_TZ : detectedTz
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore
    }
    set({ displayTimezone: next })
  },
  toggleDisplayTimezone: () =>
    set((state) => {
      const next = state.displayTimezone === CHILE_TZ ? state.userTimezone : CHILE_TZ
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // ignore
      }
      return { displayTimezone: next }
    }),
}))
