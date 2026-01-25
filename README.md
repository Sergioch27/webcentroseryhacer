Centro Ser y Hacer — Web Pública (Landing + Directorio + Reservas)

Resumen
- Frontend: React + Vite + React Router
- UI: TailwindCSS + componentes utilitarios (inspirados en shadcn/ui) + lucide-react
- Estado: React Query (datos) + Zustand (carrito/booking)
- TZ: America/Santiago; locale es-CL; formato 24h; CLP
- Backend: Firestore + proxy Node existente para Google Calendar y notificaciones

Rutas
- `/` Home: Hero, buscador, destacados, FAQ
- `/psicologos` Directorio: filtros (especialidad, modalidad, comuna), ordenar por rating/precio
- `/psicologos/:id` Perfil: bio, especialidades, precios, disponibilidad, CTA reservar
- `/reservar/:psicologoId` Checkout: servicio → fecha/hora → datos → confirmación
- `/confirmacion/:reservaId` Resumen + descargar .ics
- `/terminos`, `/privacidad`, `/ayuda`
 - `/pago/resultado` Callback de Transbank (UrlService)

Instalación y ejecución
1) Requisitos: Node 18+ y pnpm/npm
2) Instalar dependencias:
   npm install
3) Variables .env (crear `.env` en la raíz):
   - `VITE_FIREBASE_API_KEY=`
   - `VITE_FIREBASE_AUTH_DOMAIN=`
   - `VITE_FIREBASE_PROJECT_ID=`
   - `VITE_FIREBASE_APP_ID=`
   - `VITE_API_BASE=http://localhost:5050` (opcional; si no existe usa mocks locales)
   - `VITE_ZOOM_ENABLED=true` (opcional; usa proxy `/api/integrations/zoom/createMeeting`)
   - `VITE_TBK_ENABLED=true` (opcional; activa pago antes de confirmar)
   - `VITE_TBK_MODO=PRODUCCION`
   - `VITE_TBK_COMMERCE_CODE=`
   - `VITE_TBK_API_KEY=`
   - `VITE_TBK_COMERCIO=`
   - `VITE_TBK_RUT_COMERCIO=`
4) Desarrollo:
   npm run dev
5) Build:
   npm run build && npm run serve

Mock vs Backend real
- Por defecto, `src/lib/api.js` usa datos y endpoints simulados en memoria.
- Para conectar al backend real, define `VITE_API_BASE` y asegúrate que existan los endpoints:
  - `GET /api/psicologos?especialidad&modalidad&comuna&orden`
  - `GET /api/psicologos/:id`
  - `GET /api/agenda/slots?psicologoUid&from&to`
  - `POST /api/reservas` body: { psicologoUid, pacienteNombre, pacienteEmail, pacienteTel, servicio:{duracionMin,precio,modalidad}, inicioIso, finIso, timezone, origen }
  - `GET /api/reservas/:id`
  - `POST /api/reservas/:id/cancelar`
  - `POST /api/pagos/transbank/iniciar` body: { modo, cliente:{commerceCode,APIKey}, id, serviceName, amount, comercio, rut_comercio, UrlService }
  - `POST /api/integrations/zoom/createMeeting` body: { topic, startIso, durationMin } → { joinUrl }

Integraciones (puntos de conexión)
- Firestore colecciones:
  - `psicologos/{id}`: ver esquema en la especificación (uid, nombre, bio, especialidades, enfoques, modalidades, comuna, precio_base, duraciones[], ratingAvg, ratingCount, agendaConfig)
  - `reservas/{id}`: datos de la reserva (psicologoUid, paciente*, servicio, inicioIso, finIso, timezone, estado, origen, gcalEventId?)
  - `notificaciones/{id}`: encolar emails/push desde el backend
- Agenda/slots: `GET /api/agenda/slots` debe leer `agendaConfig`, omitir bloqueos y cruzar con reservas existentes y Google Calendar.
- Crear reserva: `POST /api/reservas` debe validar colisión, crear doc en Firestore, crear evento en Google Calendar (guardar `gcalEventId`), y disparar notificaciones.

Detalles UX
- Diseño limpio con paleta suave azul/verde; logo desde URL en el header.
- Filtros sticky en directorio (sidebar en desktop, top en mobile).
- Perfil incluye disponibilidad (2 semanas) y CTA reservar.
- Checkout en 3 pasos con validaciones y consentimiento.
- Accesibilidad: controles de calendario con teclado; mensajes de éxito/error visibles.
- SEO/Schema.org: se incluye JSON-LD básico en Home y Perfil.

Internacionalización / Formato
- Fechas: `DD/MM/YYYY` y hora `HH:mm` (24h) usando Luxon en `src/lib/dates.js`.
- Moneda: CLP (sin decimales) usando Intl.NumberFormat.

Scripts auxiliares
- Semillas: `node scripts/seed.js` imprime en consola ejemplos de documentos para sembrar Firestore.

Estructura principal
- `src/pages`: Home.jsx, Psicologos.jsx, PsicologoPerfil.jsx, Reservar.jsx, Confirmacion.jsx, FAQ.jsx, Legales.jsx
- `src/components`: SearchBar.jsx, PsychCard.jsx, ScheduleGrid.jsx, SlotPicker.jsx, BookingSummary.jsx, ReviewStars.jsx, Toast.jsx, Spinner.jsx
- `src/hooks`: usePsychologists.js, useSlots.js, useCreateBooking.js
- `src/lib`: api.js (mocks + switch por `VITE_API_BASE`), dates.js (TZ es-CL), validation.js, store.js (Zustand)
- `src/index.css` + `tailwind.config.cjs`

Despliegue
- Cualquier hosting estático compatible con Vite (Netlify, Vercel, Cloudflare Pages). Configurar variable `VITE_API_BASE` apuntando al proxy Node con HTTPS.
- Recuerda configurar CORS en el proxy si difiere el dominio.

Próximos pasos sugeridos
- Conectar a Firestore/proxy real y activar autenticación por email link + OTP si se habilita modificación/cancelación.
- Prefetch de perfil en hover y cache por psicólogo en React Query.
- Reemplazar componentes utilitarios por shadcn/ui completos según guía de instalación.
