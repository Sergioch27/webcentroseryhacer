import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase'

// Simple API layer with mock fallback.
// If VITE_API_BASE is provided, requests can be pointed to the real proxy.

const baseURL = import.meta.env.VITE_API_BASE || ''
const useMock = !baseURL
const useFirebase = !!db

// In-memory mock data for development

function sleep(ms){ return new Promise(r => setTimeout(r, ms)) }

async function http(path, options){
  if (useMock) throw new Error('mock')
  const url = `${baseURL}${path}`
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options,
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

function normalizeBlockedIntervals(res){
  if (!res) return []
  const list = []
  const append = (arr = []) => { if (Array.isArray(arr)) list.push(...arr) }
  append(Array.isArray(res) ? res : res?.unavailable)
  append(res?.blocked)
  append(res?.bloqueos)
  append(res?.busy)
  append(res?.calendar)
  append(res?.calendars)
  append(res?.eventos)
  return list
    .map(item => {
      const start = item?.start || item?.inicioIso || item?.startIso || item?.fechaHora || item?.fechaHoraInicio || item?.inicio
      const end = item?.end || item?.finIso || item?.endIso || item?.fechaHoraFin || item?.fin
      if (!start || !end) return null
      return { start, end, reason: item?.reason || item?.motivo || res?.reason || 'No disponible' }
    })
    .filter(Boolean)
}

function intervalsOverlap(a, b){
  return !(new Date(a.end).getTime() <= new Date(b.start).getTime() || new Date(a.start).getTime() >= new Date(b.end).getTime())
}

function uniqIntervals(list = []){
  const seen = new Set()
  return list.filter(item => {
    const key = `${item.start}|${item.end}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function normalizePsicologo(docSnap){
  if (!docSnap) return null
  const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap
  const id = docSnap.id || data?.uid
  if (!id) return null
  return { id, uid: id, ...data }
}

async function fetchPsychologistsFromFirestore(params = {}){
  if (!useFirebase) return null
  const snap = await getDocs(collection(db, 'psicologos'))
  let items = snap.docs.map(normalizePsicologo).filter(Boolean)
  const { especialidad, modalidad, comuna, orden } = params
  if (especialidad) items = items.filter(p => Array.isArray(p?.especialidades) && p.especialidades.includes(especialidad))
  if (modalidad) items = items.filter(p => Array.isArray(p?.modalidades) && p.modalidades.includes(modalidad))
  if (comuna) items = items.filter(p => p?.comuna === comuna)
  if (orden === 'rating') items.sort((a,b)=> (b?.ratingAvg || 0) - (a?.ratingAvg || 0))
  if (orden === 'precio') items.sort((a,b)=> (a?.precio_base || 0) - (b?.precio_base || 0))
  return { items }
}

async function fetchPsychologistFromFirestore(id){
  if (!useFirebase || !id) return null
  const snap = await getDoc(doc(db, 'psicologos', id))
  return normalizePsicologo(snap)
}

function toMs(v){
  if (v === undefined || v === null) return null
  const n = typeof v === 'number' ? v : new Date(v).getTime()
  return Number.isFinite(n) ? n : null
}

function toIsoOrNull(v){
  const ms = toMs(v)
  if (!ms) return null
  return new Date(ms).toISOString()
}

async function fetchSlotsFromFirestore({ psicologoUid, from, to }){
  if (!useFirebase || !psicologoUid) return null
  const [cfgSnap, resSnap, blkSnap, dispSnap] = await Promise.all([
    getDoc(doc(db, 'psicologos', psicologoUid, 'agendaConfig', 'config')).catch(()=>null),
    getDocs(query(collection(db, 'reservas'), where('psicologoUid','==', psicologoUid))),
    getDocs(collection(db, 'psicologos', psicologoUid, 'bloqueos')),
    getDocs(collection(db, 'psicologos', psicologoUid, 'disponibles')),
  ])

  const intervaloMin = Number(cfgSnap?.data?.()?.intervaloMin || cfgSnap?.data()?.intervaloMin || 30) || 30
  const fromMs = toMs(from)
  const toMsVal = toMs(to)
  const windowOverlap = (start, end) => {
    if (!fromMs || !toMsVal || !start || !end) return true
    return !(end <= fromMs || start >= toMsVal)
  }

  const blockedSlots = []

  resSnap?.docs?.forEach(d => {
    const data = d.data()
    if (!data) return
    if (data.estado && data.estado.toLowerCase() === 'cancelada') return
    const start = toIsoOrNull(data.inicioMs || data.inicioIso || data.start || data.startIso)
    const end = toIsoOrNull(data.finMs || data.finIso || data.end || data.endIso)
    if (!start || !end || !windowOverlap(toMs(start), toMs(end))) return
    blockedSlots.push({ start, end, reason: 'Reserva existente' })
  })

  blkSnap?.docs?.forEach(d => {
    const data = d.data()
    if (!data) return
    const start = toIsoOrNull(data.inicioMs || data.inicioIso)
    const end = toIsoOrNull(data.finMs || data.finIso)
    if (!start || !end || !windowOverlap(toMs(start), toMs(end))) return
    blockedSlots.push({ start, end, reason: data.motivo || 'Bloqueo' })
  })

  const busy = uniqIntervals(blockedSlots)

  const slots = []
  dispSnap?.docs?.forEach(d => {
    const data = d.data()
    if (!data) return
    const startMs = toMs(data.inicioMs || data.inicioIso)
    const endMs = toMs(data.finMs || data.finIso)
    if (!startMs || !endMs || startMs >= endMs || !windowOverlap(startMs, endMs)) return
    const step = intervaloMin * 60 * 1000
    let cursor = startMs
    while (cursor + step <= endMs){
      const slotStartIso = new Date(cursor).toISOString()
      const slotEndIso = new Date(cursor + step).toISOString()
      const overlaps = busy.some(b => intervalsOverlap({ start: slotStartIso, end: slotEndIso }, b))
      if (!overlaps){
        slots.push({ start: slotStartIso, end: slotEndIso })
      }
      cursor += step
    }
  })

  return { slots, blockedSlots: busy }
}

async function runCheckBookingCallback(payload){
  // Intenta primero la integracion provista por el cliente (window.sh_checkBooking_callback)
  if (typeof window !== 'undefined' && typeof window.sh_checkBooking_callback === 'function'){
    try {
      const res = await window.sh_checkBooking_callback(payload)
      if (res) return res
    } catch (err){
      console.warn('sh_checkBooking_callback error', err)
    }
  }
  // Si existe backend configurado, intentamos leer el endpoint equivalente
  if (!useMock){
    try {
      return await http(`/api/agenda/check`, { method:'POST', body: JSON.stringify(payload) })
    } catch (err){
      console.warn('check availability fallback', err.message)
    }
  }
  return null
}

export const Api = {
  async listPsychologists(params = {}){
    try {
      return await http(`/api/psicologos?`+new URLSearchParams(params), { method: 'GET' })
    } catch(e){
      try {
        const res = await fetchPsychologistsFromFirestore(params)
        if (res) return res
      } catch (fireErr){
        console.warn('Firestore listPsychologists fallback', fireErr?.message || fireErr)
      }
      // Mock implementation
      await sleep(300)
      let items = [...mock.psicologos]
      const { especialidad, modalidad, comuna, orden } = params
      if (especialidad) items = items.filter(p => p.especialidades.includes(especialidad))
      if (modalidad) items = items.filter(p => p.modalidades.includes(modalidad))
      if (comuna) items = items.filter(p => p.comuna === comuna)
      if (orden === 'rating') items.sort((a,b)=> b.ratingAvg - a.ratingAvg)
      if (orden === 'precio') items.sort((a,b)=> (a.precio_base||0) - (b.precio_base||0))
      return { items }
    }
  },
  async getPsychologist(id){
    try { return await http(`/api/psicologos/${id}`, { method: 'GET' }) }
    catch(e){
      try {
        const p = await fetchPsychologistFromFirestore(id)
        if (p) return p
      } catch (fireErr){
        console.warn('Firestore getPsychologist fallback', fireErr?.message || fireErr)
      }
      await sleep(200)
      const p = mock.psicologos.find(x => x.id === id || x.uid === id)
      if (!p) throw new Error('No encontrado')
      return p
    }
  },
  async getSlots({ psicologoUid, from, to }){
    let slots = []
    let blockedSlots = []

    try {
      const res = await http(`/api/agenda/slots?`+new URLSearchParams({ psicologoUid, from, to }), { method:'GET' })
      slots = res.slots || []
      blockedSlots = res.blockedSlots || res.bloqueos || []
    } catch(e){
      try {
        const res = await fetchSlotsFromFirestore({ psicologoUid, from, to })
        if (res){
          slots = res.slots || []
          blockedSlots = res.blockedSlots || res.bloqueos || []
        }
      } catch (fireErr){
        console.warn('Firestore getSlots fallback', fireErr?.message || fireErr)
      }
    }

    if (!slots.length && !blockedSlots.length){
      // Very simplified slots generator based on agendaConfig and existing mock.reservas
      await sleep(200)
      const p = mock.psicologos.find(x => x.uid === psicologoUid)
      if (!p) return { slots: [], blockedSlots: [] }
      const { generateSlots } = await import('./dates.js')
      const existing = mock.reservas
        .filter(r => r.psicologoUid === psicologoUid && r.estado !== 'cancelada')
        .map(r => ({ start: r.inicioIso, end: r.finIso, reason: 'Reserva existente' }))
      const extraBlocks = (p.agendaConfig?.bloqueos || []).map(r => {
        const [start, end] = r.split('/')
        if (!start || !end) return null
        return { start, end, reason: 'Bloqueado por profesional' }
      }).filter(Boolean)
      slots = generateSlots(p.agendaConfig, from, to, existing)
      blockedSlots = [...existing, ...extraBlocks]
    }

    const callbackRes = await runCheckBookingCallback({ psicologoUid, from, to, slots })
    if (Array.isArray(callbackRes?.slots)) slots = callbackRes.slots
    const callbackBlocked = normalizeBlockedIntervals(callbackRes)
    const mergedBlocked = uniqIntervals([...(blockedSlots||[]), ...callbackBlocked])
    const availableSlots = slots.filter(s => !mergedBlocked.some(b => intervalsOverlap(s, b)))

    return { slots: availableSlots, blockedSlots: mergedBlocked }
  },
  async createBooking(payload){
    try { return await http(`/api/reservas`, { method:'POST', body: JSON.stringify(payload) }) }
    catch(e){
      await sleep(400)
      // naive collision check
      const overlap = mock.reservas.find(r => r.psicologoUid === payload.psicologoUid && r.estado !== 'cancelada' && !(payload.finIso <= r.inicioIso || payload.inicioIso >= r.finIso))
      if (overlap) throw new Error('El horario ya no está disponible. Elige otro.')
      const reservaId = `r_${Date.now()}`
      const prof = mock.psicologos.find(p => p.uid === payload.psicologoUid)
      mock.reservas.push({ id: reservaId, estado:'confirmada', origen:'web_public', createdAt: Date.now(), createdAtIso: new Date().toISOString(), psicologoNombre: prof?.nombre, ...payload })
      return { reservaId, status: 'confirmada' }
    }
  },
  async getBooking(reservaId){
    try { return await http(`/api/reservas/${reservaId}`, { method:'GET' }) }
    catch(e){
      await sleep(200)
      const r = mock.reservas.find(x => x.id === reservaId)
      if (!r) throw new Error('Reserva no encontrada')
      return r
    }
  },
  async cancelBooking(reservaId){
    try { return await http(`/api/reservas/${reservaId}/cancelar`, { method:'POST' }) }
    catch(e){
      await sleep(200)
      const r = mock.reservas.find(x => x.id === reservaId)
      if (!r) throw new Error('Reserva no encontrada')
      r.estado = 'cancelada'
      return { ok: true }
    }
  },
  async initPayment(tbPayload){
    try { return await http(`/api/pagos/transbank/iniciar`, { method:'POST', body: JSON.stringify(tbPayload) }) }
    catch(e){ await sleep(300); return { redirectUrl: `/pago/resultado?status=APROBADO&mock=1` } }
  },
  async createZoomMeeting({ topic, startIso, durationMin }){
    try { return await http(`/api/integrations/zoom/createMeeting`, { method:'POST', body: JSON.stringify({ topic, startIso, durationMin }) }) }
    catch(e){ await sleep(150); return { joinUrl: 'https://zoom.us/j/123456789?pwd=abcdef' } }
  }
}

export function getMockPsychologists(){ return mock.psicologos }
