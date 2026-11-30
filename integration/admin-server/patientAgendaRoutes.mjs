import { createHmac, timingSafeEqual } from 'node:crypto'

function millis(value) {
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (typeof value === 'number') return value
  return Date.parse(value)
}
function interval(row) {
  const start = millis(row.inicioMs ?? row.inicioIso ?? row.start ?? row.startIso)
  const end = millis(row.finMs ?? row.finIso ?? row.end ?? row.endIso)
  return Number.isFinite(start) && Number.isFinite(end) && start < end ? { start, end } : null
}
export function agendaSlots({ available, bookings, blocks, from, to, duration, intervalMinutes = duration, now = Date.now() }) {
  const rangeStart = Date.parse(from), rangeEnd = Date.parse(to)
  const step = intervalMinutes * 60000
  const length = duration * 60000
  if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd) || rangeStart >= rangeEnd || !Number.isInteger(duration) || duration < 1 || duration > 1440 || rangeEnd - rangeStart > 32 * 86400000) throw new Error('Invalid range')
  if (!Number.isInteger(intervalMinutes) || intervalMinutes < 1 || intervalMinutes > 1440) throw new Error('Invalid interval')
  const busy = [...bookings.filter(r => !['cancelada', 'cancelled', 'expired', 'refunded', 'removed'].includes(String(r.estado || r.state).toLowerCase())), ...blocks].map(interval).filter(Boolean)
  const unique = new Map()
  for (const row of available) {
    const window = interval(row)
    if (!window) continue
    const first = Math.max(window.start, window.start + Math.max(0, Math.ceil((rangeStart - window.start) / step)) * step)
    for (let start = first; start + length <= Math.min(window.end, rangeEnd); start += step) {
      const end = start + length
      if (start <= now || busy.some(b => start < b.end && end > b.start)) continue
      unique.set(start, { start: new Date(start).toISOString(), end: new Date(end).toISOString() })
    }
  }
  return [...unique.values()].sort((a,b) => a.start.localeCompare(b.start))
}
export function validSignature(body, timestamp, signature, secret, now = Date.now()) {
  if (!secret || !/^\d+$/.test(String(timestamp)) || Math.abs(now / 1000 - Number(timestamp)) > 60 || !/^[a-f0-9]{64}$/.test(String(signature))) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest()
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}

// Mount after express.json(). Reuses the panel's existing Firebase Admin instance.
export function registerPatientAgendaRoutes(app, { db, secret }) {
  app.post('/api/centro/patient-agenda', async (req,res) => {
    // WordPress signs an opaque JSON string so Express reserialization is irrelevant.
    const body = req.body?.payload
    if (typeof body !== 'string' || body.length > 4096 || !validSignature(body,req.get('X-SYH-Time'),req.get('X-SYH-Signature'),secret)) return res.status(401).json({ message: 'Unauthorized' })
    try {
      const input = JSON.parse(body)
      if (typeof input.uid !== 'string' || !input.uid || input.uid.includes('/') || !['online','presencial'].includes(input.modality)) return res.status(422).json({ message: 'Invalid request' })
      agendaSlots({ available: [], bookings: [], blocks: [], ...input }) // validate range before reads
      const professional = db.collection('psicologos').doc(input.uid)
      const [profile, available, blocks, bookings, config] = await Promise.all([
        professional.get(), professional.collection('disponibles').get(), professional.collection('bloqueos').get(),
        db.collection('reservas').where('psicologoUid','==',input.uid).get(),
        professional.collection('agendaConfig').doc('config').get(),
      ])
      if (!profile.exists || !profile.data().modalidades?.includes(input.modality) || !profile.data().duraciones?.some(d => Number(d.minutos) === input.duration)) return res.status(422).json({ message: 'Service unavailable' })
      const read = snap => snap.docs.map(doc => doc.data())
      const slots = agendaSlots({ ...input, intervalMinutes: Number(config.data()?.intervaloMin || 30), available: read(available), blocks: read(blocks), bookings: read(bookings) })
      return res.set('Cache-Control','no-store').json({ slots })
    } catch {
      return res.status(503).json({ message: 'Agenda unavailable' })
    }
  })
}
