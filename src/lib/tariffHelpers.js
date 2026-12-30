/**
 * Helpers puros para presentación y validación defensiva del motor tarifario centralizado.
 * La Web NUNCA calcula elegibilidad, porcentajes comerciales ni honorarios.
 * Solo presenta y valida la integridad de las respuestas emitidas por el backend.
 */

export const TARIFF_TYPES = Object.freeze({
  PERSONALIZADA: 'PERSONALIZADA',
  CONTINUIDAD: 'CONTINUIDAD',
  PUBLICA: 'PUBLICA',
})

/**
 * Formatea un monto entero en pesos chilenos (CLP) sin decimales.
 * Ej: 45000 -> "$45.000", -10000 -> "-$10.000".
 */
export function formatClp(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '$0'
  const rounded = Math.round(num)
  const absFormatted = Math.abs(rounded).toLocaleString('es-CL')
  return rounded < 0 ? `-$${absFormatted}` : `$${absFormatted}`
}

/**
 * Normaliza la respuesta pública de cotización o tariffSummary del backend.
 * Retorna null si el objeto no contiene un finalPrice válido.
 */
export function normalizeTariffQuote(raw) {
  if (!raw || typeof raw !== 'object') return null
  const finalPrice = Math.round(Number(raw.finalPrice))
  const publicPrice = Math.round(Number(raw.publicPrice ?? raw.finalPrice))
  if (!Number.isFinite(finalPrice) || finalPrice <= 0) return null
  const safePublicPrice = Number.isFinite(publicPrice) && publicPrice > 0 ? publicPrice : finalPrice
  const adjustment = Math.max(0, Math.round(Number(raw.adjustment ?? Math.max(0, safePublicPrice - finalPrice))))
  const tariffType = [
    TARIFF_TYPES.PERSONALIZADA,
    TARIFF_TYPES.CONTINUIDAD,
    TARIFF_TYPES.PUBLICA,
  ].includes(raw.tariffType)
    ? raw.tariffType
    : TARIFF_TYPES.PUBLICA

  let adjustmentLabel = null
  if (adjustment > 0) {
    if (raw.adjustmentLabel && typeof raw.adjustmentLabel === 'string') {
      adjustmentLabel = raw.adjustmentLabel.trim()
    } else if (tariffType === TARIFF_TYPES.PERSONALIZADA) {
      adjustmentLabel = 'Ajuste por tarifa personalizada'
    } else if (tariffType === TARIFF_TYPES.CONTINUIDAD) {
      adjustmentLabel = 'Ajuste por tarifa de continuidad'
    }
  }

  return {
    quoteId: raw.quoteId || null,
    currency: 'CLP',
    publicPrice: safePublicPrice,
    finalPrice,
    adjustment,
    tariffType,
    adjustmentLabel,
    expiresAtIso: raw.expiresAtIso || null,
    ruleVersion: raw.ruleVersion || 'pub:v1',
  }
}

/**
 * Construye las filas exactas del desglose transparente para el consultante:
 * - Caso A (sin ajuste): Tarifa particular + Total a pagar (sin fila de descuento en $0).
 * - Caso B / C (con ajuste > 0): Tarifa vigente + etiqueta oficial del ajuste (-$X) + Total a pagar.
 */
export function buildTariffBreakdownRows(quoteOrSummary) {
  const q = normalizeTariffQuote(quoteOrSummary)
  if (!q) return null

  const hasAdjustment = q.adjustment > 0 && Boolean(q.adjustmentLabel)
  if (!hasAdjustment) {
    return {
      hasAdjustment: false,
      tariffType: q.tariffType,
      baseLabel: 'Tarifa particular',
      baseAmount: q.finalPrice,
      baseFormatted: formatClp(q.finalPrice),
      adjustmentLabel: null,
      adjustmentAmount: 0,
      adjustmentFormatted: null,
      totalLabel: 'Total a pagar',
      totalAmount: q.finalPrice,
      totalFormatted: formatClp(q.finalPrice),
    }
  }

  return {
    hasAdjustment: true,
    tariffType: q.tariffType,
    baseLabel: 'Tarifa vigente',
    baseAmount: q.publicPrice,
    baseFormatted: formatClp(q.publicPrice),
    adjustmentLabel: q.adjustmentLabel,
    adjustmentAmount: -q.adjustment,
    adjustmentFormatted: formatClp(-q.adjustment),
    totalLabel: 'Total a pagar',
    totalAmount: q.finalPrice,
    totalFormatted: formatClp(q.finalPrice),
  }
}

/**
 * Verifica si una cotización ya expiró (con un margen de seguridad de 15 s por defecto).
 */
export function isQuoteExpired(quote, nowMs = Date.now(), bufferMs = 15_000) {
  if (!quote?.expiresAtIso) return false
  const expMs = Date.parse(quote.expiresAtIso)
  if (!Number.isFinite(expMs)) return false
  return expMs - bufferMs <= nowMs
}

/**
 * Determina si el precio final cambió respecto a una cotización previa aceptada por el usuario.
 */
export function hasQuotePriceChanged(previousQuote, nextQuote) {
  if (!previousQuote || !nextQuote) return false
  return Math.round(Number(previousQuote.finalPrice)) !== Math.round(Number(nextQuote.finalPrice))
}

/**
 * Clasifica errores del motor tarifario / reserva para mostrar mensajes claros y seguros.
 */
export function classifyTariffError(err) {
  const status = Number(err?.status || 0)
  const code = String(err?.code || err?.data?.code || '').toUpperCase()

  if (status === 410 || code === 'QUOTE_EXPIRED') {
    return {
      kind: 'QUOTE_EXPIRED',
      shouldRequote: true,
      message: 'Tu cotización tarifaria expiró. Estamos actualizando tu tarifa vigente antes de continuar al pago.',
    }
  }
  if (status === 422 && code === 'QUOTE_MISMATCH') {
    return {
      kind: 'QUOTE_MISMATCH',
      shouldRequote: true,
      message: 'La cotización no coincide con el profesional o modalidad seleccionados. Estamos recalculando tu tarifa.',
    }
  }
  if (status === 404 && code === 'QUOTE_NOT_FOUND') {
    return {
      kind: 'QUOTE_NOT_FOUND',
      shouldRequote: true,
      message: 'La cotización anterior ya no está disponible. Estamos generando una nueva cotización.',
    }
  }
  if (status === 403 || code === 'QUOTE_OWNER_MISMATCH') {
    return {
      kind: 'QUOTE_OWNER_MISMATCH',
      shouldRequote: false,
      message: 'El correo ingresado no coincide con tu sesión autenticada. Usa el mismo correo de tu cuenta o cierra sesión para continuar.',
    }
  }
  if (status === 401) {
    return {
      kind: 'AUTH_EXPIRED',
      shouldRequote: false,
      message: 'Tu sesión expiró. Vuelve a iniciar sesión para verificar tu tarifa autorizada antes de pagar.',
    }
  }
  return {
    kind: 'TARIFF_UNAVAILABLE',
    shouldRequote: false,
    message:
      err?.message ||
      'No pudimos verificar tu tarifa autorizada en este momento. Por tu seguridad, el pago se mantiene pausado hasta confirmar el monto correcto.',
  }
}
