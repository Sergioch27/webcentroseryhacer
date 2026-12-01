import { createPatientApi } from './patientApi'

const baseURL = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
const patientBaseURL = (import.meta.env.VITE_PATIENT_API_BASE || '').replace(/\/$/, '')
const patientApi = createPatientApi(patientBaseURL)

async function http(path, options = {}){
  if (!baseURL) {
    throw new Error('El servicio de catálogo de profesionales aún no está configurado (VITE_API_BASE).')
  }
  const url = `${baseURL}${path}`
  const method = (options.method || 'GET').toUpperCase()
  const headers = { ...(options.headers || {}) }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  const isPublicGet = method === 'GET' && path.startsWith('/api/public/')
  const res = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: isPublicGet ? 'omit' : 'include',
  })
  if (!res.ok) {
    let message = `Error ${res.status}`
    try {
      const data = await res.json()
      message = data?.message || data?.error || message
    } catch {
      const text = await res.text().catch(() => '')
      if (text) message = text
    }
    throw new Error(message)
  }
  return res.json()
}

function buildQueryString(params = {}){
  const search = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      search.set(k, v)
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const Api = {
  async listPsychologists(params = {}){
    const data = await http(`/api/public/psicologos${buildQueryString(params)}`, { method: 'GET' })
    const items = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : [])
    return { items }
  },
  async getPsychologist(id){
    if (!id) throw new Error('Identificador de profesional requerido.')
    const data = await http(`/api/public/psicologos/${encodeURIComponent(id)}`, { method: 'GET' })
    return data?.item || data
  },
  async getSlots({ psicologoUid, from, to, duration, modality }){
    if (!psicologoUid) throw new Error('Identificador de profesional requerido.')
    if (!patientBaseURL && !baseURL) {
      throw new Error('El servicio de agenda aún no está configurado (VITE_PATIENT_API_BASE o VITE_API_BASE).')
    }
    if (patientBaseURL) {
      return patientApi.slots({ psicologoUid, from, to, duration, modality })
    }
    const qs = buildQueryString({ from, to, duration, modality })
    return http(`/api/public/psicologos/${encodeURIComponent(psicologoUid)}/slots${qs}`, { method: 'GET' })
  },
  async createBooking(payload){ return patientApi.create(payload) },
  async getBooking(id){ return patientApi.get(id) },
  async cancelBooking(){ throw new Error('Solicita la cancelación al Centro.') },
  async initPayment(payload){ return patientApi.create(payload) },
  async createZoomMeeting({ topic, startIso, durationMin }){
    return http(`/api/integrations/zoom/createMeeting`, {
      method: 'POST',
      body: JSON.stringify({ topic, startIso, durationMin })
    })
  }
}
