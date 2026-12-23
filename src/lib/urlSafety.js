/**
 * Valida que una URL externa use exclusivamente esquema http:// o https://
 * para prevenir inyección de esquemas peligrosos (javascript:, data:, vbscript:).
 */
export function safeHttpUrl(u) {
  const raw = String(u || '').trim()
  if (!raw || !/^https?:\/\//i.test(raw)) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
  } catch {
    return null
  }
  return null
}
