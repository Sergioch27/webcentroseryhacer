import { DateTime, Interval } from 'luxon'

export const TZ = 'America/Santiago'

export function now(){ return DateTime.now().setZone(TZ) }

export function toISO(dt){
  return (typeof dt === 'string' ? DateTime.fromISO(dt, { zone: TZ }) : dt).toISO()
}

export function formatDate(dt){
  const d = typeof dt === 'string' ? DateTime.fromISO(dt, { zone: TZ }) : dt
  return d.setZone(TZ).toFormat('dd/LL/yyyy')
}

export function formatTime(dt){
  const d = typeof dt === 'string' ? DateTime.fromISO(dt, { zone: TZ }) : dt
  return d.setZone(TZ).toFormat('HH:mm')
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

