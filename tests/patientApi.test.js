import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { createPatientApi } from '../src/lib/patientApi.js'
globalThis.crypto ??= webcrypto
const store = () => { const data = new Map(); return { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) } }
test('API failure never becomes an approved payment or local booking', async () => {
  const api = createPatientApi('https://example.test/wp-json/app/v1', async () => ({ ok: false, json: async () => ({ message: 'Box ocupado' }) }), store())
  await assert.rejects(api.create({}), /Box ocupado/)
})
test('missing server configuration fails closed', async () => {
  const api = createPatientApi('', () => assert.fail('must not fetch'), store())
  await assert.rejects(api.create({}), /configurado/)
})
test('retries keep the idempotency key and status lookup uses a private header', async () => {
  const calls = []
  const api = createPatientApi('https://example.test/wp-json/app/v1/', async (url,options) => {
    calls.push({url,...options}); return { ok: true, json: async () => ({ reservaId: 81, status: 'held' }) }
  }, store())
  const payload = { psicologoUid: 'u1', inicioIso: '2030-01-01T09:00:00-03:00', servicio: { modalidad: 'presencial', duracionMin: 60 } }
  await api.create(payload); await api.create(payload); await api.get(81)
  const a=JSON.parse(calls[0].body), b=JSON.parse(calls[1].body)
  assert.equal(a.request_key,b.request_key)
  assert.equal(a.booking_origin,'centro_paciente')
  assert.match(a.access_token,/^[a-f0-9]{64}$/)
  assert.equal(calls[2].headers['X-SYH-Access-Token'],a.access_token)
  assert.ok(!calls[2].url.includes(a.access_token))
})
