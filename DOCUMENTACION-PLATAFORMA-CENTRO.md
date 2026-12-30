# Plataforma Integral de Atención Psicológica — Centro Ser y Hacer

**Documentación de Arquitectura, Integración de Pagos Transbank, Boletas DTE 41 (Modo Borrador) y Despliegue**  
**Fecha:** 2026-12-01 · **Rama de trabajo:** `develop`

---

## 1. Arquitectura de Extremo a Extremo

La plataforma integra sin duplicar servicios ni exponer credenciales en el navegador:

1. **Web Pública de Pacientes (`F:\WEBCENTROSERYHACER` → `https://dev.web.centroseryhacer.com`)**
   - React 18 + Vite 5 + Tailwind CSS + TanStack Query + Zustand + Luxon + Lucide Icons.
   - Identidad gráfica oficial Ser y Hacer: Turquesa `#13B0B9`, Lila `#A168DE`, Naranja suave `#E0A067`, Blanco `#FFFFFF`, tipografía principal `PP Hatton` (con fallback editorial `Cormorant Garamond`) y secundaria `Quicksand`.
   - Directorio horizontal con calendario compacto interactivo de 3 días, perfil clínico con agenda semanal y sistema de valoraciones verificadas, flujo de reserva en 4 pasos con formulario POST a Transbank y vista de confirmación con previsualización de borrador DTE 41.
2. **Backend Orquestador del Panel Admin (`F:\APPCENTROSERYHACER\AppAdminCentroSeryHacer\server` → `https://dev.admin.centroseryhacer.com`)**
   - Express 5 + Firebase Admin SDK (Firestore) + Nodemailer (AWS SES SMTP).
   - Centraliza catálogo público, agenda real, bloqueo transaccional atómico (`slot_locks`), cálculo de precios en servidor, pagos servidor-a-servidor contra Transbank, generación de borradores DTE 41 sin folios, valoraciones verificadas y conciliación administrativa.
3. **API de Pagos Transbank (`https://api.espacioseryhacer.com`)**
   - Autenticada exclusivamente desde el backend mediante `x-api-token` (`TBK_API_TOKEN`).
   - Operación inicial segura en modo **`INTEGRACION`** (`TBK_MODO=INTEGRACION`, `TBK_PRODUCTION_AUTHORIZED=false`).
4. **Motor de Boletas Electrónicas (`https://boletas.espacioseryhacer.com`)**
   - Integración separada para **DTE 41 (Boleta No Afecta o Exenta Electrónica)** en **modo borrador estricto sin consumo de folios** (`DTE_41_DRAFT_SYNC_API=false` por defecto; cuando se activa en pruebas, verifica previamente `GET /api/v1/status` exigiendo `environment === "CERTIFICACION"`, `draftMode === true` y `sendEnabled === false`).
   - La emisión existente de **DTE 39** en `server/financeRoutes.mjs` permanece intacta.

---

## 2. Diagrama de Flujo: Reserva, Transbank y Borrador DTE 41

```mermaid
sequenceDiagram
    autonumber
    actor Paciente as Paciente (Web React)
    participant API as Backend Panel Admin<br/>(dev.admin.centroseryhacer.com)
    participant FS as Firestore<br/>(reservas, slot_locks, dte_drafts)
    participant TBK as API Transbank<br/>(api.espacioseryhacer.com)
    participant DTE as Motor Boletas<br/>(Modo Test / Sin Folios)

    Paciente->>API: POST /api/public/reservas (Idempotency-Key)
    API->>FS: Valida disponibilidad + calcula precio en servidor
    API->>FS: Transacción atómica: crea slot_locks/{psi__startMs} (TTL 20m) + reservas/{id} (pendiente_pago)
    API->>TBK: POST /iniciar_pago (x-api-token, modo=INTEGRACION, external_reference=orderId)
    TBK-->>API: { url, token }
    API-->>Paciente: { reservaId, accessToken, payment: { url, token } }

    Paciente->>TBK: POST form (token_ws) hacia Webpay Plus
    TBK->>API: Webhook POST /api/public/pagos/transbank-webhook
    TBK-->>Paciente: Redirección a /pago/resultado?ref={reservaId}

    Paciente->>API: POST /api/public/reservas/{id}/verificar-pago (X-SYH-Access-Token)
    API->>TBK: GET /estado_pago?external_reference={orderId} (x-api-token)
    TBK-->>API: { encontrado: true, estado: "AUTHORIZED", data: { response_code: 0, amount } }

    alt Pago Aprobado (AUTHORIZED & response_code == 0 & amount == monto)
        API->>FS: reservas/{id} -> bookingStatus="confirmada", paymentStatus="aprobado"
        API->>FS: Notificación al psicólogo + registro/enlace de paciente
        API->>FS: Crea dte_drafts/CSH-DTE41-{id} (BORRADOR — SIN VALIDEZ TRIBUTARIA, folio=null, IVA=0)
        opt DTE_41_DRAFT_SYNC_API=true (solo si status=CERTIFICACION & draftMode=true & sendEnabled=false)
            API->>DTE: POST /api/v1/boletas (X-SII-Environment: CERTIFICACION, Idempotency-Key)
        end
        API-->>Paciente: { bookingStatus: "confirmada", dteDraft }
    else Rechazado / Cancelado / Expirado
        API->>FS: bookingStatus="cancelada/expirada" + elimina slot_locks/{...}
        API-->>Paciente: { bookingStatus, paymentStatus }
    else Error de comunicación / Resultado incierto
        API->>FS: paymentStatus="pendiente_conciliacion" (MANTIENE slot_locks bloqueado)
        API-->>Paciente: { paymentStatus: "pendiente_conciliacion" }
    end
```

---

## 3. Inventario de Endpoints

### 3.1. Endpoints Públicos (`/api/public` en `AppAdminCentroSeryHacer/server`)

| Método y Ruta | Archivo / Módulo | Autenticación | Finalidad |
| :--- | :--- | :--- | :--- |
| `GET /api/public/psicologos` | `publicPsychologistsRoutes.mjs` | Pública (solo proyección sin PII) | Listado filtrable y ordenable de psicólogos. |
| `GET /api/public/psicologos/:id` | `publicPsychologistsRoutes.mjs` | Pública | Perfil público individual del psicólogo. |
| `GET /api/public/psicologos/:id/slots` | `publicPsychologistsRoutes.mjs` | Pública | Disponibilidad real descontando `bloqueos` y `reservas` activas. |
| `GET /api/public/psicologos/:id/reviews` | `publicPsychologistsRoutes.mjs` | Pública | Resumen estadístico (`5★..1★`, atributos) y opiniones verificadas sin PII. |
| `POST /api/public/psicologos/:id/reviews` | `publicPsychologistsRoutes.mjs` | Verificación por correo de paciente + rate limit | Publica valoración verificada (1 por correo/psicólogo), con privacidad anónima/iniciales. |
| `POST /api/public/reservas` | `patientBookingRoutes.mjs` | Pública + `Idempotency-Key` | Crea prerreserva con bloqueo transaccional (20 min), calcula precio en servidor e inicia Transbank. |
| `GET /api/public/reservas/:id` | `patientBookingRoutes.mjs` | `X-SYH-Access-Token` (hash SHA-256) | Consulta segura del estado de reserva, pago y borrador DTE 41. |
| `POST /api/public/reservas/:id/verificar-pago` | `patientBookingRoutes.mjs` | `X-SYH-Access-Token` | Verifica pago en Transbank (`/estado_pago`), confirma cita y genera borrador DTE 41. |
| `POST /api/public/pagos/transbank-webhook` | `patientBookingRoutes.mjs` | Revalidación autoritativa vía `/estado_pago` | Procesa notificaciones salientes de `api.espacioseryhacer.com` de forma idempotente. |

### 3.2. Endpoints Administrativos y de Psicólogos (`/api/panel/reservas-web`)

| Método y Ruta | Roles Permitidos | Finalidad |
| :--- | :--- | :--- |
| `GET /api/panel/reservas-web` | `admin`, `superadmin`, `finance` (todas) · `psicologo` (solo propias) | Lista reservas web con KPIs de confirmación, pagos, conciliación y borradores DTE 41. |
| `POST /api/panel/reservas-web/:id/conciliar` | `admin`, `superadmin`, `finance` | Concilia manualmente una transacción en `pendiente_conciliacion` contra Transbank. |
| `POST /api/panel/reservas-web/:id/reintentar-borrador-dte` | `admin`, `superadmin`, `finance` | Reintenta generación de borrador DTE 41 idempotente sin consumir folios. |

---

## 4. Modelos de Datos y Estados Independientes (Firestore)

### Colección `reservas/{reservaId}` (compatible con `Agenda.jsx`)
- **Identificadores y trazabilidad:** `id`, `orderId`, `psicologoUid`, `psicologoNombre`, `pacienteId`, `origen: "web_public"`, `slotLockId`, `accessTokenHash`, `dteDraftId`.
- **Agenda clínica:** `inicioIso`, `finIso`, `inicioMs`, `finMs`, `timezone: "America/Santiago"`, `servicio: { modalidad, duracionMin, precio }`, `monto`.
- **Estados independientes:**
  - `bookingStatus` (y `estado`): `pendiente_pago | confirmada | cancelada | reprogramada | expirada | atendida | no_asistio`
  - `paymentStatus`: `pendiente | iniciado | aprobado | rechazado | abandonado | pendiente_conciliacion | reembolsado | parcialmente_reembolsado`
  - `dteStatus`: `pendiente_generacion | borrador | pendiente_revision | emitido | pendiente_envio | enviado_sii | aceptado | aceptado_con_reparos | rechazado | anulado`
- **Auditoría:** `history[]` con `{ at, domain, from, to, reason, actor }`.

### Colección `slot_locks/{psicologoUid}__{startMs}`
- Garantiza exclusión mutua mediante transacción Firestore ante reservas simultáneas sobre la misma hora.
- Se elimina automáticamente al rechazar/abandonar un pago; **se mantiene bloqueado** si el pago queda en `pendiente_conciliacion`.

### Colección `dte_drafts/CSH-DTE41-{reservaId}`
- Almacena borradores DTE 41 con `watermark: "BORRADOR — SIN VALIDEZ TRIBUTARIA"`, `folio: null`, `consumesFolio: false`, `legalValidity: false`, `totales: { netoCalculado: 0, ivaIncluido: 0, montoExento, totalFinal }` y descripción genérica `"Atención psicológica clínica"`.

---

## 5. Matriz de Roles y Permisos

| Rol | Catálogo / Agenda Pública | Reservas Web Propias | Reservas de Otros Profesionales | Conciliación Transbank / DTE 41 |
| :--- | :---: | :---: | :---: | :---: |
| **Paciente (sin cuenta / token privado)** | Lectura | Solo su reserva vía `X-SYH-Access-Token` | No (`403`) | No (`401`) |
| **Psicólogo (`user` activo)** | Lectura | Lectura y agenda propia | No | No (`403`) |
| **Finanzas (`finance`)** | Lectura | Lectura total + KPIs | Lectura | Sí (conciliar + reintentar borrador DTE) |
| **Admin / Superadmin** | Lectura | Control total | Control total | Sí |

---

## 6. Configuración de Variables de Entorno

### Backend Panel Admin (`AppAdminCentroSeryHacer/.env.local` o `ecosystem.config.cjs`)
```env
CORS_ALLOWED_ORIGINS=https://dev.admin.centroseryhacer.com,https://dev.web.centroseryhacer.com,https://web.centroseryhacer.com
PUBLIC_BASE_URL=https://dev.admin.centroseryhacer.com
WEB_PUBLIC_URL=https://dev.web.centroseryhacer.com

# Transbank (https://api.espacioseryhacer.com) — Modo INTEGRACION para dev/test
TBK_API_BASE_URL=https://api.espacioseryhacer.com
TBK_API_TOKEN=<token_obtenido_en_api_espacioseryhacer>
TBK_MODO=INTEGRACION
TBK_PRODUCTION_AUTHORIZED=false
TBK_COMERCIO=Centro Ser y Hacer
TBK_RUT_COMERCIO=77.000.000-0
BOOKING_HOLD_MINUTES=20

# DTE 41 en modo borrador estricto sin consumo de folios
DTE_API_BASE_URL=https://boletas.espacioseryhacer.com
DTE_API_KEY=<opcional_solo_para_certificacion_draft>
DTE_SII_ENVIRONMENT=CERTIFICACION
DTE_41_DRAFT_SYNC_API=false
```

### Web Pacientes (`WEBCENTROSERYHACER/.env.local`)
```env
VITE_API_BASE=https://dev.admin.centroseryhacer.com
# Dejar vacío VITE_PATIENT_API_BASE para usar el flujo Transbank + DTE 41 del backend de Centro Ser y Hacer
VITE_PATIENT_API_BASE=
```

---

## 7. Despliegue en Desarrollo y Plan de Rollback

### Despliegue (`develop`)
1. **Backend Panel Admin:**
   ```bash
   cd /var/www/admin.centroseryhacer.com/http/AppAdminCentroSeryHacer
   git pull origin develop
   pm2 restart ecosystem.config.cjs --update-env
   ```
2. **Web Pacientes:**
   ```bash
   cd /var/www/dev.web.centroseryhacer.com/http/webcentroseryhacer
   git pull origin develop && npm run build
   ```

### Plan de Rollback
- **Backend:** `git checkout <commit-anterior> && pm2 restart ecosystem.config.cjs --update-env` (los cambios son aditivos; no ejecutan migraciones destructivas ni modifican DTE 39 ni reservas existentes).
- **Web Pacientes:** `git checkout <commit-anterior> && npm run build`.

---

## 8. Pendientes Antes de Paso a Producción Real

1. **Pagos reales:** Configurar `TBK_MODO=PRODUCCION`, `TBK_PRODUCTION_AUTHORIZED=true`, `TBK_COMMERCE_CODE` y `TBK_API_KEY` validados en Transbank tras pruebas exitosas en `INTEGRACION`.
2. **Emisión real DTE 41 (SII):** Validar con asesoría tributaria el emisor de prestaciones clínicas, actividades económicas exentas, obtención de CAF DTE 41 en SII, certificación SET y habilitación `DTE_41_ENABLED_PRODUCCION` en el motor de boletas. Hasta entonces mantener siempre el modo borrador sin folios.
3. **Fuente comercial `PP Hatton`:** Colocar los archivos licenciados `.woff2` en `public/fonts/` y declarar `@font-face` si se adquiere la licencia web de PP Hatton (actualmente usa `Cormorant Garamond` como fallback editorial + `Quicksand` oficial).
4. **Cruce de boxes presenciales WordPress:** Cuando `ser-y-hacer-admin-api` v1.7+ esté desplegado en staging, conectar el hold físico de box en el paso de reserva presencial.
