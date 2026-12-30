import { createPatientApi } from './patientApi'

const baseURL = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
const patientBaseURL = (import.meta.env.VITE_PATIENT_API_BASE || '').replace(/\/$/, '')
const patientApi = createPatientApi(patientBaseURL)

export function normalizeModalidades(raw){
  const list = Array.isArray(raw) ? raw : (raw ? [raw] : [])
  const out = []
  for (const entry of list){
    const text = String(entry || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
    if (!text.trim()) continue
    if (text.includes('ambas') || (text.includes('presencial') && text.includes('online'))){
      if (!out.includes('presencial')) out.push('presencial')
      if (!out.includes('online')) out.push('online')
      continue
    }
    if (text.includes('presencial') && !out.includes('presencial')) out.push('presencial')
    if (text.includes('online') && !out.includes('online')) out.push('online')
  }
  return out.length ? out : ['online']
}

function normalizePsychologist(p){
  if (!p || typeof p !== 'object') return p
  const id = p.id || p.uid
  const duraciones = Array.isArray(p.duraciones) && p.duraciones.length
    ? p.duraciones
        .map(d => (typeof d === 'object' ? { minutos: Number(d.minutos) || 50, precio: Number(d.precio ?? p.precio_base ?? 0) } : { minutos: Number(d) || 50, precio: Number(p.precio_base ?? 0) }))
        .filter(d => d.minutos > 0)
    : (p.precio_base ? [{ minutos: 50, precio: Number(p.precio_base) }] : [{ minutos: 50, precio: 0 }])

  return {
    ...p,
    id,
    uid: p.uid || id,
    modalidades: normalizeModalidades(p.modalidades),
    duraciones,
  }
}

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
  const isPublic = path.startsWith('/api/public/')
  const res = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: isPublic ? 'omit' : 'include',
  })
  if (!res.ok) {
    let message = `Error ${res.status}`
    let errorData = null
    try {
      errorData = await res.json()
      message = errorData?.message || errorData?.error || errorData?.reason || message
    } catch {
      const text = await res.text().catch(() => '')
      if (text) message = text
    }
    const err = new Error(message)
    err.status = res.status
    err.code = errorData?.code || null
    err.data = errorData
    throw err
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

function getOrCreateIdempotencyKey(payload){
  const signature = JSON.stringify([
    payload.psicologoUid,
    payload.inicioIso,
    payload.servicio?.modalidad,
    payload.servicio?.duracionMin,
    payload.pacienteEmail,
    payload.quoteId || '',
  ])
  try {
    const raw = sessionStorage.getItem('syhBookingIdemp')
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && parsed.signature === signature && parsed.key) {
      return parsed.key
    }
    const key = typeof crypto?.randomUUID === 'function'
      ? `csh-${crypto.randomUUID()}`
      : `csh-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    sessionStorage.setItem('syhBookingIdemp', JSON.stringify({ signature, key }))
    return key
  } catch {
    return `csh-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

export function submitTransbankPostForm(url, token){
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = url
  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'token_ws'
  input.value = token
  form.appendChild(input)
  document.body.appendChild(form)
  form.submit()
}

export const Api = {
  async listPsychologists(params = {}){
    const data = await http(`/api/public/psicologos${buildQueryString(params)}`, { method: 'GET' })
    const rawItems = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : [])
    return { items: rawItems.map(normalizePsychologist) }
  },
  async getPsychologist(id){
    if (!id) throw new Error('Identificador de profesional requerido.')
    const data = await http(`/api/public/psicologos/${encodeURIComponent(id)}`, { method: 'GET' })
    return normalizePsychologist(data?.item || data)
  },
  async getReviews(id){
    if (!id) throw new Error('Identificador de profesional requerido.')
    const data = await http(`/api/public/psicologos/${encodeURIComponent(id)}/reviews`, { method: 'GET' })
    return {
      summary: data?.summary || { ratingAvg: 0, ratingCount: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, topTags: [] },
      items: Array.isArray(data?.items) ? data.items : [],
    }
  },
  async createReview(id, payload){
    if (!id) throw new Error('Identificador de profesional requerido.')
    return http(`/api/public/psicologos/${encodeURIComponent(id)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  async getSlots({ psicologoUid, from, to, duration, modality, fonasa }){
    if (!psicologoUid) throw new Error('Identificador de profesional requerido.')
    if (!patientBaseURL && !baseURL) {
      throw new Error('El servicio de agenda aún no está configurado (VITE_PATIENT_API_BASE o VITE_API_BASE).')
    }
    const cleanModality = modality ? normalizeModalidades(modality)[0] : undefined
    const fonasaParam = fonasa ? 'true' : undefined
    if (patientBaseURL) {
      return patientApi.slots({ psicologoUid, from, to, duration, modality: cleanModality, fonasa: fonasaParam })
    }
    const qs = buildQueryString({ from, to, duration, modality: cleanModality, fonasa: fonasaParam })
    return http(`/api/public/psicologos/${encodeURIComponent(psicologoUid)}/slots${qs}`, { method: 'GET' })
  },
  async quotePrivateTariff({
    psicologoUid,
    modalidad,
    duracionMin,
    pacienteEmail,
    pacienteRut,
    serviceKey = 'psicoterapia_individual',
  }){
    if (!psicologoUid) throw new Error('Identificador de profesional requerido.')
    const cleanEmail = String(pacienteEmail || '').trim().toLowerCase()
    const cleanRut = String(pacienteRut || '').trim()
    if (!cleanEmail || !cleanRut) {
      const err = new Error('Ingresa tu correo electrónico y RUT para verificar tu tarifa.')
      err.status = 400
      throw err
    }
    const cleanModality = modalidad ? normalizeModalidades(modalidad)[0] : 'online'
    const data = await http('/api/public/tarifas/cotizar', {
      method: 'POST',
      headers: {
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        psicologoUid,
        serviceKey,
        modalidad: cleanModality,
        duracionMin: Number(duracionMin) || 50,
        pacienteEmail: cleanEmail,
        pacienteRut: cleanRut,
      }),
    })
    return data?.quote || data
  },
  async createBooking(payload){
    if (patientBaseURL) {
      return patientApi.create(payload)
    }
    const idempotencyKey = getOrCreateIdempotencyKey(payload)
    const result = await http('/api/public/reservas', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ ...payload, idempotencyKey }),
    })
    if (result?.reservaId && result?.accessToken) {
      sessionStorage.setItem(`patientAccess:${result.reservaId}`, result.accessToken)
      sessionStorage.setItem('patientPendingId', String(result.reservaId))
    }
    return result
  },
  async getBooking(id, explicitToken){
    if (patientBaseURL) {
      return patientApi.get(id)
    }
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token) throw new Error('Abre la reserva desde el enlace enviado a tu correo o desde el navegador donde iniciaste el pago.')
    if (explicitToken) sessionStorage.setItem(`patientAccess:${id}`, explicitToken)
    return http(`/api/public/reservas/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: { 'X-SYH-Access-Token': token },
    })
  },
  async verifyPayment(id, explicitToken){
    if (patientBaseURL) {
      return patientApi.get(id)
    }
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token) throw new Error('Abre la reserva desde el enlace enviado a tu correo o desde el navegador donde iniciaste el pago.')
    if (explicitToken) sessionStorage.setItem(`patientAccess:${id}`, explicitToken)
    return http(`/api/public/reservas/${encodeURIComponent(id)}/verificar-pago`, {
      method: 'POST',
      headers: { 'X-SYH-Access-Token': token },
    })
  },
  async retryPayment(id, explicitToken){
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token) throw new Error('Enlace de reserva inválido o sin token de seguridad.')
    return http(`/api/public/reservas/${encodeURIComponent(id)}/reintentar-pago`, {
      method: 'POST',
      headers: { 'X-SYH-Access-Token': token },
    })
  },
  async rescheduleBooking(id, nuevoInicioIso, explicitToken){
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token) throw new Error('Enlace de gestión inválido o sin token.')
    return http(`/api/public/reservas/${encodeURIComponent(id)}/reagendar`, {
      method: 'POST',
      headers: { 'X-SYH-Access-Token': token },
      body: JSON.stringify({ nuevoInicioIso }),
    })
  },
  async cancelWebBooking(id, motivo, explicitToken){
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token) throw new Error('Enlace de gestión inválido o sin token.')
    return http(`/api/public/reservas/${encodeURIComponent(id)}/cancelar`, {
      method: 'POST',
      headers: { 'X-SYH-Access-Token': token },
      body: JSON.stringify({ motivo }),
    })
  },
  async fetchDteDraftPdfBlobUrl(id, explicitToken){
    const token = explicitToken || sessionStorage.getItem(`patientAccess:${id}`)
    if (!token || !baseURL) throw new Error('No se pudo descargar el borrador PDF.')
    const res = await fetch(`${baseURL}/api/public/reservas/${encodeURIComponent(id)}/borrador-pdf`, {
      method: 'GET',
      headers: { 'X-SYH-Access-Token': token },
      credentials: 'omit',
    })
    if (!res.ok) throw new Error('El borrador PDF aún no está disponible para descarga.')
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  },
  async getRecurrencePortal(recurrenceId, portalToken){
    if (!recurrenceId || !portalToken) {
      const err = new Error('Enlace de sesiones recurrentes incompleto o inválido.')
      err.status = 401
      throw err
    }
    const qs = buildQueryString({ recurrenceId, t: portalToken })
    return http(`/api/public/recurrencias/mis-sesiones${qs}`, {
      method: 'GET',
      headers: { 'x-syh-recurrence-token': portalToken },
    })
  },
  async getRecurrenceOccurrence(occId, paymentToken){
    if (!occId || !paymentToken) {
      const err = new Error('Enlace de pago incompleto o inválido.')
      err.status = 401
      throw err
    }
    const qs = buildQueryString({ t: paymentToken })
    return http(`/api/public/recurrencias/sesiones/${encodeURIComponent(occId)}${qs}`, {
      method: 'GET',
      headers: { 'x-syh-payment-token': paymentToken },
    })
  },
  async initRecurrencePayment(occId, paymentToken){
    if (!occId || !paymentToken) {
      const err = new Error('Token de pago requerido.')
      err.status = 401
      throw err
    }
    return http(`/api/public/recurrencias/sesiones/${encodeURIComponent(occId)}/iniciar-pago`, {
      method: 'POST',
      headers: { 'x-syh-payment-token': paymentToken },
      body: JSON.stringify({ paymentToken }),
    })
  },
  async confirmRecurrencePayment(occId, paymentToken){
    if (!occId || !paymentToken) {
      const err = new Error('Token de pago requerido.')
      err.status = 401
      throw err
    }
    return http(`/api/public/recurrencias/sesiones/${encodeURIComponent(occId)}/confirmar-pago`, {
      method: 'POST',
      headers: { 'x-syh-payment-token': paymentToken },
      body: JSON.stringify({ paymentToken }),
    })
  },
  async submitRecurrenceRequest(recurrenceId, portalToken, { tipo, mensaje }){
    if (!recurrenceId || !portalToken) {
      const err = new Error('Token de acceso requerido.')
      err.status = 401
      throw err
    }
    return http(`/api/public/recurrencias/${encodeURIComponent(recurrenceId)}/solicitud`, {
      method: 'POST',
      headers: { 'x-syh-recurrence-token': portalToken },
      body: JSON.stringify({ tipo, mensaje }),
    })
  },
  async cancelBooking(){ throw new Error('Coordina la cancelación directamente con tu psicólogo con al menos 24 horas de anticipación.') },
  async initPayment(payload){ return Api.createBooking(payload) },
  async createZoomMeeting({ topic, startIso, durationMin }){
    return http(`/api/integrations/zoom/createMeeting`, {
      method: 'POST',
      body: JSON.stringify({ topic, startIso, durationMin })
    })
  }
}
