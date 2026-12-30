import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { buildTariffBreakdownRows } from '../lib/tariffHelpers'

/**
 * Muestra el desglose transparente de tarifa particular autorizada por el backend.
 * - Caso A (sin ajuste): Tarifa particular + Total a pagar (sin fila de descuento en cero).
 * - Caso B (continuidad): Tarifa vigente + Ajuste por tarifa de continuidad (-$X) + Total a pagar.
 * - Caso C (personalizada): Tarifa vigente + Ajuste por tarifa personalizada (-$X) + Total a pagar.
 * Nunca muestra porcentajes comerciales, honorarios ni retenciones.
 */
export default function TariffBreakdown({
  quote,
  loading = false,
  errorMessage = '',
  onRetry = null,
  totalLabelOverride = null,
  compact = false,
  className = '',
}) {
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border border-brand/25 bg-[#F0FAFB] px-3.5 py-3 text-xs text-[#0B7A81] flex items-center gap-2 ${className}`}
      >
        <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
        <span>Verificando tu tarifa autorizada…</span>
      </div>
    )
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className={`rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-900 space-y-2 ${className}`}
      >
        <div className="flex items-start gap-2">
          <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">{errorMessage}</p>
        </div>
        {typeof onRetry === 'function' && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-red-300 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100 transition"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Reintentar cotización</span>
          </button>
        )}
      </div>
    )
  }

  const rows = buildTariffBreakdownRows(quote)
  if (!rows) {
    return (
      <div className={`flex items-center justify-between gap-2 ${className}`}>
        <span className="text-sm font-medium text-surface-muted">{totalLabelOverride || 'Total a pagar'}</span>
        <span className="text-xl font-extrabold text-surface-fg">—</span>
      </div>
    )
  }

  const totalLabel = totalLabelOverride || rows.totalLabel

  return (
    <div
      className={`space-y-2 ${compact ? 'text-xs sm:text-sm' : 'text-sm'} ${className}`}
      data-testid="tariff-breakdown"
      data-tariff-type={rows.tariffType}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-surface-muted">{rows.baseLabel}</span>
        <span className="font-semibold text-surface-fg tabular-nums">{rows.baseFormatted}</span>
      </div>

      {rows.hasAdjustment && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#0B7A81] font-medium">{rows.adjustmentLabel}</span>
          <span className="font-bold text-[#0B7A81] tabular-nums">{rows.adjustmentFormatted}</span>
        </div>
      )}

      <div className="pt-2 border-t border-surface-border/70 flex items-center justify-between gap-3">
        <span className="font-bold text-surface-fg">{totalLabel}</span>
        <span className={`${compact ? 'text-base sm:text-lg' : 'text-xl'} font-extrabold text-surface-fg tabular-nums`}>
          {rows.totalFormatted}
        </span>
      </div>
    </div>
  )
}
