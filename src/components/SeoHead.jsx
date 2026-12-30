import { useEffect } from 'react'

const DEFAULT_SITE_NAME = 'Centro Ser y Hacer'
const DEFAULT_IMAGE = '/logo-centro-ser-y-hacer.png'

export function getSiteOrigin(){
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '')
  }
  return 'https://centroseryhacer.com'
}

export function isDevHostname(){
  if (typeof window === 'undefined') return false
  const host = String(window.location?.hostname || '').toLowerCase()
  return host.startsWith('dev.') || host === 'localhost' || host === '127.0.0.1'
}

export function buildAbsoluteUrl(path = '/'){
  if (!path) return `${getSiteOrigin()}/`
  if (/^https?:\/\//i.test(path)) return path
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${getSiteOrigin()}${normalized}`
}

function upsertMeta(attrName, attrValue, content){
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!content) {
    if (el) el.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', String(content))
}

function upsertCanonical(href){
  if (typeof document === 'undefined') return
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    if (link) link.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export default function SeoHead({
  title,
  description,
  keywords = null,
  canonicalPath,
  image = DEFAULT_IMAGE,
  type = 'website',
  noIndex = false,
  jsonLd = null,
}){
  useEffect(() => {
    const fullTitle = title || `${DEFAULT_SITE_NAME} — Psicología Clínica Presencial y Online`
    const desc = String(description || '').trim().slice(0, 165)
    const keywordsValue = Array.isArray(keywords)
      ? keywords.map((k) => String(k || '').trim()).filter(Boolean).join(', ')
      : String(keywords || '').trim()
    const canonicalUrl = buildAbsoluteUrl(
      canonicalPath || (typeof window !== 'undefined' ? window.location.pathname : '/')
    )
    const allowIndexing = String(import.meta.env.VITE_ALLOW_INDEXING || '').toLowerCase() === 'true'
    const shouldNoIndex = noIndex || (isDevHostname() && !allowIndexing)
    const robotsValue = shouldNoIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'

    document.title = fullTitle
    upsertMeta('name', 'description', desc)
    upsertMeta('name', 'keywords', keywordsValue)
    upsertMeta('name', 'robots', robotsValue)
    upsertCanonical(canonicalUrl)

    upsertMeta('property', 'og:site_name', DEFAULT_SITE_NAME)
    upsertMeta('property', 'og:locale', 'es_CL')
    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', desc)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'og:image', image || DEFAULT_IMAGE)

    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', desc)
    upsertMeta('name', 'twitter:image', image || DEFAULT_IMAGE)

    // Limpiar y renderizar scripts JSON-LD gestionados
    const oldScripts = document.head.querySelectorAll('script[data-seo-ld="true"]')
    oldScripts.forEach((s) => s.remove())

    const schemas = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : jsonLd ? [jsonLd] : []
    for (const schema of schemas) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-ld', 'true')
      script.textContent = JSON.stringify(schema)
      document.head.appendChild(script)
    }

    return () => {
      document.head.querySelectorAll('script[data-seo-ld="true"]').forEach((s) => s.remove())
    }
  }, [title, description, keywords, canonicalPath, image, type, noIndex, jsonLd])

  return null
}
