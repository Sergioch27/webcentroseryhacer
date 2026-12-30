export function required(v){ return v != null && String(v).trim() !== '' }
export function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'')) }
export function isPhone(v){
  const raw = String(v || '').trim()
  if (!/^[0-9+\-()\s]{7,20}$/.test(raw)) return false
  const digits = raw.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

export function cleanRut(raw = ''){
  return String(raw || '').replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9)
}

export function formatRut(raw = ''){
  const cleaned = cleanRut(raw)
  if (!cleaned) return ''
  if (cleaned.length === 1) return cleaned
  const body = cleaned.slice(0, -1)
  const dv = cleaned.slice(-1)
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${formattedBody}-${dv}`
}

export function isValidChileanRut(raw = ''){
  const cleaned = cleanRut(raw)
  if (cleaned.length < 7 || cleaned.length > 9) return false
  const body = cleaned.slice(0, -1)
  const dv = cleaned.slice(-1)
  if (!/^\d+$/.test(body)) return false
  if (/^(\d)\1+$/.test(body)) return false

  let sum = 0
  let multiplier = 2
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * multiplier
    multiplier = multiplier === 7 ? 2 : multiplier + 1
  }
  const mod = 11 - (sum % 11)
  const expectedDv = mod === 11 ? '0' : mod === 10 ? 'K' : String(mod)
  return dv === expectedDv
}

export function validateBooking({ servicio, fechaHoraIso, paciente, fonasaBonoFile }){
  const errors = {}
  if (!servicio || !servicio.duracionMin) errors.servicio = 'Selecciona un servicio'
  if (!fechaHoraIso) errors.fechaHoraIso = 'Selecciona fecha y hora'
  if (!required(paciente?.nombre)) errors.nombre = 'Ingresa tu nombre completo'
  if (!isValidChileanRut(paciente?.rut)) errors.rut = 'Ingresa un RUT chileno válido (ej. 12.345.678-9)'
  if (!isEmail(paciente?.email)) errors.email = 'Correo electrónico inválido'
  if (!isPhone(paciente?.tel)) errors.tel = 'Teléfono inválido'
  if (paciente?.prevision === 'fonasa') {
    const folio = String(paciente?.fonasaFolio || '').trim()
    if (!folio || folio.length < 4) {
      errors.fonasaFolio = 'Ingresa el N.º de folio del bono FONASA'
    }
    if (!fonasaBonoFile) {
      errors.fonasaBono = 'Adjunta tu bono FONASA comprado (PDF o imagen) para continuar'
    }
  }
  if (!paciente?.consentimiento) errors.consentimiento = 'Debes aceptar las políticas de servicio y privacidad'
  return errors
}
