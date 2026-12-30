import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  TARIFF_TYPES,
  buildTariffBreakdownRows,
  classifyTariffError,
  formatClp,
  hasQuotePriceChanged,
  isQuoteExpired,
  normalizeTariffQuote,
} from '../src/lib/tariffHelpers.js'

// Importar el motor tarifario real del backend para verificar integración de contrato real
const backendEnginePath = path.resolve(
  process.cwd(),
  '../APPCENTROSERYHACER/AppAdminCentroSeryHacer/src/lib/privateTariffEngine.js'
)
const backendEngine = await import(pathToFileURL(backendEnginePath).href)

const PROF_A_CONFIG = {
  publicPrice: 45000,
  continuityEnabled: true,
  continuityPrice: 35000,
  continuityCutoffDate: '2026-12-01',
  effectiveFrom: '2026-12-01',
  samePriceAllModalities: true,
  version: 2,
}

const PROF_B_CONFIG = {
  publicPrice: 48000,
  continuityEnabled: false,
  continuityPrice: null,
  continuityCutoffDate: null,
  effectiveFrom: '2026-12-01',
  samePriceAllModalities: true,
  version: 1,
}

test('1. Visitante no autenticado ve tarifa pública sin ajustes privados', () => {
  const rows = buildTariffBreakdownRows({
    publicPrice: 45000,
    finalPrice: 45000,
    adjustment: 0,
    tariffType: TARIFF_TYPES.PUBLICA,
    adjustmentLabel: null,
  })
  assert.equal(rows.hasAdjustment, false)
  assert.equal(rows.baseLabel, 'Tarifa particular')
  assert.equal(rows.baseFormatted, '$45.000')
  assert.equal(rows.adjustmentLabel, null)
  assert.equal(rows.totalLabel, 'Total a pagar')
  assert.equal(rows.totalFormatted, '$45.000')
})

test('2. Caso A: consultante nuevo autenticado paga tarifa pública sin fila de descuento en $0', () => {
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    customTariffs: [],
    continuityEligible: false,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const pubQuote = backendEngine.projectPublicQuote({ ...resolved, quoteId: 'q-new-1' })
  const rows = buildTariffBreakdownRows(pubQuote)

  assert.equal(pubQuote.tariffType, 'PUBLICA')
  assert.equal(pubQuote.finalPrice, 45000)
  assert.equal(pubQuote.adjustment, 0)
  assert.equal(rows.hasAdjustment, false)
  assert.equal(rows.baseLabel, 'Tarifa particular')
  assert.equal(rows.baseFormatted, '$45.000')
  assert.equal(rows.adjustmentFormatted, null)
  assert.equal(rows.totalFormatted, '$45.000')
})

test('3. Caso B: consultante con continuidad muestra tarifa vigente, ajuste y total', () => {
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    customTariffs: [],
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const pubQuote = backendEngine.projectPublicQuote({ ...resolved, quoteId: 'q-cont-1' })
  const rows = buildTariffBreakdownRows(pubQuote)

  assert.equal(pubQuote.tariffType, 'CONTINUIDAD')
  assert.equal(rows.hasAdjustment, true)
  assert.equal(rows.baseLabel, 'Tarifa vigente')
  assert.equal(rows.baseFormatted, '$45.000')
  assert.equal(rows.adjustmentLabel, 'Ajuste por tarifa de continuidad')
  assert.equal(rows.adjustmentFormatted, '-$10.000')
  assert.equal(rows.totalFormatted, '$35.000')
})

test('4. Caso C: consultante con tarifa personalizada muestra ajuste personalizado', () => {
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    customTariffs: [
      {
        id: 'ct-1',
        psicologoUid: 'prof-a',
        serviceKey: 'psicoterapia_individual',
        modality: 'all',
        fixedPrice: 30000,
        reason: 'acuerdo_previo',
        validFrom: '2026-01-01',
        validTo: null,
        active: true,
      },
    ],
    continuityEligible: false,
    psicologoUid: 'prof-a',
    modality: 'presencial',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const pubQuote = backendEngine.projectPublicQuote({ ...resolved, quoteId: 'q-custom-1' })
  const rows = buildTariffBreakdownRows(pubQuote)

  assert.equal(pubQuote.tariffType, 'PERSONALIZADA')
  assert.equal(rows.hasAdjustment, true)
  assert.equal(rows.baseLabel, 'Tarifa vigente')
  assert.equal(rows.baseFormatted, '$45.000')
  assert.equal(rows.adjustmentLabel, 'Ajuste por tarifa personalizada')
  assert.equal(rows.adjustmentFormatted, '-$15.000')
  assert.equal(rows.totalFormatted, '$30.000')
})

test('5. Precedencia: tarifa personalizada prevalece sobre continuidad sin acumular descuentos', () => {
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    customTariffs: [
      {
        id: 'ct-prec',
        psicologoUid: 'prof-a',
        serviceKey: 'psicoterapia_individual',
        modality: 'all',
        fixedPrice: 30000,
        reason: 'acuerdo_previo',
        validFrom: '2026-01-01',
        active: true,
      },
    ],
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  assert.equal(resolved.tariffType, 'PERSONALIZADA')
  assert.equal(resolved.finalPrice, 30000)
  assert.equal(resolved.adjustment, 15000)
})

test('6. Cambio de profesional recalcula tarifa sin arrastrar continuidad de otro profesional', () => {
  const quoteProfA = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const quoteProfB = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_B_CONFIG,
    continuityEligible: false,
    psicologoUid: 'prof-b',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  assert.equal(quoteProfA.finalPrice, 35000)
  assert.equal(quoteProfB.finalPrice, 48000)
  assert.equal(quoteProfB.tariffType, 'PUBLICA')
})

test('7. Igualdad de precio para el consultante entre modalidad online y presencial', () => {
  const online = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const presencial = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'presencial',
    nowIso: '2026-12-20T12:00:00Z',
  })
  assert.equal(online.finalPrice, presencial.finalPrice)
  assert.equal(online.publicPrice, presencial.publicPrice)
})

test('8. Aumento de tarifa pública mantiene precio protegido de continuidad y ajusta diferencia', () => {
  const raisedConfig = { ...PROF_A_CONFIG, publicPrice: 50000, version: 3 }
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: raisedConfig,
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'online',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const rows = buildTariffBreakdownRows(backendEngine.projectPublicQuote(resolved))
  assert.equal(rows.baseFormatted, '$50.000')
  assert.equal(rows.adjustmentFormatted, '-$15.000')
  assert.equal(rows.totalFormatted, '$35.000')
})

test('9. Cotización expirada (410) y detección de cambio de precio exigen confirmación explícita', () => {
  const pastIso = new Date(Date.now() - 60_000).toISOString()
  const futureIso = new Date(Date.now() + 30 * 60_000).toISOString()

  assert.equal(isQuoteExpired({ expiresAtIso: pastIso }), true)
  assert.equal(isQuoteExpired({ expiresAtIso: futureIso }), false)

  const err410 = Object.assign(new Error('Expired'), { status: 410, code: 'QUOTE_EXPIRED' })
  const classified = classifyTariffError(err410)
  assert.equal(classified.kind, 'QUOTE_EXPIRED')
  assert.equal(classified.shouldRequote, true)

  assert.equal(hasQuotePriceChanged({ finalPrice: 35000 }, { finalPrice: 45000 }), true)
  assert.equal(hasQuotePriceChanged({ finalPrice: 35000 }, { finalPrice: 35000 }), false)
})

test('10. Falla de API tarifaria (503) clasifica como error controlado fail-closed', () => {
  const err503 = Object.assign(new Error('Servicio temporalmente no disponible'), { status: 503 })
  const classified = classifyTariffError(err503)
  assert.equal(classified.kind, 'TARIFF_UNAVAILABLE')
  assert.equal(classified.shouldRequote, false)
  assert.ok(classified.message.length > 10)
})

test('11. Cambio o discrepancia de correo/RUT (403 QUOTE_OWNER_MISMATCH) dispara recotización controlada', () => {
  const err403 = Object.assign(new Error('Forbidden'), { status: 403, code: 'QUOTE_OWNER_MISMATCH' })
  const classified = classifyTariffError(err403)
  assert.equal(classified.kind, 'QUOTE_OWNER_MISMATCH')
  assert.equal(classified.shouldRequote, true)
  assert.match(classified.message, /correo|rut/i)
})

test('12. Proyección pública jamás expone porcentajes Centro, honorarios ni retenciones', () => {
  const resolved = backendEngine.resolvePrivateTariff({
    professionalConfig: PROF_A_CONFIG,
    continuityEligible: true,
    psicologoUid: 'prof-a',
    modality: 'presencial',
    nowIso: '2026-12-20T12:00:00Z',
  })
  const pubQuote = backendEngine.projectPublicQuote({ ...resolved, quoteId: 'q-sec-1' })
  const normalized = normalizeTariffQuote(pubQuote)

  for (const forbidden of [
    'financialDistribution',
    'centerShareBps',
    'centerSharePct',
    'centerShareAmount',
    'professionalGrossAmount',
    'retentionBps',
    'retentionAmount',
    'professionalNetAmount',
  ]) {
    assert.equal(forbidden in pubQuote, false, `Campo interno filtrado en projectPublicQuote: ${forbidden}`)
    assert.equal(forbidden in normalized, false, `Campo interno filtrado en normalizeTariffQuote: ${forbidden}`)
  }
})

test('13. Inmutabilidad histórica: tariffSummary de una reserva antigua no cambia al subir tarifa pública', () => {
  const historicalSummary = {
    currency: 'CLP',
    publicPrice: 45000,
    finalPrice: 35000,
    adjustment: 10000,
    tariffType: 'CONTINUIDAD',
    adjustmentLabel: 'Ajuste por tarifa de continuidad',
    ruleVersion: 'cont:prof-a:v2',
  }
  const rows = buildTariffBreakdownRows(historicalSummary)
  assert.equal(rows.baseFormatted, '$45.000')
  assert.equal(rows.adjustmentFormatted, '-$10.000')
  assert.equal(rows.totalFormatted, '$35.000')
})

test('14. Formato CLP siempre entero sin decimales y sin lenguaje promocional', () => {
  assert.equal(formatClp(45000), '$45.000')
  assert.equal(formatClp(45000.4), '$45.000')
  assert.equal(formatClp(-10000), '-$10.000')
  assert.equal(formatClp(0), '$0')

  const rows = buildTariffBreakdownRows({
    publicPrice: 45000,
    finalPrice: 35000,
    adjustment: 10000,
    tariffType: 'CONTINUIDAD',
    adjustmentLabel: 'Ajuste por tarifa de continuidad',
  })
  const allText = `${rows.baseLabel} ${rows.adjustmentLabel} ${rows.totalLabel}`.toLowerCase()
  assert.equal(allText.includes('antiguo'), false)
  assert.equal(allText.includes('promo'), false)
  assert.equal(allText.includes('oferta'), false)
})
