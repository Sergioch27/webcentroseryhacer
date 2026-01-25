import { formatDate, formatTime, toPeso } from './dates'
import { isEmail } from './validation'

const EMAIL_WEBHOOK = import.meta.env.VITE_EMAIL_BOOKING_WEBHOOK
  || import.meta.env.VITE_EMAIL_WEBHOOK
  || import.meta.env.VITE_EMAIL_HOOK

const BRAND_NAME = import.meta.env.VITE_EMAIL_BRAND || 'Centro Ser y Hacer'
const MANAGE_URL_BASE = import.meta.env.VITE_BOOKING_MANAGE_URL || ''
const DEV_OUTBOX_KEY = 'devEmailOutbox'

const PSYCHOLOGIST_EMAIL_KEYS = [
  'email',
  'correo',
  'emailProfesional',
  'correoProfesional',
  'contactoEmail',
  'contactEmail',
  'notificacionesEmail',
  'adminEmail',
]

function normalizeEmail(email){
  return (email || '').trim().toLowerCase()
}

function pickFirstEmail(obj){
  if (!obj) return ''
  for (const key of PSYCHOLOGIST_EMAIL_KEYS){
    const value = obj[key]
    if (isEmail(value)) return value
  }
  return ''
}

function getBookingId(booking){
  return booking?.id || booking?.reservaId || booking?.bookingId || ''
}

function buildManageLink(booking){
  const bookingId = getBookingId(booking)
  if (!MANAGE_URL_BASE || !bookingId) return ''
  const joiner = MANAGE_URL_BASE.includes('?') ? '&' : '?'
  return `${MANAGE_URL_BASE}${joiner}reservaId=${encodeURIComponent(bookingId)}`
}

function escapeHtml(value){
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatBookingSummary(booking, psicologo){
  const date = booking?.inicioIso ? formatDate(booking.inicioIso) : ''
  const time = booking?.inicioIso ? formatTime(booking.inicioIso) : ''
  const duration = booking?.servicio?.duracionMin || booking?.duracionMin || ''
  const modality = booking?.servicio?.modalidad || booking?.modalidad || ''
  const price = booking?.servicio?.precio || booking?.precio || ''
  const meetingUrl = booking?.meetingUrl || booking?.meetingURL || ''
  const psicologoNombre = booking?.psicologoNombre || psicologo?.nombre || ''
  const pacienteNombre = booking?.pacienteNombre || booking?.nombre || ''
  const pacienteEmail = booking?.pacienteEmail || booking?.email || ''
  const pacienteTel = booking?.pacienteTel || booking?.telefono || booking?.tel || ''
  return {
    date,
    time,
    duration,
    modality,
    price,
    meetingUrl,
    psicologoNombre,
    pacienteNombre,
    pacienteEmail,
    pacienteTel,
  }
}

function buildPatientEmail(booking, psicologo){
  const bookingId = getBookingId(booking)
  const manageLink = buildManageLink(booking)
  const summary = formatBookingSummary(booking, psicologo)
  const subject = `Reserva confirmada${summary.psicologoNombre ? ` con ${summary.psicologoNombre}` : ''}`
  const lines = [
    summary.pacienteNombre ? `Hola ${summary.pacienteNombre},` : 'Hola,',
    '',
    'Tu reserva esta confirmada.',
    '',
    'Detalle:',
    bookingId ? `Reserva: ${bookingId}` : '',
    summary.psicologoNombre ? `Psicologo: ${summary.psicologoNombre}` : '',
    summary.date && summary.time ? `Fecha: ${summary.date} ${summary.time}` : '',
    summary.duration ? `Duracion: ${summary.duration} min` : '',
    summary.modality ? `Modalidad: ${summary.modality}` : '',
    summary.price ? `Precio: ${toPeso(summary.price)}` : '',
    summary.meetingUrl ? `Enlace: ${summary.meetingUrl}` : '',
    manageLink ? `Gestionar reserva: ${manageLink}` : '',
    '',
    `Equipo ${BRAND_NAME}`,
  ].filter(Boolean)
  const text = lines.join('\n')
  const htmlItems = [
    bookingId && `<li><strong>Reserva:</strong> ${escapeHtml(bookingId)}</li>`,
    summary.psicologoNombre && `<li><strong>Psicologo:</strong> ${escapeHtml(summary.psicologoNombre)}</li>`,
    summary.date && summary.time && `<li><strong>Fecha:</strong> ${escapeHtml(summary.date)} ${escapeHtml(summary.time)}</li>`,
    summary.duration && `<li><strong>Duracion:</strong> ${escapeHtml(summary.duration)} min</li>`,
    summary.modality && `<li><strong>Modalidad:</strong> ${escapeHtml(summary.modality)}</li>`,
    summary.price && `<li><strong>Precio:</strong> ${escapeHtml(toPeso(summary.price))}</li>`,
    summary.meetingUrl && `<li><strong>Enlace:</strong> <a href="${escapeHtml(summary.meetingUrl)}">${escapeHtml(summary.meetingUrl)}</a></li>`,
    manageLink && `<li><strong>Gestionar reserva:</strong> <a href="${escapeHtml(manageLink)}">${escapeHtml(manageLink)}</a></li>`,
  ].filter(Boolean).join('')
  const html = [
    `<p>${escapeHtml(summary.pacienteNombre ? `Hola ${summary.pacienteNombre},` : 'Hola,')}</p>`,
    '<p>Tu reserva esta confirmada.</p>',
    htmlItems ? `<p>Detalle:</p><ul>${htmlItems}</ul>` : '',
    `<p>Equipo ${escapeHtml(BRAND_NAME)}</p>`,
  ].filter(Boolean).join('')
  return { subject, text, html }
}

function buildPsychologistEmail(booking, psicologo){
  const bookingId = getBookingId(booking)
  const summary = formatBookingSummary(booking, psicologo)
  const subject = `Nueva reserva${summary.pacienteNombre ? `: ${summary.pacienteNombre}` : ''}`
  const lines = [
    summary.psicologoNombre ? `Hola ${summary.psicologoNombre},` : 'Hola,',
    '',
    'Tienes una nueva reserva confirmada.',
    '',
    'Detalle:',
    bookingId ? `Reserva: ${bookingId}` : '',
    summary.pacienteNombre ? `Paciente: ${summary.pacienteNombre}` : '',
    summary.pacienteEmail ? `Email: ${summary.pacienteEmail}` : '',
    summary.pacienteTel ? `Telefono: ${summary.pacienteTel}` : '',
    summary.date && summary.time ? `Fecha: ${summary.date} ${summary.time}` : '',
    summary.duration ? `Duracion: ${summary.duration} min` : '',
    summary.modality ? `Modalidad: ${summary.modality}` : '',
    summary.price ? `Precio: ${toPeso(summary.price)}` : '',
    summary.meetingUrl ? `Enlace: ${summary.meetingUrl}` : '',
    booking?.origen ? `Origen: ${booking.origen}` : '',
    '',
    `Equipo ${BRAND_NAME}`,
  ].filter(Boolean)
  const text = lines.join('\n')
  const htmlItems = [
    bookingId && `<li><strong>Reserva:</strong> ${escapeHtml(bookingId)}</li>`,
    summary.pacienteNombre && `<li><strong>Paciente:</strong> ${escapeHtml(summary.pacienteNombre)}</li>`,
    summary.pacienteEmail && `<li><strong>Email:</strong> ${escapeHtml(summary.pacienteEmail)}</li>`,
    summary.pacienteTel && `<li><strong>Telefono:</strong> ${escapeHtml(summary.pacienteTel)}</li>`,
    summary.date && summary.time && `<li><strong>Fecha:</strong> ${escapeHtml(summary.date)} ${escapeHtml(summary.time)}</li>`,
    summary.duration && `<li><strong>Duracion:</strong> ${escapeHtml(summary.duration)} min</li>`,
    summary.modality && `<li><strong>Modalidad:</strong> ${escapeHtml(summary.modality)}</li>`,
    summary.price && `<li><strong>Precio:</strong> ${escapeHtml(toPeso(summary.price))}</li>`,
    summary.meetingUrl && `<li><strong>Enlace:</strong> <a href="${escapeHtml(summary.meetingUrl)}">${escapeHtml(summary.meetingUrl)}</a></li>`,
    booking?.origen && `<li><strong>Origen:</strong> ${escapeHtml(booking.origen)}</li>`,
  ].filter(Boolean).join('')
  const html = [
    `<p>${escapeHtml(summary.psicologoNombre ? `Hola ${summary.psicologoNombre},` : 'Hola,')}</p>`,
    '<p>Tienes una nueva reserva confirmada.</p>',
    htmlItems ? `<p>Detalle:</p><ul>${htmlItems}</ul>` : '',
    `<p>Equipo ${escapeHtml(BRAND_NAME)}</p>`,
  ].filter(Boolean).join('')
  return { subject, text, html }
}

async function sendEmail({ to, subject, text, html }){
  if (!isEmail(to)) return { sent: false, reason: 'invalid-email' }

  if (EMAIL_WEBHOOK){
    try {
      await fetch(EMAIL_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, text, html }),
      })
      return { sent: true, via: 'webhook' }
    } catch (err){
      console.warn('sendEmail webhook error', err)
    }
  }

  try {
    const outboxRaw = localStorage.getItem(DEV_OUTBOX_KEY)
    const outbox = outboxRaw ? JSON.parse(outboxRaw) : []
    const item = { to, subject, body: text, html, createdAt: new Date().toISOString() }
    outbox.push(item)
    localStorage.setItem(DEV_OUTBOX_KEY, JSON.stringify(outbox))
    console.info('DEV EMAIL (mock) guardado en devEmailOutbox', item)
  } catch (err){
    console.warn('sendEmail local fallback error', err)
  }
  return { sent: true, via: 'local' }
}

export async function sendBookingEmails({ booking, psicologo }){
  const patientEmail = normalizeEmail(booking?.pacienteEmail || booking?.email)
  const psicologoEmail = normalizeEmail(booking?.psicologoEmail || pickFirstEmail(psicologo))
  const tasks = []

  if (isEmail(patientEmail)){
    const { subject, text, html } = buildPatientEmail(booking, psicologo)
    tasks.push(sendEmail({ to: patientEmail, subject, text, html }))
  }

  if (isEmail(psicologoEmail)){
    const { subject, text, html } = buildPsychologistEmail(booking, psicologo)
    tasks.push(sendEmail({ to: psicologoEmail, subject, text, html }))
  }

  if (!tasks.length) return { sent: false, reason: 'no-valid-emails' }
  const results = await Promise.allSettled(tasks)
  return { sent: true, results }
}
