import { DateTime, Interval } from 'luxon'

export const CHILE_TZ = 'America/Santiago'
export const TZ = CHILE_TZ

const CHILE_ZONES = new Set([
  'America/Santiago',
  'Chile/Continental',
  'America/Punta_Arenas',
  'Pacific/Easter',
  'Chile/EasterIsland',
])

export function detectUserTimezone(){
  try {
    const raw = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (!raw) return CHILE_TZ
    if (raw === 'Chile/Continental') return CHILE_TZ
    const test = DateTime.now().setZone(raw)
    return test.isValid ? raw : CHILE_TZ
  } catch {
    return CHILE_TZ
  }
}

export function isChileTimezone(zone = detectUserTimezone()){
  return CHILE_ZONES.has(String(zone || CHILE_TZ))
}

export function getTimezoneCity(zone = CHILE_TZ){
  const z = String(zone || CHILE_TZ)
  if (z === 'America/Santiago' || z === 'Chile/Continental') return 'Chile'
  const parts = z.split('/')
  const rawCity = parts[parts.length - 1] || z
  return rawCity.replace(/_/g, ' ')
}

export function getTimezoneLabel(zone = CHILE_TZ){
  const z = String(zone || CHILE_TZ)
  const dt = DateTime.now().setZone(z)
  const offset = dt.isValid ? dt.toFormat('ZZZZ') : 'GMT-3'
  const city = getTimezoneCity(z)
  return `${city} (${offset})`
}

export function now(zone = TZ){ return DateTime.now().setZone(zone) }

export function toISO(dt, zone = TZ){
  return (typeof dt === 'string' ? DateTime.fromISO(dt, { zone }) : dt).toISO()
}

export function formatDate(dt, zone = TZ){
  const d = typeof dt === 'string' ? DateTime.fromISO(dt, { zone }) : dt
  return d.setZone(zone).toFormat('dd/LL/yyyy')
}

export function formatTime(dt, zone = TZ){
  const d = typeof dt === 'string' ? DateTime.fromISO(dt, { zone }) : dt
  return d.setZone(zone).toFormat('HH:mm')
}

export function formatTimeWithChileRef(iso, zone = TZ){
  const local = formatTime(iso, zone)
  if (!zone || zone === CHILE_TZ || zone === 'Chile/Continental') {
    return { local, chile: null }
  }
  return { local, chile: formatTime(iso, CHILE_TZ) }
}

export function addMinutes(dt, minutes){
  const d = typeof dt === 'string' ? DateTime.fromISO(dt, { zone: TZ }) : dt
  return d.plus({ minutes })
}

export function getRange(fromIso, toIso){
  const a = DateTime.fromISO(fromIso, { zone: TZ })
  const b = DateTime.fromISO(toIso, { zone: TZ })
  return Interval.fromDateTimes(a, b)
}

export function getNextTwoWeeks(){
  const start = now().startOf('day')
  const end = start.plus({ weeks: 2 })
  return { from: start.toISO(), to: end.toISO() }
}

export function weekdayKey(dt){
  const w = (typeof dt === 'string' ? DateTime.fromISO(dt, { zone: TZ }) : dt).setZone(TZ).weekday // 1..7
  return ['lun','mar','mie','jue','vie','sab','dom'][w-1]
}

export function parseRange(range){
  const [s,e] = range.split('-')
  return [s.trim(), e.trim()]
}

export function generateSlots(agendaConfig, fromIso, toIso, busy = []){
  const { intervaloMin = 30, horarioSemana = {}, bloqueos = [] } = agendaConfig || {}
  const from = DateTime.fromISO(fromIso, { zone: TZ })
  const to = DateTime.fromISO(toIso, { zone: TZ })
  const out = []

  // convert busy and bloqueos to intervals
  const busyIntervals = [
    ...busy.map(b => Interval.fromDateTimes(DateTime.fromISO(b.start, { zone: TZ }), DateTime.fromISO(b.end, { zone: TZ }))),
    ...bloqueos.map(r => {
      const [s,e] = r.split('/')
      return Interval.fromDateTimes(DateTime.fromISO(s, { zone: TZ }), DateTime.fromISO(e, { zone: TZ }))
    })
  ]

  let cursor = from.startOf('day')
  while (cursor < to){
    const dayKey = weekdayKey(cursor)
    const ranges = horarioSemana[dayKey] || []
    for (const r of ranges){
      const [hstart, hend] = parseRange(r)
      let slotStart = DateTime.fromISO(cursor.toFormat('yyyy-LL-dd') + 'T' + hstart, { zone: TZ })
      const windowEnd = DateTime.fromISO(cursor.toFormat('yyyy-LL-dd') + 'T' + hend, { zone: TZ })
      while (slotStart.plus({ minutes: intervaloMin }) <= windowEnd){
        const slotEnd = slotStart.plus({ minutes: intervaloMin })
        const iv = Interval.fromDateTimes(slotStart, slotEnd)
        const overlaps = busyIntervals.some(b => b.overlaps(iv))
        if (!overlaps && iv.start >= from && iv.end <= to){
          out.push({ start: iv.start.toISO(), end: iv.end.toISO() })
        }
        slotStart = slotEnd
      }
    }
    cursor = cursor.plus({ days: 1 })
  }
  return out
}

export function toPeso(amount){
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(amount||0)
}

export function icsFromBooking({ title, description, location, inicioIso, finIso }){
  const dtStart = DateTime.fromISO(inicioIso, { zone: TZ })
  const dtEnd = DateTime.fromISO(finIso, { zone: TZ })
  const fmt = (d) => d.toUTC().toFormat("yyyyLLdd'T'HHmmss'Z'")
  const uid = `ser-hacer-${dtStart.toMillis()}@booking`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Centro Ser y Hacer//Booking//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${fmt(DateTime.now())}`,
    `DTSTART:${fmt(dtStart)}`,
    `DTEND:${fmt(dtEnd)}`,
    `SUMMARY:${escapeICS(title||'Consulta psicológica')}`,
    description ? `DESCRIPTION:${escapeICS(description)}` : undefined,
    location ? `LOCATION:${escapeICS(location)}` : undefined,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
}

function escapeICS(v=''){
  return String(v).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/, '\\,').replace(/;/,'\\;')
}

