export const COOKIE_CONSENT_KEY = 'syh_cookie_consent_v1'
export const COOKIE_CONSENT_EVENT = 'syh:cookie-consent-changed'
export const COOKIE_OPEN_MODAL_EVENT = 'syh:open-cookie-settings'
export const TIMEZONE_STORAGE_KEY = 'syh_display_tz'

const CONSENT_VERSION = 1

export function getCookieConsent() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Number(parsed.version) !== CONSENT_VERSION) {
      return null
    }
    return {
      version: CONSENT_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
    }
  } catch {
    return null
  }
}

export function hasDecidedCookieConsent() {
  return getCookieConsent() !== null
}

export function canUsePreferences() {
  return Boolean(getCookieConsent()?.preferences)
}

export function canUseAnalytics() {
  return Boolean(getCookieConsent()?.analytics)
}

export function saveCookieConsent({ preferences = false, analytics = false } = {}) {
  const record = {
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
    necessary: true,
    preferences: Boolean(preferences),
    analytics: Boolean(analytics),
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(record))
      if (!record.preferences) {
        window.localStorage.removeItem(TIMEZONE_STORAGE_KEY)
      }
    } catch {
      // ignore storage errors in restricted environments
    }

    try {
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: record }))
    } catch {
      // ignore event dispatch errors
    }
  }

  return record
}

export function openCookieSettings() {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(COOKIE_OPEN_MODAL_EVENT))
  } catch {
    // ignore
  }
}
