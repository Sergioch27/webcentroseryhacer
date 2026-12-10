# Auditoría e Implementación SEO Técnica – Centro Ser y Hacer

## 1. Auditoría técnica inicial (arquitectura real)
- **Stack frontend:** React 18 + Vite 5 + React Router 6 + TanStack Query + Tailwind CSS (arquitectura **CSR / SPA** alojada en Apache).
- **Backend público:** Express (`AppAdminCentroSeryHacer/server/publicPsychologistsRoutes.mjs`) conectado a Firestore y Firebase Storage.

### Problemas críticos detectados antes de la intervención
1. **Sin `robots.txt` ni `sitemap.xml` dinámico:** Google no tenía mapa de URLs ni exclusión de rutas transaccionales (`/reservar/*`, `/pago/*`, `/gestionar/*`, `/confirmacion/*`).
2. **Riesgo de indexación del entorno `dev.web.centroseryhacer.com`:** sin `noindex` automático por hostname, `dev.` podía competir con producción (`centroseryhacer.com`).
3. **URLs de perfiles con UIDs crudos de Firebase** (`/psicologos/cfXA3LsnyYZDkU94tBmczZT6q5v1`) en vez de slugs legibles (`/psicologos/jose-gregorio-canga`).
4. **Metadatos estáticos duplicados:** todas las rutas compartían el mismo `<title>` y `<meta description>`, faltaba `<link rel="canonical">` y `og:url` era relativo (`"/"`).
5. **LCP penalizado en móvil:** el banner principal pesaba **2,57 MB** (`Dos perfiles, una espiral.png`) y todas las páginas se cargaban en un único bundle JS de ~495 KB sin code-splitting.
6. **Datos estructurados incompletos y sin breadcrumbs:** faltaban `Organization`/`MedicalClinic` con dirección real, `WebSite`, `CollectionPage`/`ItemList`, `ProfilePage`/`Person`, `BreadcrumbList` y `VideoObject`.
7. **Riesgo de duplicación por filtros en `/psicologos`:** combinaciones de `?q=`, `?orden=`, `?precioMax=` no canonicalizaban a `/psicologos`.

---

## 2. Cambios técnicos implementados

### Backend (`AppAdminCentroSeryHacer/server/publicPsychologistsRoutes.mjs`)
- **Slugs SEO únicos y estables (`buildPsychologistSlug`):** cada profesional expone `slug` (ej. `jose-gregorio-canga`) y `GET /api/public/psicologos/:id` resuelve tanto por **slug** como por **UID histórico** (compatibilidad 100% sin romper enlaces).
- **Exclusión automática de perfiles no publicados:** perfiles con `publicado === false` o `activo === false` quedan excluidos del directorio, devuelven `404` en la ficha y salen automáticamente del sitemap.
- **Sitemap XML dinámico (`GET /api/public/sitemap.xml`):** genera automáticamente `/`, `/psicologos`, `/ayuda`, `/terminos`, `/privacidad` y cada perfil publicado `/psicologos/{slug}` con `<lastmod>` actualizado al editar perfil, foto o vídeo.

### Frontend (`WEBCENTROSERYHACER`)
- **`src/components/SeoHead.jsx`:** gestiona dinámicamente `<title>`, `<meta description>`, `<link rel="canonical">` absoluto, OpenGraph, Twitter Card, JSON-LD y `meta robots` (`noindex, nofollow` automático en `dev.`, `localhost`, rutas transaccionales y vistas filtradas de `/psicologos`).
- **`src/components/Breadcrumbs.jsx`:** navegación visible de migas de pan + Schema `BreadcrumbList`.
- **Fichas individuales (`src/pages/PsicologoPerfil.jsx`):**
  - Redirección automática de URLs con UID hacia el slug canónico `/psicologos/{slug}`.
  - `<title>` y `<meta description>` únicos basados en datos reales del profesional (nombre, comuna, modalidades, especialidades y bio — nunca inventados).
  - JSON-LD `ProfilePage` + `Person` + `BreadcrumbList` + `VideoObject` (solo cuando el vídeo está publicado y cumple `thumbnailUrl` + `contentUrl` + `duration` ISO-8601).
  - Enlaces internos rastreables (`<Link>`) a otros profesionales de Centro Ser y Hacer para evitar páginas huérfanas.
- **Directorio (`src/pages/Psicologos.jsx` y `PsychCard.jsx`):** enlaces HTML rastreables a `/psicologos/{slug}`, canonical `/psicologos`, `noindex` cuando hay filtros dinámicos activos, y JSON-LD `CollectionPage` + `ItemList`.
- **`public/robots.txt` y `public/.htaccess`:** bloqueo de rastreo de rutas transaccionales, compresión **GZIP (`mod_deflate`)** y caché de 1 año en `/assets/*` (y `no-cache` en `index.html`).

---

## 3. Mejoras de rendimiento y Core Web Vitals
- **LCP (Banner principal):** optimizado de **2.568 KB (PNG)** a **`hero-banner-800.jpg` (42 KB en móvil, -98,4%)** y **`hero-banner-1600.jpg` (175 KB en escritorio, -93,2%)**, con `width`/`height` explícitos y `fetchPriority="high"`.
- **INP / JS inicial:** `React.lazy()` + `<Suspense>` en `src/App.jsx` separa en chunks bajo demanda las rutas secundarias (`Reservar`, `PagoResultado`, `GestionarReserva`, `Confirmacion`, `FAQ`, `Legales`, `MiCuenta`).
- **CLS:** contenedores de vídeo con `aspect-video` / `aspect-[9/16]` reservados y carga diferida del reproductor `<video>` hasta interacción del usuario.

---

## 4. Configuración en Apache (Producción `centroseryhacer.com`)
Para exponer el sitemap dinámico en `https://centroseryhacer.com/sitemap.xml`, agrega en el VirtualHost SSL de `centroseryhacer.com`:
```apache
ProxyPass        /sitemap.xml https://admin.centroseryhacer.com/api/public/sitemap.xml?site=https://centroseryhacer.com
ProxyPassReverse /sitemap.xml https://admin.centroseryhacer.com/api/public/sitemap.xml?site=https://centroseryhacer.com
```
*(En producción define `VITE_ALLOW_INDEXING=true` en `.env.local` antes de `npm run build`; en `dev.web.centroseryhacer.com` déjalo sin definir para mantener `noindex, nofollow`).*

---

## 5. Guía de verificación en Google Search Console y herramientas oficiales
1. **Google Search Console:** verifica la propiedad de dominio `centroseryhacer.com` por DNS TXT, envía `https://centroseryhacer.com/sitemap.xml` y usa **Inspección de URL** sobre `/` , `/psicologos` y `/psicologos/<slug>` para verificar rastreo e indexación real (incluir en sitemap no garantiza indexación por sí solo).
2. **Rich Results Test / Schema Markup Validator:** valida una ficha con vídeo publicado y una sin vídeo para confirmar `ProfilePage`, `Person`, `BreadcrumbList`, `MedicalClinic`, `WebSite` y `VideoObject` sin errores.
3. **PageSpeed Insights / Lighthouse (móvil y escritorio):** medir sobre producción una vez desplegado con GZIP y caché activos.
4. **Siguiente evolución recomendada (si requieren SSR/prerender HTML estático):** evaluar prerenderizado en build o Cloudflare Worker/Edge SSR para servir HTML pre-renderizado a bots que no ejecuten JavaScript (como bots de redes sociales WhatsApp/LinkedIn para vistas previas de cada psicólogo).
