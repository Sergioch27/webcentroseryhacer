export function required(v){ return v != null && String(v).trim() !== '' }
export function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'')) }
export function isPhone(v){ return /^[0-9+\-()\s]{6,}$/.test(String(v||'')) }

export function validateBooking({ servicio, fechaHoraIso, paciente }){
  const errors = {}
  if (!servicio || !servicio.duracionMin) errors.servicio = 'Selecciona un servicio'
  if (!fechaHoraIso) errors.fechaHoraIso = 'Selecciona fecha y hora'
  if (!required(paciente?.nombre)) errors.nombre = 'Ingresa tu nombre'
  if (!isEmail(paciente?.email)) errors.email = 'Email inválido'
  if (!isPhone(paciente?.tel)) errors.tel = 'Teléfono inválido'
  if (!paciente?.consentimiento) errors.consentimiento = 'Debes aceptar el consentimiento'
  return errors
}

