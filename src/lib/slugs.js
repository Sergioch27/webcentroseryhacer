function slugifySegment(value = '') {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function stripProfessionalPrefix(slug = '') {
  return String(slug || '')
    .replace(/^(?:psicolog[oa]|psic|ps|dra?|lic)-+/i, '')
    .replace(/^-+|-+$/g, '')
}

function resolveRolePrefix(p = {}, rawSlug = '') {
  if (/^psicologa-/i.test(rawSlug)) return 'psicologa'
  if (/^psicologo-/i.test(rawSlug)) return 'psicologo'
  const tituloNorm = slugifySegment(p?.titulo || '')
  if (tituloNorm.includes('psicologa') && !tituloNorm.includes('psicologo')) {
    return 'psicologa'
  }
  return 'psicologo'
}

/**
 * Devuelve el slug SEO canónico del psicólogo con palabra clave profesional
 * (ej. "psicologo-sergio-chavarri" o "psicologa-ana-perez").
 * Coincide exactamente con buildPsychologistSlug del backend para evitar
 * redirecciones y parpadeos de URL.
 */
export function getPsychologistSlug(p) {
  if (!p) return ''
  const rawSlug = slugifySegment(p.slug || '')
  if (/^psicolog[oa]-[a-z0-9]/.test(rawSlug)) return rawSlug
  const rawName = slugifySegment(p.nombre || p.name || '')
  const base = stripProfessionalPrefix(rawSlug || rawName)
  if (!base) return String(p.id || p.uid || '')
  return `${resolveRolePrefix(p, rawSlug)}-${base}`.slice(0, 90)
}

export function getPsychologistPath(p) {
  const slug = getPsychologistSlug(p)
  return slug ? `/psicologos/${slug}` : '/psicologos'
}
