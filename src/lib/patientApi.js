// This transport deliberately has no successful mock/fallback for financial operations.
export function createPatientApi(base, fetcher = fetch, storage = sessionStorage) {
  async function request(path, options = {}) {
    if (!base) throw new Error('El servicio de reservas de pacientes aún no está configurado.')
    const response = await fetcher(`${base.replace(/\/$/, '')}/patient${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'No se pudo procesar la reserva.')
    return data
  }
  return {
    slots(params) { return request(`/slots?${new URLSearchParams(params)}`) },
    async create(payload) {
      const signature = JSON.stringify([payload.psicologoUid, payload.inicioIso, payload.servicio, payload.pacienteEmail])
      let pending
      try { pending = JSON.parse(storage.getItem('patientRequest')) } catch {}
      if (!pending || pending.signature !== signature) {
        const bytes = crypto.getRandomValues(new Uint8Array(32))
        pending = { signature, request_key: crypto.randomUUID(), access_token: Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('') }
        storage.setItem('patientRequest', JSON.stringify(pending))
      }
      const result = await request('/consultations', {
        method: 'POST',
        body: JSON.stringify({ ...payload, booking_origin: 'centro_paciente', request_key: pending.request_key, access_token: pending.access_token }),
      })
      storage.setItem(`patientAccess:${result.reservaId}`, pending.access_token)
      storage.setItem('patientPendingId', String(result.reservaId))
      return result
    },
    get(id) {
      const token = storage.getItem(`patientAccess:${id}`)
      if (!token) throw new Error('Abre la reserva desde el navegador donde realizaste el pago.')
      return request(`/consultations/${encodeURIComponent(id)}`, { headers: { 'X-SYH-Access-Token': token } })
    },
  }
}
