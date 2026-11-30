# AUDITORÍA DE INTEGRACIÓN — CENTRO SER Y HACER + ESPACIO SER Y HACER

**Fecha de auditoría:** 2026-11-11  
**Rol:** Arquitecto Senior (WordPress, WooCommerce, Booking Activities, REST APIs, React, Firebase, Sistemas Concurrentes)  
**Modalidad:** Investigación y diagnóstico en modo **estrictamente solo lectura** (sin modificaciones en código, base de datos ni entornos).

> **Convención de trazabilidad en este documento:**
> - **[CONFIRMADO]**: Comportamiento verificado directamente en el código fuente inspeccionado.
> - **[INFERENCIA]**: Conclusión técnica derivada del análisis cruzado de código, esquemas SQL y documentación operativa cuando no se ejecuta tráfico en vivo contra producción.
> - **[PROPUESTA]**: Diseño arquitectónico o cambio recomendado para habilitar la integración solicitada.

---

## 1. Arquitectura Real Encontrada

### 1.1. Localización real del plugin `ser-y-hacer-admin-api`
- **[CONFIRMADO]** La ruta Linux solicitada (`/var/www/test.espacioseryhacer.com/http/wp-content/plugins/ser-y-hacer-admin-api/`) corresponde al servidor remoto de staging. En el entorno local de trabajo (Windows) se localizaron e inspeccionaron dos copias completas del plugin:
  1. **WordPress TEST local (WAMP):** [`ser-y-hacer-admin-api.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php) — **Versión `1.6.0`**.
  2. **Repositorio del Panel Administrativo (`releases/`):** [`ser-y-hacer-admin-api.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php) — **Versión `1.6.6`** (además de artefactos históricos `1.6.0` a `1.6.5` en `F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/`).
- **[CONFIRMADO]** Según la documentación operativa en [`BOOKING_BOX_ISOLATION_FIX.md`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/docs/BOOKING_BOX_ISOLATION_FIX.md) y [`PANEL_CENTRO_TEST_CHECKLIST.md`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/docs/PANEL_CENTRO_TEST_CHECKLIST.md), el servidor remoto `test.espacioseryhacer.com` ha operado con `1.6.3`–`1.6.5` y `espacioseryhacer.com` (producción) con `1.5.0`, mientras que `1.6.6` contiene la corrección más reciente de aislamiento de boxes por calendario.

### 1.2. Mapa del ecosistema actual (4 sistemas + 3 plugins WordPress)

```mermaid
flowchart TB
    subgraph Centro["1. Web Pacientes — Centro Ser y Hacer (React + Vite)"]
        WebReact["Frontend Paciente\n(F:/WEBCENTROSERYHACER)"]
        FS[("Firebase Firestore\nDB: bdcentroseryhacer\nColecciones: users, citas, horarios, config")]
    end

    subgraph Panel["2. Panel Administrativo / Socios (React + Express)"]
        PanelUI["AppAdminCentroSeryHacer\n(React + Firebase Auth)"]
        PanelBFF["Proxy / Servidor Express\n(server/server.js)"]
    end

    subgraph Pagos["3. Microservicio de Pagos"]
        TbkAPI["api.espacioseryhacer.com\n(transbank_api.js + MySQL transacciones)"]
    end

    subgraph WP["4. WordPress — Espacio Ser y Hacer (WooCommerce + Booking Activities)"]
        AdminAPI["Plugin: ser-y-hacer-admin-api\n(v1.6.0 WAMP / v1.6.6 Release)\nNamespace: /wp-json/app/v1"]
        TgPlugin["Plugin: telegram-notification (v1.4.0)\nHelpers globales sh_* + endpoints /wp-json/app/v1"]
        BoletasPlugin["Plugin: ser-y-hacer-boletas (v0.8.4)\nEmisión DTE hacia Backend Node.js"]
        BookActi[("Tablas Booking Activities\nwp_bookacti_bookings\nwp_bookacti_activities\nwp_bookacti_events")]
        SYHTables[("Tablas Propias SYH\nwp_syh_internal_booking_meta\nwp_syh_internal_booking_series\nwp_syh_booking_owner_history\nwp_syh_internal_cancellations\nwp_syh_notification_events\nwp_syh_internal_audit_log")]
    end

    WebReact -->|"Lectura/Escritura directa SDK"| FS
    WebReact -->|"POST /crear-transaccion\nPOST /confirmar-transaccion"| TbkAPI
    PanelUI -->|"Bearer <Firebase ID Token>"| AdminAPI
    AdminAPI -->|"Delega funciones sh_*"| TgPlugin
    AdminAPI --> BookActi
    AdminAPI --> SYHTables
    TgPlugin --> BookActi
```

### 1.3. Estructura interna de `ser-y-hacer-admin-api`
**[CONFIRMADO]** El plugin está estructurado en 17 archivos PHP bajo programación orientada a objetos con prefijo `SYH_`:

| Capa | Archivo | Clase Principal | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **Bootstrap** | [`ser-y-hacer-admin-api.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php) | *(Procedural)* | Constantes `SYH_ADMIN_API_VERSION` (`1.6.0` / `1.6.6`), autoload de clases, hooks `plugins_loaded`, `rest_api_init`, activación y cron `syh_admin_api_hourly_event`. |
| **Permisos** | [`class-capabilities.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Permissions/class-capabilities.php) | [`SYH_Capabilities`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Permissions/class-capabilities.php#L10-L125) | Registra 9 capacidades (`syh_*`) y 2 roles (`syh_centro_user`, `syh_centro_admin`). |
| **Base de Datos** | [`class-schema.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Database/class-schema.php) | [`SYH_Schema`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Database/class-schema.php#L10-L157) | Crea 6 tablas personalizadas vía `dbDelta` (`SYH_Schema::VERSION = '1.5.0'`). |
| **Autenticación** | [`class-firebase-token-verifier.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-firebase-token-verifier.php) | [`SYH_Firebase_Token_Verifier`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-firebase-token-verifier.php#L12-L132) | Verifica JWT de Firebase (`Kreait\Firebase\JWT\IdTokenVerifier`) contra claves públicas de Google y `firebase_project_id`. |
| **Autenticación** | [`class-panel-auth-middleware.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-panel-auth-middleware.php) | [`SYH_Panel_Auth_Middleware`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-panel-auth-middleware.php#L10-L143) | Extrae Bearer token, invoca `SYH_Rate_Limiter`, resuelve el `WP_User` vinculado y valida capabilities. |
| **Vinculación** | [`class-user-link-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-user-link-service.php) | [`SYH_User_Link_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-user-link-service.php#L10-L234) | Vincula `firebase_uid` ↔ `WP_User` mediante `user_meta` `syh_panel_uid` (1:1 estricto). |
| **CLI** | [`class-panel-user-link-command.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/CLI/class-panel-user-link-command.php) | [`SYH_Panel_User_Link_Command`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/CLI/class-panel-user-link-command.php#L10-L157) | Comandos WP-CLI `wp syh-panel user-link link|unlink|list`. |
| **Admin UI** | [`class-settings-page.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Admin/class-settings-page.php) | [`SYH_Settings_Page`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Admin/class-settings-page.php#L10-L250) | Página en `Ajustes > SYH Admin API` y campos de vinculación Firebase en el perfil de usuario WP. |
| **Controlador REST** | [`class-api-controller.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php) | [`SYH_API_Controller`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php#L10-L280) | Registra las 22 rutas REST bajo `/wp-json/app/v1` y despacha a los servicios. |
| **Catálogo Boxes** | [`class-box-catalog-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php) | [`SYH_Box_Catalog_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L10-L320) | Resuelve `box_key` (`form_id:activity_id`), mapea productos WC y filtra eventos por calendario del formulario (`v1.6.6`). |
| **Puente Legacy** | [`class-mobile-data-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php) | [`SYH_Mobile_Data_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L10-L283) | Adapta datos para la vista móvil/calendario y delega creación de órdenes a `telegram-notification`. |
| **Consultas** | [`class-booking-query-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php) | [`SYH_Booking_Query_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L10-L435) | Consulta calendario por fecha/box y detalle enriquecido de una reserva (`GET /admin/bookings/{id}`). |
| **Propiedad** | [`class-booking-owner-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php) | [`SYH_Booking_Owner_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L10-L185) | Reasigna titularidad de reserva en Booking Activities, orden WooCommerce y `syh_internal_booking_meta`. |
| **Reservas Internas** | [`class-internal-booking-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php) | [`SYH_Internal_Booking_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L10-L598) | Gestiona holds (`GET_LOCK`), confirmación, liberación y cancelación individual/serie de reservas internas. |
| **Tarifas Internas** | [`class-internal-pricing-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-pricing-service.php) | [`SYH_Internal_Pricing_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-pricing-service.php#L10-L144) | Calcula tarifas netas/IVA por tramo horario (punta/valle/sábado/domingo) para reservas internas. |
| **Cancelaciones** | [`class-cancellation-monitor-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-cancellation-monitor-service.php) | [`SYH_Cancellation_Monitor_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-cancellation-monitor-service.php#L10-L318) | Monitorea cancelaciones tardías (<24 h) y reconcilia si el bloque fue revendido a otro usuario (`resold`). |
| **Cuentas Socios** | [`class-internal-account-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php) | [`SYH_Internal_Account_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L10-L194) | Consolida estados de cuenta mensuales e históricos de uso de boxes por profesional socio. |
| **Rate Limiter** | [`class-rate-limiter.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-rate-limiter.php) | [`SYH_Rate_Limiter`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-rate-limiter.php#L10-L43) | Límite de peticiones por ventana de 60 s basado en `wp_cache` y transients. |

---

## 2. Inventario Completo de Endpoints

### 2.1. Endpoints registrados por `ser-y-hacer-admin-api` (Namespace: `app/v1`)
**[CONFIRMADO]** Todos los endpoints siguientes se registran en [`SYH_API_Controller::routes`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php#L15-L157) y exigen cabecera `Authorization: Bearer <Firebase_ID_Token>` validada por [`SYH_Panel_Auth_Middleware::permission_callback`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-panel-auth-middleware.php#L18-L27).

| # | Método | Ruta (`/wp-json/app/v1/...`) | Clase / Método Callback | Capability Requerida | Parámetros Clave | Finalidad |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/panel/auth/me` | [`SYH_API_Controller::me`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php#L159-L176) | Solo usuario WP vinculado (`syh_panel_uid`) | Ninguno | Devuelve identidad Firebase + `wp_user_id`, roles y capabilities activas. |
| 2 | `GET` | `/boxes` | [`SYH_Box_Catalog_Service::boxes`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L19-L63) | `syh_view_box_calendar` | Ninguno | Lista el catálogo canónico de boxes (`box_key`, `form_id`, `activity_id`, `title`, `color`). |
| 3 | `GET` | `/admin/box-products` | [`SYH_Box_Catalog_Service::products`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L65-L76) | `syh_view_box_calendar` | Ninguno | Devuelve productos WooCommerce (`simple`/`variable`) vinculados a formularios Booking Activities. |
| 4 | `GET` | `/admin/box-calendar` | [`SYH_API_Controller::calendar`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php#L178-L185) → [`SYH_Mobile_Data_Service::availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L15-L31) | `syh_view_box_calendar` | `date` o `start_date`/`end_date`, `form_ids[]`, `activity_ids[]`, `box_keys[]`, `interval` | Consulta calendario de disponibilidad y reservas activas/holds por intervalo y box. |
| 5 | `GET` | `/admin/booking` | [`SYH_Mobile_Data_Service::booking_system`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L33-L43) | `syh_view_box_calendar` | `form_id` | Obtiene estructura del formulario de Booking Activities (envoltura autenticada de `sh_get_Booking`). |
| 6 | `GET`, `POST` | `/admin/box-availability` | [`SYH_Mobile_Data_Service::availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L15-L31) | `syh_view_box_calendar` | `start_date`, `end_date` (o `date`), `form_ids`, `activity_ids`, `box_keys`, `interval` | Retorna `availability_by_form`, `events` (slots horarios) y `booked_events` enriquecidos con titular y origen. |
| 7 | `GET` | `/admin/mobile-box-products` | [`SYH_Mobile_Data_Service::products`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L45-L55) | `syh_view_box_calendar` | Ninguno | Catálogo de productos de box enriquecido con `box_key`, variaciones y precios. |
| 8 | `POST` | `/admin/check-booking` | [`SYH_Mobile_Data_Service::check_bookings`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L57-L68) | `syh_view_box_calendar` | `id_bookings` (array de IDs) | Comprueba si una lista de IDs de reserva sigue activa (delega en `activeBookingCheck`). |
| 9 | `GET` | `/admin/reservations` | [`SYH_Mobile_Data_Service::reservations`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L70-L81) | `syh_view_box_calendar` | `id_user`, `page`, `per_page`, `status` | Lista pedidos/reservas de un usuario (delega en `sh_get_user_orders_with_bookings`, forzando `id_user` propio si no tiene `syh_manage_all_internal_bookings`). |
| 10 | `GET`, `POST` | `/admin/mobile-reservation-order` | [`SYH_Mobile_Data_Service::reservation_order`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L83-L108) | `syh_manage_own_internal_bookings` | `customer_id`, `product_id`, `variation_id`, `events[]`, `payment_mode`, `status` | En `GET` devuelve schema (`sh_mobile_reservation_order_schema`); en `POST` crea orden WooCommerce + reservas Booking Activities (`sh_mobile_reservation_order_create`). |
| 11 | `GET` | `/admin/users` | [`SYH_API_Controller::users`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php#L187-L202) | `syh_view_users` | `search` (opcional) | Lista usuarios WordPress con su vinculación `syh_panel_uid` (`SYH_User_Link_Service::list_users`). |
| 12 | `GET` | `/admin/bookings/(?P<booking_id>\d+)` | [`SYH_Booking_Query_Service::detail`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L186-L246) | `syh_view_booking_details` | `booking_id` (path) | Detalle completo de una reserva: estado, titular, pedido WC, metadatos internos, serie e historial de cambios de dueño. |
| 13 | `PATCH` | `/admin/bookings/(?P<booking_id>\d+)/owner` | [`SYH_Booking_Owner_Service::change`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L14-L148) | `syh_reassign_bookings` | `booking_id` (path), `new_owner_user_id`, `reason`, `propagate_order_customer` | Reasigna el usuario propietario de una reserva en Booking Activities, WC Order y tablas SYH, registrando auditoría. |
| 14 | `GET` | `/admin/bookings/(?P<booking_id>\d+)/owner-history` | [`SYH_Booking_Owner_Service::history`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L150-L183) | `syh_reassign_bookings` | `booking_id` (path) | Historial de reasignaciones de titularidad desde `wp_syh_booking_owner_history`. |
| 15 | `POST` | `/admin/internal-bookings/holds` | [`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L26-L234) | `syh_manage_own_internal_bookings` | `form_id`, `activity_id`, `box_key`, `owner_user_id`, `modality` (`single`\|`weekly_series`), `occurrences[]` (`event_id`, `start`, `end`), `notes` | Crea un bloqueo temporal (`hold`) por 15 minutos con lock atómico MySQL (`GET_LOCK`), insertando filas `in_cart` en `wp_bookacti_bookings`. |
| 16 | `POST` | `/admin/internal-bookings/holds/(?P<hold_token>[a-f0-9-]{36})/confirm` | [`SYH_Internal_Booking_Service::confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L236-L320) | `syh_manage_own_internal_bookings` | `hold_token` (path) | Confirma un hold vigente pasando las reservas a `state = 'booked'` en Booking Activities y `confirmed` en `wp_syh_internal_booking_meta`. |
| 17 | `DELETE` | `/admin/internal-bookings/holds/(?P<hold_token>[a-f0-9-]{36})` | [`SYH_Internal_Booking_Service::release`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L322-L377) | `syh_manage_own_internal_bookings` | `hold_token` (path) | Libera inmediatamente un hold pasando sus filas a `state = 'cancelled'`, `active = 0`. |
| 18 | `POST` | `/admin/internal-bookings/(?P<booking_id>\d+)/cancel` | [`SYH_Internal_Booking_Service::cancel_booking`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L379-L420) | `syh_manage_own_internal_bookings` | `booking_id` (path), `reason` | Cancela una reserva interna individual y evalúa si es tardía (<24 h) para monitoreo de reventa. |
| 19 | `POST` | `/admin/internal-booking-series/(?P<series_id>\d+)/cancel` | [`SYH_Internal_Booking_Service::cancel_series`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L422-L473) | `syh_manage_own_internal_bookings` | `series_id` (path), `from_date`, `reason` | Cancela las ocurrencias futuras de una serie semanal desde `from_date`. |
| 20 | `GET`, `PATCH` | `/internal-bookings/config` (`GET`) y `/admin/internal-bookings/config` (`PATCH`) | [`SYH_Internal_Pricing_Service::get_config`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-pricing-service.php#L32-L42) / [`update_config`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-pricing-service.php#L44-L82) | `syh_manage_own_internal_bookings` (`GET`) / `syh_view_internal_financials` (`PATCH`) | Tarifas `peak_gross`, `offpeak_gross`, `weekend_gross`, `vat_rate`, `hold_ttl_minutes` | Lee o modifica parámetros de tarificación interna y TTL de holds. |
| 21 | `GET` | `/internal-bookings/account` y `/admin/internal-bookings/accounts` | [`SYH_Internal_Account_Service::my_account`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L12-L34) / [`admin_accounts`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L36-L80) | `syh_manage_own_internal_bookings` / `syh_view_internal_financials` | `month` (`YYYY-MM`), `owner_user_id`, `scope` (`future`) | Estado de cuenta mensual de horas de box utilizadas, canceladas tardías y revendidas. |
| 22 | `GET`, `POST` | `/admin/internal-cancellations`, `/{id}`, `/{id}/resale-status`, `/reconcile`, `/admin/internal-notifications` | [`SYH_Cancellation_Monitor_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-cancellation-monitor-service.php#L15-L210) | `syh_manage_own_internal_bookings` (`reconcile`: `syh_view_internal_financials`) | `month`, `owner_user_id`, `resale_status` | Consulta y reconciliación de cancelaciones tardías (<24 h) y cola de notificaciones internas. |

### 2.2. Endpoints relacionados en el plugin `telegram-notification` (Namespace: `app/v1`)
**[CONFIRMADO]** `ser-y-hacer-admin-api` depende de funciones globales declaradas en `telegram-notification` ([`telegram-notification.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/telegram-notification.php)). Además, `telegram-notification` expone sus propias rutas REST bajo el mismo namespace `app/v1` con **`permission_callback => '__return_true'`** (públicas, sin autenticación):

| Archivo en `telegram-notification` | Función Callback | Método y Ruta (`/wp-json/app/v1/...`) | Autenticación | Relación con `ser-y-hacer-admin-api` |
| :--- | :--- | :--- | :--- | :--- |
| [`api_box_availability.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_box_availability.php#L10-L85) | `sh_box_availability_callback`, `sh_box_products_callback`, `sh_box_reserve_callback` | `GET\|POST /box-availability`, `GET /mobile-box-products`, `POST /box-reserve` | **Ninguna (`__return_true`)** | `SYH_Mobile_Data_Service` reutiliza `sh_box_availability_format_booking_item` si existe, pero en v1.6.6 reimplementa el catálogo y calendario para corregir el bug de `box_key`. |
| [`api_mobile_reservation_order.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_mobile_reservation_order.php#L20-L150) | `sh_mobile_reservation_order_create`, `sh_mobile_reservation_cart_lock`, `sh_mobile_reservation_payment_confirm`, `sh_mobile_reservation_expire`, `sh_mobile_reservation_reschedule` | `GET\|POST /mobile-reservation-order`, `POST /mobile-reservation-cart-lock`, `POST /mobile-reservation-payment-confirm`, `POST /mobile-reservation-expire`, `POST /mobile-reservation-reschedule` | **Ninguna (`__return_true`)** | [`SYH_Mobile_Data_Service::reservation_order`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L83-L108) envuelve `sh_mobile_reservation_order_schema` y `sh_mobile_reservation_order_create` detrás de Firebase Auth. |
| [`cancel_bk.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/cancel_bk.php#L1-L120) | `cancel_booking`, `reschedule_booking` | `POST /cancel-booking`, `POST /reschedule-booking` | **Ninguna (`__return_true`)** | Operaciones directas sobre Booking Activities para clientes móviles de Espacio Ser y Hacer. |
| [`api_getBooking.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_getBooking.php#L1-L40) | `sh_get_Booking` | `GET /booking` | **Ninguna (`__return_true`)** | Invocada directamente por [`SYH_Mobile_Data_Service::booking_system`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L33-L43). |
| [`activeBookingCheck.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/activeBookingCheck.php#L1-L55) | `activeBookingCheck` | `POST /check-booking` | **Ninguna (`__return_true`)** | Invocada por [`SYH_Mobile_Data_Service::check_bookings`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L57-L68). |

---

## 3. Funcionalidades Disponibles y Comprobadas

Las siguientes capacidades están **confirmadas en el código fuente** de `ser-y-hacer-admin-api` (`v1.6.6`):

1. **[CONFIRMADO] Verificación criptográfica de tokens Firebase y mapeo a WordPress:**
   - [`SYH_Firebase_Token_Verifier::verify`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-firebase-token-verifier.php#L38-L108) valida firma RS256, expiración y `aud`/`iss` contra `firebase_project_id`.
   - [`SYH_User_Link_Service::find_by_uid`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-user-link-service.php#L20-L37) busca el `WP_User` con `meta_key = 'syh_panel_uid'` y `SYH_Panel_Auth_Middleware::authenticate` ejecuta `wp_set_current_user($user->ID)`.
2. **[CONFIRMADO] Catálogo de boxes con aislamiento por plantilla de calendario (`v1.6.6`):**
   - [`SYH_Box_Catalog_Service::boxes`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L19-L63) construye cada box con clave canónica `box_key = "{form_id}:{activity_id}"`.
   - En `v1.6.6`, [`SYH_Box_Catalog_Service::event_belongs_to_form`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L230-L253) consulta `bookacti_get_form_field_data_by_name($form_id, 'calendar')` y verifica que el `template_id` del evento en `wp_bookacti_events` pertenezca a los calendarios (`calendars`) del `form_id`. Esto corrige la contaminación cruzada entre Box Acción y Box Reflexión que ocurría en `v1.6.0`–`v1.6.5` cuando dos formularios compartían `activity_id = 3`.
3. **[CONFIRMADO] Consulta unificada de disponibilidad y ocupación (`GET|POST /app/v1/admin/box-availability` y `GET /app/v1/admin/box-calendar`):**
   - [`SYH_Mobile_Data_Service::Native_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L110-L246) obtiene los eventos de Booking Activities (`bookacti_fetch_events_for_calendar_editor` / `bookacti_get_events_interval_of_form`), genera sub-slots según `interval` (por defecto 60 min) y cruza con todas las filas de `wp_bookacti_bookings` activas (`active = 1` y `state NOT IN ('cancelled','removed','expired','refunded')`), incluyendo holds internos (`in_cart`).
4. **[CONFIRMADO] Creación de holds atómicos con bloqueo MySQL (`POST /app/v1/admin/internal-bookings/holds`):**
   - [`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L26-L234) adquiere un lock nombrado en MySQL (`SELECT GET_LOCK('syh_' . md5($form_id.'|'.$activity_id.'|'.$event_id.'|'.$start.'|'.$end), 2)`) por cada ocurrencia, valida disponibilidad (`form_availability`), inserta la reserva en `wp_bookacti_bookings` con `state = 'in_cart'`, `active = 1`, `expiration_date` (+15 min por defecto), y registra metadatos en `wp_syh_internal_booking_series` y `wp_syh_internal_booking_meta`.
5. **[CONFIRMADO] Confirmación, liberación y cancelación de reservas internas:**
   - [`SYH_Internal_Booking_Service::confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L236-L320) promueve el `hold_token` de `in_cart` a `booked` dentro de una transacción SQL (`START TRANSACTION` / `COMMIT`).
   - [`SYH_Internal_Booking_Service::release`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L322-L377) y [`cancel_booking`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L379-L420) liberan inmediatamente el slot en Booking Activities (`state = 'cancelled'`, `active = 0`).
6. **[CONFIRMADO] Reasignación administrativa de titularidad (`PATCH /app/v1/admin/bookings/{id}/owner`):**
   - [`SYH_Booking_Owner_Service::change`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L14-L148) actualiza `user_id` en `wp_bookacti_bookings`, opcionalmente `_customer_user` en el pedido WooCommerce, `owner_user_id` en `wp_syh_internal_booking_meta`, e inserta trazabilidad en `wp_syh_booking_owner_history` y `wp_syh_internal_audit_log`.

---

## 4. Funcionalidades Existentes pero No Verificadas (y Divergencias de Versión)

1. **[CONFIRMADO] Desfase de versiones entre entornos:**
   - En WAMP TEST local ([`C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php)) está instalada la versión **`1.6.0`**, mientras que en [`releases/ser-y-hacer-admin-api`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/ser-y-hacer-admin-api.php) está la **`1.6.6`**.
   - **Diferencia crítica (`1.6.0` vs `1.6.6`):** En `1.6.0`, [`SYH_Mobile_Data_Service::availability`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L15-L25) delegaba directamente en `sh_box_availability_callback($request)` del plugin `telegram-notification`. En `1.6.6`, [`SYH_Mobile_Data_Service::availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L15-L31) retorna directamente `$this->native_availability($request)` en la línea 19, dejando las líneas 21–30 (llamada a `sh_box_availability_callback`) como **código muerto inalcanzable** tras el `return`. Lo mismo ocurre en [`SYH_Mobile_Data_Service::products`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L45-L55).
2. **[CONFIRMADO] Dependencia dura de funciones globales de `telegram-notification` sin verificación de activación en el bootstrap:**
   - Endpoints como `GET /app/v1/admin/booking` (`sh_get_Booking`), `POST /app/v1/admin/check-booking` (`activeBookingCheck`), `GET /app/v1/admin/reservations` (`sh_get_user_orders_with_bookings`) y `POST /app/v1/admin/mobile-reservation-order` (`sh_mobile_reservation_order_create`) comprueban `function_exists(...)` en tiempo de ejecución y devuelven `501 syh_missing_dependency` si el plugin `telegram-notification` está desactivado.
3. **[INFERENCIA] Reconciliación horaria de cancelaciones tardías (`syh_admin_api_hourly_event`):**
   - [`SYH_Cancellation_Monitor_Service::reconcile`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-cancellation-monitor-service.php#L112-L210) se engancha a WP-Cron (`syh_admin_api_hourly_event`). Como WP-Cron depende de tráfico HTTP en WordPress salvo que exista un cron de sistema (`crontab`), su ejecución puntual cada hora no está garantizada sin tráfico constante.

---

## 5. Funcionalidades Faltantes para la Integración con Centro Ser y Hacer

Para cubrir el flujo donde un **paciente** reserva una consulta psicológica presencial en Centro Ser y Hacer (`F:\WEBCENTROSERYHACER`) y el sistema asigna un box físico en WordPress, **faltan** los siguientes componentes:

1. **[CONFIRMADO] Ausencia de autenticación Machine-to-Machine (Server-to-Server) o de Servicio para reservas de pacientes:**
   - `ser-y-hacer-admin-api` exige que el token Firebase pertenezca a un usuario vinculado 1:1 en `wp_usermeta` (`syh_panel_uid`) con capacidades administrativas/socio (`syh_view_box_calendar`, `syh_manage_own_internal_bookings`).
   - Los pacientes de Centro Ser y Hacer reservan en [`Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx) **sin iniciar sesión** (o como pacientes que no tienen ni deben tener usuario de panel en WordPress).
2. **[CONFIRMADO] Ausencia de un motor de asignación automática de box (`Auto-Assign Box`):**
   - Hoy el consumidor debe enviar explícitamente `form_id`, `activity_id`, `box_key` y `event_id` en [`POST /app/v1/admin/internal-bookings/holds`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L26-L90). No existe un endpoint que reciba `(fecha, hora_inicio, hora_fin, psicologo_wp_user_id, tipo_prestacion, preferencias)` y seleccione/bloquee automáticamente el mejor box físico libre.
3. **[CONFIRMADO] Ausencia de cambio de box físico (`Reubicación de Box`) para una reserva existente:**
   - [`PATCH /app/v1/admin/bookings/{id}/owner`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L14-L148) cambia el **usuario propietario** (`user_id`), pero **no permite cambiar el box físico** (`form_id`, `activity_id`, `event_id`) de una reserva ya confirmada sin cancelarla y crear otra.
4. **[CONFIRMADO] Ausencia de campos de correlación externa (`external_appointment_id` / `patient_reference`) en `wp_syh_internal_booking_meta`:**
   - La tabla [`wp_syh_internal_booking_meta`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Database/class-schema.php#L42-L70) almacena `booking_id`, `series_id`, `hold_token`, `owner_user_id`, `created_by_user_id`, `form_id`, `activity_id`, `event_id`, tarifas y `notes`, pero **no tiene columnas dedicadas** para `external_source` (ej. `centro_paciente`), `external_cita_id` (ID del documento en Firestore `citas/{id}`) ni `idempotency_key`.
5. **[CONFIRMADO] Ausencia de vinculación `wp_user_id` en el perfil del psicólogo en Firestore (`bdcentroseryhacer`):**
   - En [`AUDITORIA.md`](file:///f:/WEBCENTROSERYHACER/AUDITORIA.md) y [`src/lib/api.js`](file:///f:/WEBCENTROSERYHACER/src/lib/api.js) se observa que los documentos de `users/{psicologoId}` en Firestore contienen `uid`, `email`, `especialidades`, `modalidad`, `valorConsulta`, etc., pero no tienen garantizado el enlace verificado con su `wp_user_id` de WordPress ni preferencias de box.

---

## 6. Relación con WooCommerce y Booking Activities

### 6.1. Dependencia directa con Booking Activities
**[CONFIRMADO]** `ser-y-hacer-admin-api` interactúa con Booking Activities en dos niveles:
1. **Funciones nativas de Booking Activities invocadas:**
   - `bookacti_get_booking_by_id($booking_id)` en [`SYH_Booking_Query_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L190-L205) y [`SYH_Booking_Owner_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L25-L40).
   - `bookacti_get_form_field_data_by_name($form_id, 'calendar')` en [`SYH_Box_Catalog_Service::form_calendar_data`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L198-L228).
   - `bookacti_fetch_events_for_calendar_editor` / `bookacti_get_events_interval_of_form` en [`SYH_Mobile_Data_Service::form_events`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L248-L282).
   - `bookacti_get_event_by_id($event_id)` y `bookacti_get_event_availability($event_id, $start, $end)` en [`SYH_Internal_Booking_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L475-L530).
2. **Consultas y escrituras SQL directas (`$wpdb`) sobre tablas de Booking Activities:**
   - Lee `{$wpdb->prefix}bookacti_bookings`, `{$wpdb->prefix}bookacti_activities`, `{$wpdb->prefix}bookacti_events` y `{$wpdb->prefix}bookacti_forms`.
   - En [`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L142-L162) inserta directamente en `{$wpdb->prefix}bookacti_bookings` con `$wpdb->insert(...)` y `order_id = null`, `state = 'in_cart'`, `payment_status = 'none'`, `active = 1`.
   - En [`SYH_Internal_Booking_Service::confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L270-L285) actualiza directamente `{$wpdb->prefix}bookacti_bookings` a `state = 'booked'`, `expiration_date = null`.

### 6.2. Relación con WooCommerce: Dos flujos coexistentes
**[CONFIRMADO]** En WordPress coexisten dos mecanismos de reserva de boxes:

| Característica | Flujo Comercial (`telegram-notification` / Web WP) | Flujo Interno Centro (`ser-y-hacer-admin-api`) |
| :--- | :--- | :--- |
| **Endpoint de creación** | `POST /app/v1/admin/mobile-reservation-order` (o checkout WooCommerce) | `POST /app/v1/admin/internal-bookings/holds` + `/confirm` |
| **Orden WooCommerce (`WC_Order`)** | **Sí crea `WC_Order`** (`wc_create_order()`) con line items y meta `bookacti_bookings`. | **No crea `WC_Order`** (`order_id = NULL` en `wp_bookacti_bookings`). |
| **Tabla de negocio adicional** | Metadatos de pedido WooCommerce (`wp_postmeta`, `wp_woocommerce_order_itemmeta`). | Tablas `wp_syh_internal_booking_meta` y `wp_syh_internal_booking_series`. |
| **Clasificación (`source`)** | `source = 'commercial'` | `source = 'internal'` (si existe fila en `wp_syh_internal_booking_meta`). |
| **Liquidación / Cobro** | Pago inmediato por pedido (Transbank/Pasarela WC) o manual. | Cuenta corriente mensual por socio (`SYH_Internal_Account_Service`). |
| **Impacto en disponibilidad física** | Ambos insertan filas con `active = 1` en `wp_bookacti_bookings` y bloquean el mismo calendario físico. | Ambos insertan filas con `active = 1` en `wp_bookacti_bookings` y bloquean el mismo calendario físico. |

---

## 7. Modelo de Disponibilidad de Boxes (Evaluación de los 14 Puntos)

A continuación se evalúa punto por punto lo solicitado en la Sección 3 de la auditoría:

| # | Capacidad Evaluada | Estado en `ser-y-hacer-admin-api` (`v1.6.6`) | Evidencia Técnica (Archivo y Función) |
| :- | :--- | :--- | :--- |
| **1** | **Consultar boxes existentes** | **SÍ (Confirmado)** | [`SYH_Box_Catalog_Service::boxes`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L19-L63) (`GET /app/v1/boxes`) lista los 7 boxes configurados con `box_key`, `form_id`, `activity_id`, `title` y `color`. |
| **2** | **Consultar disponibilidad por fecha** | **SÍ (Confirmado)** | [`SYH_Mobile_Data_Service::native_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L110-L246) (`GET /app/v1/admin/box-calendar?date=YYYY-MM-DD`). |
| **3** | **Consultar disponibilidad por intervalo horario** | **SÍ (Confirmado)** | Acepta `start_date` y `end_date` en [`SYH_Mobile_Data_Service::native_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L115-L140) y devuelve cada bloque con `start` y `end` ISO/MySQL. |
| **4** | **Consultar disponibilidad por duración de consulta** | **PARCIAL (Confirmado)** | Soporta parámetro `interval` en minutos (por defecto `60` min) en [`SYH_Mobile_Data_Service::native_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L123-L195). Los boxes físicos se arriendan en bloques cerrados de **60 minutos** (ej. `09:00:00` a `10:00:00`). Si una consulta psicológica dura 45 o 50 minutos, consume igualmente el bloque físico de 60 minutos del box. |
| **5** | **Diferenciar BOX ACCIÓN y BOX REFLEXIÓN** | **SÍ en `v1.6.6` (Confirmado) / DEFECTUOSO en `v1.6.0`–`v1.6.5`** | En [`bookingProducts.json`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/src/config/bookingProducts.json), **BOX ACCIÓN** es `product_id: 14966, form_id: 3, activity_id: 3, box_key: "3:3"` y **BOX REFLEXIÓN** es `product_id: 14942, form_id: 1, activity_id: 3, box_key: "1:3"`. Como ambos comparten `activity_id = 3`, en `v1.6.0` se mezclaban; en `v1.6.6`, [`SYH_Box_Catalog_Service::event_belongs_to_form`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L230-L253) filtra por el `template_id` del calendario de cada `form_id`, aislando correctamente `3:3` de `1:3`. |
| **6** | **Identificar reservas existentes** | **SÍ (Confirmado)** | [`SYH_Booking_Query_Service::calendar`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L18-L184) devuelve en `booked_events` todas las reservas activas con `id`, `state`, `user_id`, `owner_name`, `source` (`internal` o `commercial`) y `order_id`. |
| **7** | **Identificar horarios bloqueados** | **PARCIAL (Confirmado)** | Si el bloqueo en WordPress se realiza generando eventos cerrados o reservas administrativas en `wp_bookacti_bookings`, la API lo detecta. Además, en `telegram-notification` ([`api_box_availability.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_box_availability.php#L310-L360)) existen reglas de horario de cierre (ej. domingos o feriados configurados en excepciones de plantilla de Booking Activities), que `bookacti_fetch_events_for_calendar_editor` respeta al expandir eventos. |
| **8** | **Identificar reservas pendientes de pago** | **SÍ (Confirmado)** | [`SYH_Booking_Query_Service::calendar`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L56-L70) y [`SYH_Internal_Booking_Service::form_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L494-L530) descuentan de la disponibilidad cualquier fila con `active = 1` y `state NOT IN ('cancelled', 'removed', 'expired', 'refunded')`, lo que incluye `state = 'pending'` y `state = 'in_cart'`. |
| **9** | **Respetar bloqueos temporales de carrito** | **SÍ (Confirmado, con matiz de expiración)** | Los holds internos (`state = 'in_cart'`) y los bloqueos de carrito de WooCommerce/móvil tienen `active = 1` mientras no expiren, por lo que descuentan `remaining`. Sin embargo, [`SYH_Internal_Booking_Service::expire_holds`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L532-L580) solo expira holds registrados en `wp_syh_internal_booking_series`, no los `in_cart` creados por `telegram-notification` (ver Sección 8). |
| **10** | **Evitar sobreventa o reservas simultáneas** | **PARCIAL (Confirmado)** | [`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L102-L120) usa `GET_LOCK` en MySQL, evitando carreras entre dos holds internos. Pero el flujo comercial (`sh_mobile_reservation_order_create` y WooCommerce) **no adquiere ese mismo `GET_LOCK`** y algunas reservas antiguas o de `/box-reserve` pueden tener `form_id = 0/NULL` (ver Sección 8). |
| **11** | **Crear reservas desde una aplicación externa** | **SÍ (Confirmado)** | Mediante `POST /app/v1/admin/internal-bookings/holds` + `/confirm` (sin orden WC) o `POST /app/v1/admin/mobile-reservation-order` (con orden WC). |
| **12** | **Modificar, cancelar y consultar reservas** | **PARCIAL (Confirmado)** | **Consultar:** `GET /app/v1/admin/bookings/{id}`. **Cancelar:** `POST /app/v1/admin/internal-bookings/{id}/cancel`. **Modificar:** Permite cambiar el propietario (`PATCH /owner`), pero **no permite reprogramar fecha/hora ni cambiar de box** en un paso atómico para reservas internas (en `telegram-notification` existe `sh_mobile_reservation_reschedule` solo para órdenes comerciales). |
| **13** | **Relacionar una reserva con un usuario WordPress** | **SÍ (Confirmado)** | Campo `user_id` en `wp_bookacti_bookings` y `owner_user_id` en `wp_syh_internal_booking_meta`. |
| **14** | **Obtener el identificador definitivo de la reserva** | **SÍ (Confirmado)** | Tanto `create_hold` como `confirm` devuelven el `booking_id` numérico real (`wp_bookacti_bookings.id`) de cada ocurrencia, además del `series_id` y `hold_token`. |

### 7.1. Catálogo real de los 7 Boxes Físicos
**[CONFIRMADO]** Según [`bookingProducts.json`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/src/config/bookingProducts.json) y [`SYH_Box_Catalog_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-box-catalog-service.php#L112-L165), el mapeo en Espacio Ser y Hacer es:

| Nombre del Box | `product_id` (WC) | `form_id` (BookActi) | `activity_id` (BookActi) | `box_key` Canónico | Observación Técnica |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **BOX REFLEXIÓN** | `14942` | `1` | `3` | `1:3` | Comparte `activity_id = 3` con Box Acción; se diferencia por `form_id = 1` y su `template_id`. |
| **BOX ACCIÓN** | `14966` | `3` | `3` | `3:3` | Comparte `activity_id = 3` con Box Reflexión; se diferencia por `form_id = 3` y su `template_id`. |
| **BOX COGNICIÓN** | `14974` | `4` | `4` | `4:4` | Relación 1:1 entre `form_id` y `activity_id`. |
| **BOX EMOCIÓN** | `14976` | `5` | `5` | `5:5` | Relación 1:1 entre `form_id` y `activity_id`. |
| **BOX CONDUCTA** | `14981` | `6` | `6` | `6:6` | Relación 1:1 entre `form_id` y `activity_id`. |
| **BOX INTEGRACIÓN** | `14983` | `7` | `7` | `7:7` | Relación 1:1 entre `form_id` y `activity_id`. |
| **BOX TRASCENDENCIA** | `26537` | `13` | `11` | `13:11` | Relación 1:1 (`form_id = 13`, `activity_id = 11`). |

---

## 8. Riesgos de Reservas Simultáneas y Concurrencia

El análisis del código revela **4 riesgos críticos de concurrencia** que deben mitigarse antes de conectar las reservas de pacientes de Centro Ser y Hacer:

### 8.1. Riesgo 1: Asimetría en el cálculo de disponibilidad (`form_availability` vs `event_id` global)
- **[CONFIRMADO]** En [`SYH_Internal_Booking_Service::form_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L494-L530), la consulta SQL que verifica si un slot está libre filtra por:
  ```sql
  WHERE form_id = %d AND activity_id = %d AND event_id = %d AND event_start = %s AND event_end = %s AND active = 1
  ```
- Sin embargo, en [`api_box_availability.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_box_availability.php#L490-L535) (`sh_box_reserve_callback`), cuando se inserta una reserva desde ese endpoint legacy, **no se incluye la columna `form_id`** en el `$wpdb->insert`. Si una reserva se crea en `wp_bookacti_bookings` con `form_id = 0` o `NULL` sobre el mismo `event_id`, `form_availability()` no la contabilizará al filtrar `WHERE form_id = %d`.
- **Solución requerida:** Dado que en `v1.6.6` cada box tiene su propio calendario (`template_id`) y sus propios `event_id` en `wp_bookacti_events`, la comprobación de disponibilidad física en `form_availability()` debe contar todas las reservas activas para ese **`event_id`, `event_start` y `event_end`** (`WHERE event_id = %d AND event_start = %s AND event_end = %s AND active = 1 AND state NOT IN (...)`), independientemente de si `form_id` fue poblado o no por otro plugin.

### 8.2. Riesgo 2: Colisión entre Checkout de WooCommerce / App Móvil y Holds Internos (TOCTOU)
- **[CONFIRMADO]** [`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L102-L120) utiliza `SELECT GET_LOCK('syh_' . md5(...), 2)`.
- En cambio, [`sh_mobile_reservation_cart_lock`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_mobile_reservation_order.php#L1520-L1650) y [`sh_mobile_reservation_order_create`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_mobile_reservation_order.php#L1180-L1320) en `telegram-notification` comprueban `bookacti_get_event_availability()` y luego insertan la reserva **sin adquirir `GET_LOCK`**.
- Si un profesional arrienda un box en Espacio Ser y Hacer exactamente en el mismo milisegundo en que un paciente de Centro Ser y Hacer solicita un hold sobre el último box libre, `sh_mobile_reservation_cart_lock` puede atravesar la validación antes de que `create_hold` inserte la fila `in_cart`.

### 8.3. Riesgo 3: Expiración incompleta de bloqueos `in_cart`
- **[CONFIRMADO]** [`SYH_Internal_Booking_Service::expire_holds`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L532-L580) se ejecuta antes de cada lectura de calendario y antes de cada `create_hold`, pero **únicamente expira** las filas registradas en `wp_syh_internal_booking_series` (`WHERE state = 'held' AND expires_at <= %s`).
- Si existen filas en `wp_bookacti_bookings` con `state = 'in_cart'`, `active = 1` y `expiration_date <= NOW()` originadas por el checkout web de WooCommerce o por `sh_mobile_reservation_cart_lock` que aún no han sido barridas por el cron de Booking Activities, seguirán apareciendo como ocupadas en `form_availability()`.
- **Solución requerida:** Hacer que `expire_holds()` (o la propia consulta de disponibilidad) ignore o marque como `expired` (`active = 0`) cualquier fila `state = 'in_cart'` cuyo `expiration_date` sea menor a la hora actual.

### 8.4. Riesgo 4: Desfase de transacciones distribuidas (Firestore + Transbank + WordPress)
- **[CONFIRMADO]** Actualmente, en [`PagoResultado.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/PagoResultado.jsx#L35-L120) de `F:\WEBCENTROSERYHACER`, es **el navegador del paciente** quien recibe el retorno de Transbank (`token_ws`), llama a `/confirmar-transaccion` y luego ejecuta `addDoc(collection(db, 'citas'), ...)` desde el cliente React, leyendo los datos de la cita desde `sessionStorage.getItem('pendingBooking')`.
- **Consecuencia crítica:**
  1. Si el paciente cierra la pestaña durante la redirección de Webpay o cambia de navegador/dispositivo, el pago se cobra en Transbank pero **jamás se crea la cita en Firestore ni se confirma el box en WordPress**.
  2. Si el pago se confirma pero el hold de 15 minutos en WordPress expiró mientras el usuario estaba en la pasarela bancaria, la cita quedaría pagada sin box físico disponible.

---

## 9. Propuesta de Arquitectura React/Firebase ↔ WordPress

### 9.1. Principio rector: Orquestación Backend-to-Backend (Cero secretos y cero escrituras críticas desde el navegador)
**[PROPUESTA]** Ni el navegador del paciente (`F:\WEBCENTROSERYHACER`) ni el cliente React deben comunicarse directamente con WordPress ni escribir directamente en la colección `citas` tras el pago. Toda la coordinación entre la agenda del psicólogo (Firestore), el bloqueo/confirmación del box físico (WordPress) y el cobro (Transbank) debe ejecutarse en un **Backend Orquestador de Centro Ser y Hacer** (Node.js/Express o Firebase Cloud Functions).

```mermaid
sequenceDiagram
    autonumber
    actor Paciente as Paciente (Navegador React)
    participant Orq as Backend Orquestador Centro<br/>(Node.js / Cloud Functions)
    participant FS as Firebase Firestore<br/>(bdcentroseryhacer)
    participant WP as WordPress API<br/>(ser-y-hacer-admin-api)
    participant TBK as Transbank Webpay Plus

    Paciente->>Orq: GET /api/disponibilidad?psicologoId=X&fecha=YYYY-MM-DD&modalidad=presencial
    par Consulta paralela S2S
        Orq->>FS: Lee horario de psicólogo + citas activas/holds en fecha
        Orq->>WP: GET /wp-json/app/v1/admin/box-availability?date=YYYY-MM-DD
    end
    Orq-->>Paciente: Retorna solo slots donde (Psicólogo Libre) AND (Al menos 1 Box Compatible Libre)

    Paciente->>Orq: POST /api/reservas/iniciar (psicologoId, slot, modalidad=presencial, datosPaciente)
    Orq->>FS: Transacción Firestore: Verifica psicólogo libre y crea cita en state="HOLD_PENDING" (TTL 15m)
    Orq->>WP: POST /wp-json/app/v1/admin/internal-bookings/holds (GET_LOCK en MySQL, TTL 15m)
    WP-->>Orq: { hold_token, booking_id, box_key, expires_at }
    Orq->>FS: Actualiza cita a state="HELD" con { wp_hold_token, wp_booking_id, box_key, expires_at }
    Orq->>TBK: WebpayPlus.Transaction.create(buyOrder=citaId, amount)
    TBK-->>Orq: { token_ws, url }
    Orq-->>Paciente: { citaId, token_ws, url, expires_at }

    Paciente->>TBK: Completa pago en Webpay
    TBK->>Orq: Retorno HTTP POST/GET /api/pagos/retorno?token_ws=...
    Orq->>TBK: WebpayPlus.Transaction.commit(token_ws) (Idempotente por token_ws)
    alt Pago Autorizado (response_code == 0) y Hold Vigente
        Orq->>WP: POST /wp-json/app/v1/admin/internal-bookings/holds/{hold_token}/confirm
        WP-->>Orq: { state: "confirmed", booking_id }
        Orq->>FS: Actualiza cita a state="CONFIRMED", pagoStatus="PAID"
        Orq-->>Paciente: Redirige a /pago-resultado?citaId=...&status=success
    else Pago Rechazado o Cancelado
        Orq->>WP: DELETE /wp-json/app/v1/admin/internal-bookings/holds/{hold_token}
        Orq->>FS: Actualiza cita a state="CANCELLED_PAYMENT_FAILED"
        Orq-->>Paciente: Redirige a /pago-resultado?citaId=...&status=failed
    end
```

### 9.2. Matriz de Fuentes de Verdad (Single Source of Truth)
**[PROPUESTA]** Dado que Firestore y MySQL (WordPress) no comparten transacciones ACID distribuidas, cada dominio de datos debe tener **una única fuente de verdad autoritativa**:

| Dominio de Datos | Fuente de Verdad Autoritativa | Sistema Secundario (Referencia Cruzada) | Identificador de Enlace |
| :--- | :--- | :--- | :--- |
| **Catálogo de Boxes y Ocupación Física** | **WordPress / MySQL** (`wp_bookacti_bookings` + `wp_syh_internal_booking_meta`) | Firestore (`citas/{citaId}.boxAsignado`) | `wp_booking_id` (`int`), `wp_hold_token` (`UUID`), `box_key` (`"form_id:activity_id"`) |
| **Agenda Clínica del Psicólogo y Cita del Paciente** | **Firebase Firestore** (`bdcentroseryhacer`: `horarios`, `citas`) | WordPress (`wp_syh_internal_booking_meta.notes` / nueva columna `external_cita_id`) | `citaId` (ID de documento en Firestore) |
| **Identidad del Profesional (Psicólogo ↔ Socio WP)** | **Vinculación bidireccional** (`wp_usermeta.syh_panel_uid` = `firebase_uid` y `users/{uid}.wpUserId` en Firestore) | Ambos sistemas | `firebase_uid` ↔ `wp_user_id` |
| **Estado del Pago de la Consulta del Paciente** | **Backend Orquestador / MySQL `transacciones` + Firestore `citas`** | Boletas Node.js | `buy_order` / `token_ws` |
| **Liquidación Mensual de Uso de Box del Profesional** | **WordPress / MySQL** (`SYH_Internal_Account_Service`) | Panel Administrativo Centro | `owner_user_id` (`wp_user_id`) + `month` (`YYYY-MM`) |

---

## 10. Flujo Completo de Reserva Presencial (15 Pasos)

A continuación se detalla cómo opera cada uno de los 15 pasos requeridos y qué soporta hoy la API frente a lo que requiere desarrollo en el Orquestador:

1. **El paciente busca un psicólogo:**
   - **[CONFIRMADO]** Soportado en React (`F:\WEBCENTROSERYHACER`) leyendo `users` (rol `psicologo`) en Firestore.
2. **Selecciona el profesional:**
   - **[CONFIRMADO]** Soportado en [`Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx). El documento del psicólogo debe incluir su `wpUserId` vinculado en WordPress.
3. **Selecciona modalidad presencial u online:**
   - **[CONFIRMADO]** Soportado en [`Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx#L120-L170) según el campo `modalidad` del profesional (`Presencial`, `Online`, `Ambas`).
4. **Selecciona fecha y duración:**
   - **[PROPUESTA]** La cita clínica puede durar 45, 50 o 60 minutos según configuración del profesional, pero a efectos de reserva física en WordPress se traduce siempre al bloque horario de **60 minutos** (`HH:00:00` a `HH+1:00:00`) que la contiene.
5. **El sistema consulta disponibilidad del psicólogo:**
   - **[PROPUESTA]** El Backend Orquestador lee en Firestore el documento `horarios/{psicologoId}` y las `citas` activas (`CONFIRMED` o `HELD` no expiradas) del psicólogo para esa fecha.
6. **Si es presencial, consulta también disponibilidad de boxes en WordPress:**
   - **[CONFIRMADO / REUTILIZABLE]** El Backend Orquestador invoca [`GET /wp-json/app/v1/admin/box-availability?date=YYYY-MM-DD`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L110-L246) usando una credencial de servicio (`syh_service_account` o token Firebase de servicio).
7. **Muestra únicamente horarios donde coincidan ambas disponibilidades:**
   - **[PROPUESTA]** El Orquestador calcula la intersección:
     $$\text{Slots Disponibles} = \{ h \in \text{Agenda Psicólogo} \mid \exists b \in \text{Boxes Compatibles con } \text{remaining}(b, h) \ge 1 \}$$
     El paciente solo ve las horas (`09:00`, `10:00`, etc.); **no necesita elegir qué box físico usar**.
8. **El paciente selecciona un horario:**
   - **[PROPUESTA]** El navegador envía `POST /api/reservas/iniciar` al Orquestador con los datos del paciente, `psicologoId`, `fecha`, `hora` y `modalidad = "presencial"`.
9. **El sistema retiene temporalmente el horario y box:**
   - **[CONFIRMADO / REUTILIZABLE]**
     1. El Orquestador ejecuta el algoritmo de asignación de box (Sección 12) para elegir el box candidato (ej. `box_key = "4:4"`, `event_id = 42`).
     2. Llama a [`POST /wp-json/app/v1/admin/internal-bookings/holds`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L26-L234) pasando `owner_user_id = psicologo.wpUserId`, `form_id`, `activity_id`, `box_key`, `modality = "single"` y `occurrences = [{ event_id, start, end }]`.
     3. Si otro proceso tomó ese box milisegundos antes y WordPress responde `409 syh_slot_unavailable` o `409 syh_slot_locked`, el Orquestador **reintenta automáticamente con el siguiente box disponible en la lista de prioridad** sin fallar ante el paciente.
     4. Obtenido el `hold_token` (TTL 15 min), el Orquestador guarda la cita en Firestore con `estado = "HELD"`, `wpHoldToken`, `wpBookingId`, `boxKey`, `boxNombre` y `holdExpiresAt`.
10. **Se procesa el pago según el modelo comercial definido:**
    - **[PROPUESTA]** El Orquestador crea la transacción en Transbank Webpay Plus verificando que el monto provenga del servidor (y no del frontend) y que el tiempo restante del hold sea suficiente.
11. **Se confirma la reserva del psicólogo y del box:**
    - **[CONFIRMADO / REUTILIZABLE]** Al recibir el retorno exitoso de Transbank (`commit` con `response_code === 0`), el Orquestador invoca [`POST /wp-json/app/v1/admin/internal-bookings/holds/{hold_token}/confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L236-L320).
12. **Ambos sistemas registran identificadores relacionados:**
    - **[PROPUESTA]**
      - En Firestore (`citas/{citaId}`): se persiste `wpBookingId`, `wpSeriesId`, `wpHoldToken`, `boxKey` (`"4:4"`), `boxTitle` (`"BOX COGNICIÓN"`), `wpOwnerUserId` y `transbankBuyOrder`.
      - En WordPress (`wp_syh_internal_booking_meta`): se persiste el `citaId` de Firestore y `booking_origin = 'centro_patient'` (ver modificaciones en Sección 17).
13. **El paciente recibe confirmación:**
    - **[PROPUESTA]** El Orquestador dispara el correo de confirmación (EmailJS server-side o SMTP/Nodemailer) indicando fecha, hora, profesional, dirección física y box asignado.
14. **El psicólogo puede consultar su cita y el box asignado:**
    - **[CONFIRMADO]** Tanto en su panel de Centro Ser y Hacer (leyendo `citas` en Firestore) como en la agenda del Panel Centro ([`BoxCalendarAdmin.jsx`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/src/pages/BoxCalendarAdmin.jsx)), porque la reserva en WordPress quedó registrada con `owner_user_id = psicologo.wpUserId`.
15. **El administrador puede visualizar la ocupación física desde WordPress:**
    - **[CONFIRMADO]** Como [`SYH_Internal_Booking_Service::confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L270-L285) actualiza directamente `wp_bookacti_bookings` a `state = 'booked'` y `active = 1`, la reserva es inmediatamente visible en el calendario nativo de Booking Activities dentro de `wp-admin` y bloquea cualquier compra desde WooCommerce.

---

## 11. Flujo de Reserva Online

**[PROPUESTA]** Cuando el paciente selecciona modalidad **Online**:
1. **Sin consumo de box físico:** El Orquestador **no consulta ni bloquea boxes en WordPress** (`wpBookingId = null`, `boxKey = null`).
2. **Misma seguridad transaccional:** El proceso de hold de la agenda del psicólogo en Firestore (`estado = "HELD"`, TTL 15 min) y el cobro server-side en Transbank pasan exactamente por el mismo Backend Orquestador.
3. **Generación de sala virtual:** Una vez confirmado el pago (`response_code === 0`), el Orquestador genera la reunión de Zoom (moviendo las credenciales Server-to-Server OAuth de Zoom desde [`Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx#L15-L60) al backend), actualiza la cita a `estado = "CONFIRMED"` con `zoomJoinUrl` y `zoomStartUrl`, y notifica a paciente y psicólogo.

---

## 12. Propuesta de Asignación Automática de Boxes

### 12.1. ¿Dispone Booking Activities de asignación automática nativa reutilizable?
- **[CONFIRMADO]** Booking Activities permite agrupar eventos en "grupos de eventos", pero no posee un motor nativo que seleccione automáticamente **un único recurso entre múltiples formularios/actividades equivalentes** según reglas de preferencia de profesional o tipo de prestación.
- Sin embargo, **[`SYH_Internal_Booking_Service::create_hold`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L26-L234)** ya resuelve la parte más difícil: el bloqueo atómico por `event_id` con `GET_LOCK`.

### 12.2. Diseño del Motor de Asignación Inteligente (`SYH_Box_Auto_Assigner`)
**[PROPUESTA]** Implementar el motor de selección determinista + bloqueo atómico con reintento (idealmente dentro de `ser-y-hacer-admin-api` en un nuevo método `SYH_Internal_Booking_Service::create_auto_hold` o coordinado desde el Orquestador sobre `create_hold`):

1. **Matriz de Compatibilidad por Prestación (`box_compatibility`):**
   - Definir en configuración qué boxes son aptos para cada tipo de atención (ej. Terapia Adulto Individual, Terapia Infantil, Pareja/Familia, Evaluación):
     - Por defecto, los 7 boxes (`1:3`, `3:3`, `4:4`, `5:5`, `6:6`, `7:7`, `13:11`) tienen capacidad `1` (1 reserva por bloque).
     - En el perfil del psicólogo o configuración de servicio se puede restringir `allowed_box_keys` (ej. si requiere un box con mobiliario específico) y `preferred_box_keys` (orden de preferencia del profesional).
2. **Algoritmo de Puntuación y Ordenación de Candidatos:**
   Para un bloque `(fecha, start, end)` donde existen $k \ge 1$ boxes con `remaining >= 1` y horarios de funcionamiento abiertos:
   - **Prioridad 1 (Preferencia del psicólogo):** Boxes incluidos en `psicologo.preferred_box_keys` en su orden declarado.
   - **Prioridad 2 (Continuidad física del profesional):** Si el mismo `owner_user_id` (`psicologo.wpUserId`) ya tiene una reserva en la hora inmediatamente anterior (`start - 1h`) o posterior (`end + 1h`) ese mismo día en el box $B_i$, asignar **el mismo box $B_i$** para evitar que el psicólogo tenga que cambiarse de sala entre pacientes consecutivos.
   - **Prioridad 3 (Balanceo de carga / preservación de boxes especiales):** Ordenar los boxes restantes de menor a mayor demanda comercial histórica, dejando al final los boxes con mayor rotación externa en WooCommerce.
3. **Adquisición con Fallback Atómico:**
   - El motor recorre la lista ordenada de candidatos $[B_1, B_2, \dots, B_k]$.
   - Intenta `create_hold` sobre $B_1$ (que ejecuta `GET_LOCK` en MySQL).
   - Si $B_1$ retorna éxito, devuelve inmediatamente el hold con `box_key = B_1`.
   - Si $B_1$ falla por colisión concurrente (`409 syh_slot_unavailable` o `409 syh_slot_locked`), pasa inmediatamente a $B_2$ en el mismo request. Solo devuelve error `409` si **todos** los candidatos compatibles se agotaron.
4. **Reasignación Administrativa (de Profesional y de Box):**
   - **Cambio de profesional:** Ya soportado mediante [`PATCH /wp-json/app/v1/admin/bookings/{id}/owner`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L14-L148).
   - **Cambio de box físico (Reubicación):** Agregar endpoint `PATCH /wp-json/app/v1/admin/bookings/{id}/box` que, dentro de una transacción MySQL con `GET_LOCK` sobre el box destino, verifique disponibilidad del nuevo `(form_id, activity_id, event_id)` en el mismo horario, actualice `form_id`, `activity_id` y `event_id` en `wp_bookacti_bookings` y `wp_syh_internal_booking_meta`, y registre el cambio en `wp_syh_internal_audit_log`.

---

## 13. Transacciones, Consistencia y Recuperación ante Fallos

**[PROPUESTA]** Análisis de los 6 escenarios de fallo solicitados en la Sección 6 y su mecanismo de compensación:

| Escenario de Riesgo | Mecanismo de Prevención y Compensación |
| :--- | :--- |
| **1. Se confirma la cita del psicólogo, pero falla la reserva del box** | **Imposible por orden de ejecución:** El box se bloquea (`create_hold`) **antes** de redirigir al paciente a Transbank, y al volver del pago se confirma primero el hold en WordPress (`/confirm`) antes de marcar la cita como `CONFIRMED` en Firestore. |
| **2. Se reserva un box, pero falle el pago** | La reserva inicial en WordPress no es definitiva (`booked`), sino un **hold temporal** (`state = 'in_cart'`, TTL 15 min). Si Transbank rechaza el pago o el usuario aborta, el Orquestador llama inmediatamente a `DELETE /holds/{hold_token}`. Si el usuario cierra el navegador, `SYH_Internal_Booking_Service::expire_holds()` libera automáticamente el box a los 15 minutos. |
| **3. Dos pacientes intentan reservar simultáneamente el último box** | En WordPress, `create_hold` serializa el acceso al slot mediante `GET_LOCK('syh_' . md5(...), 2)`. El primer request inserta `state = 'in_cart'` y agota `remaining = 0`; el segundo request (al entrar al lock) lee `remaining = 0` y recibe `409 syh_slot_unavailable` sin sobreventa. |
| **4. Se cancela una consulta, pero el box permanezca ocupado** | Toda cancelación o reprogramación de una cita presencial en Centro Ser y Hacer debe ejecutarse a través del Orquestador, el cual lee `cita.wpBookingId` y llama a [`POST /wp-json/app/v1/admin/internal-bookings/{booking_id}/cancel`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L379-L420). Si WordPress responde error de red temporal, la cita queda en `CANCELLATION_PENDING_SYNC` y una tarea programada reintenta la liberación. |
| **5. Se confirme dos veces el mismo pago** | El endpoint de retorno del Orquestador bloquea por `token_ws` / `citaId` y verifica el estado actual. Además, en WordPress, [`SYH_Internal_Booking_Service::confirm`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php#L244-L250) debe volverse **idempotente**: si `series.state === 'confirmed'`, debe devolver `200 OK` con los datos ya confirmados en lugar de `409 syh_hold_not_active`. |
| **6. Firebase y WordPress queden con estados diferentes** | Si `WebpayPlus.Transaction.commit` aprueba el pago y `POST /holds/{token}/confirm` falla (ej. porque el paciente tardó >15 min en el banco y el hold expiró), el Orquestador: (a) intenta inmediatamente `create_auto_hold` + `confirm` en cualquier otro box disponible a esa misma hora; (b) si ningún box está libre, registra la cita en estado `PAID_REQUIRES_BOX_ASSIGNMENT` y emite alerta prioritaria a administración (o ejecuta reversa/reembolso automático en Transbank según política comercial). |

---

## 14. Relación con el Panel Administrativo

**[CONFIRMADO]** Se auditó cómo `ser-y-hacer-admin-api` soporta hoy las operaciones del Panel Administrativo ([`F:\APPCENTROSERYHACER\AppAdminCentroSeryHacer`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/src/pages/BoxCalendarAdmin.jsx)):

1. **Consultar calendario por box y visualizar horas ocupadas y libres:**
   - **Soportado** vía `GET /wp-json/app/v1/admin/box-calendar` y `GET|POST /wp-json/app/v1/admin/box-availability` ([`SYH_Mobile_Data_Service::native_availability`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L110-L246)). Devuelve tanto la grilla de eventos (`events`) con cupos restantes (`remaining`) como la lista detallada de reservas (`booked_events`).
2. **Obtener reservas por usuario:**
   - **Soportado** vía `GET /wp-json/app/v1/admin/reservations?id_user=X` ([`SYH_Mobile_Data_Service::reservations`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php#L70-L81)) para órdenes comerciales y `GET /wp-json/app/v1/internal-bookings/account` ([`SYH_Internal_Account_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L12-L80)) para reservas internas del centro.
3. **Consultar reservas por fecha:**
   - **Soportado** vía `GET /wp-json/app/v1/admin/box-calendar?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`.
4. **Crear o reasignar reservas:**
   - **Soportado** vía `POST /wp-json/app/v1/admin/internal-bookings/holds` + `/confirm` y `PATCH /wp-json/app/v1/admin/bookings/{id}/owner` ([`SYH_Booking_Owner_Service::change`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php#L14-L148)).
5. **Consultar estados de pedidos:**
   - **Soportado** vía `GET /wp-json/app/v1/admin/bookings/{id}` ([`SYH_Booking_Query_Service::detail`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L186-L246)), que incluye el bloque `order` (`id`, `status`, `total`, `currency`, `payment_method`, `billing_name`, `billing_email`) si la reserva proviene de WooCommerce.
6. **Identificar reservas realizadas desde sistemas externos:**
   - **Soportado parcialmente:** [`SYH_Booking_Query_Service::calendar`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-query-service.php#L100-L150) etiqueta cada reserva con `source = 'internal'` (cuando tiene registro en `wp_syh_internal_booking_meta`) o `source = 'commercial'` (cuando proviene de WooCommerce / Espacio Ser y Hacer).
   - **[PROPUESTA]** Para distinguir en el Panel Administrativo si una reserva `internal` fue tomada manualmente por un socio desde el Panel o generada automáticamente por la reserva de un paciente en la web de Centro Ser y Hacer, se recomienda añadir `booking_origin` (`'panel_socio' | 'centro_paciente'`) en `wp_syh_internal_booking_meta`.
7. **Obtener información necesaria para reportes de ocupación y liquidación:**
   - **Soportado** vía `GET /wp-json/app/v1/admin/internal-bookings/accounts?month=YYYY-MM` ([`SYH_Internal_Account_Service::admin_accounts`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L36-L80)), que entrega por cada usuario: horas confirmadas, horas en hold, cancelaciones tardías cobrables, cancelaciones tardías revendidas (`resold`), neto, IVA y total bruto.

---

## 15. Modelo Comercial, Pagos y Relación con Boletas Electrónicas

### 15.1. Separación entre el cobro al paciente y el costo del box (Sección 8)
**[CONFIRMADO]** El ecosistema ya cuenta con el modelo de **Cuenta Interna de Uso de Box** en [`SYH_Internal_Pricing_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-pricing-service.php#L10-L144) y [`SYH_Internal_Account_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php#L10-L194):
- Cuando una reserva de box se crea mediante `SYH_Internal_Booking_Service::create_hold` + `confirm`, **no se genera un cobro en pasarela de pago en WordPress**. En su lugar, se calcula la tarifa interna del box según tramo horario (`offpeak` 08:00–13:00: \$4.000 bruto; `peak` 14:00–21:00: \$5.500 bruto; fin de semana: \$4.500/\$4.000 bruto, con desglose de neto e IVA 19%) y se carga a la cuenta mensual del profesional (`owner_user_id`).
- Por su parte, en Centro Ser y Hacer (`F:\WEBCENTROSERYHACER`), el paciente paga el valor de la **consulta psicológica** (ej. \$25.000–\$45.000 según profesional o cupón Fonasa).

**[PROPUESTA] Decisiones comerciales que deben definirse antes de implementar:**
1. **Regla de imputación del costo del box en consultas de Centro Ser y Hacer:**
   - *Opción A:* El uso del box físico por una cita captada en Centro Ser y Hacer se imputa a la cuenta mensual del psicólogo en `wp_syh_internal_booking_meta` con la tarifa estándar de socio (`pricing_tier = 'peak' | 'offpeak'`).
   - *Opción B:* El costo del box ya está absorbido dentro de la comisión del Centro sobre la consulta psicológica, por lo que las reservas con `booking_origin = 'centro_paciente'` deben registrarse con `gross_amount = 0` (o con un `pricing_tier = 'included_in_commission'`) para ocupar el box físicamente sin duplicar el cobro al profesional en su liquidación mensual de boxes.
2. **Política de cancelación de pacientes (<24 h):**
   - Definir si una cancelación tardía realizada por un paciente genera o no cargo de box al profesional en `SYH_Cancellation_Monitor_Service::record_if_late`.

### 15.2. Relación con el sistema de Boletas Electrónicas (`ser-y-hacer-boletas`) (Sección 9)
**[CONFIRMADO]** Se inspeccionó el plugin [`ser-y-hacer-boletas`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-boletas/ser-y-hacer-boletas.php) (`v0.8.4`):
1. **¿Tiene `ser-y-hacer-admin-api` relación directa en código con `ser-y-hacer-boletas`?**
   - **No directa, y eso evita cobros/boletas duplicadas:** [`SYH_Boletas_Plugin::register_hooks`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-boletas/includes/class-syh-boletas-plugin.php#L42-L70) escucha exclusivamente los hooks de pedidos de WooCommerce (`woocommerce_order_status_processing`, `woocommerce_order_status_completed`).
   - Como las reservas internas de `ser-y-hacer-admin-api` (`SYH_Internal_Booking_Service`) insertan en `wp_bookacti_bookings` con **`order_id = NULL`** (sin crear un `WC_Order`), **reservar un box mediante `internal-bookings/holds` + `/confirm` NO dispara ninguna emisión automática de boleta en WordPress**.
2. **Arquitectura del cliente de boletas (`SYH_Boletas_API` y `SYH_Boletas_Payload_Mapper`):**
   - [`SYH_Boletas_API::issue_boleta`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-boletas/includes/class-syh-boletas-api.php#L18-L90) envía `POST {api_base_url}/api/boletas/emitir` al backend Node.js de boletas con cabeceras `X-API-Key` e `Idempotency-Key`.
   - [`SYH_Boletas_Payload_Mapper::from_order`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/ser-y-hacer-boletas/includes/class-syh-boletas-payload-mapper.php#L15-L120) construye el payload con `externalId` (ej. `"wc-order-12345"`), `source`, `tipoDte` (`39` afecta o `41` exenta), `totals`, `items` y `metadata.booking_ids`.
3. **Separación de documentos tributarios para la futura integración:**
   - **Documento 1 — Prestación Psicológica al Paciente (Centro Ser y Hacer):** Se origina por el pago en Transbank de la cita (`citaId` en Firestore, `buy_order` en `transacciones`). Si corresponde emitir boleta al paciente, el Backend Orquestador de Centro Ser y Hacer puede invocar el backend Node.js de boletas usando `externalId = "centro-cita-" + citaId`, `source = "centro-ser-y-hacer"` y `metadata = { cita_id, wp_booking_id, transbank_buy_order }`, según la naturaleza tributaria del emisor de servicios clínicos (sin asumir exención ni el mismo RUT emisor que el arriendo de espacios).
   - **Documento 2 — Arriendo directo de Box en Espacio Ser y Hacer:** Continúa emitiéndose desde WordPress (`ser-y-hacer-boletas`) únicamente para órdenes WooCommerce pagadas (`externalId = "wc-order-" + order_id`, DTE 39 con IVA por arriendo de inmueble amoblado).
   - **Documento 3 — Liquidación mensual interna entre el Centro y el Profesional Socio:** Consolidada a fin de mes a partir de [`SYH_Internal_Account_Service`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-account-service.php).

---

## 16. Riesgos de Seguridad Detectados

Durante la auditoría se identificaron **hallazgos de seguridad críticos y altos** en el ecosistema actual:

### 16.1. [CRÍTICO] Endpoints públicos de escritura sin autenticación en `telegram-notification`
- **[CONFIRMADO]** En el WordPress TEST inspeccionado, el plugin `telegram-notification` registra rutas bajo `/wp-json/app/v1/` con **`'permission_callback' => '__return_true'`**:
  - [`POST /wp-json/app/v1/box-reserve`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_box_availability.php#L45-L65) (`sh_box_reserve_callback`): Permite a cualquier cliente anónimo en internet insertar reservas `booked` en `wp_bookacti_bookings` para cualquier `user_id` sin pago ni token.
  - [`POST /wp-json/app/v1/mobile-reservation-order`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_mobile_reservation_order.php#L50-L90) (`sh_mobile_reservation_order_create`): Permite crear pedidos WooCommerce para cualquier `customer_id`, e incluso admite `payment_mode = 'paid'` para marcar pedidos como pagados sin comprobación criptográfica de pasarela.
  - [`POST /wp-json/app/v1/cancel-booking`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/cancel_bk.php#L10-L35) y `POST /wp-json/app/v1/reschedule-booking`: Permiten cancelar o reprogramar reservas indicando cualquier `id_booking` e `id_user`.
- **Recomendación urgente:** Proteger o deshabilitar el acceso público a las rutas de escritura de `telegram-notification`, exigiendo autenticación (JWT Firebase o HMAC server-to-server) y verificación de propiedad del recurso.

### 16.2. [CRÍTICO] Credenciales expuestas y confirmación de reserva desde el navegador en `F:\WEBCENTROSERYHACER`
- **[CONFIRMADO]** En [`src/pages/Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx#L15-L60) se encuentran expuestas en el código cliente credenciales de Zoom Server-to-Server OAuth (`ACCOUNT_ID`, `CLIENT_ID`, `CLIENT_SECRET`) y llaves de EmailJS.
- **[CONFIRMADO]** En [`src/pages/PagoResultado.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/PagoResultado.jsx#L35-L120), la escritura de la cita pagada en Firestore (`addDoc(collection(db, 'citas'), ...)`) ocurre en el navegador del paciente a partir de `sessionStorage`, y las reglas de Firestore permiten escritura directa desde el cliente. Un usuario malintencionado podría inyectar documentos en `citas` desde la consola del navegador sin pagar.

### 16.3. [MEDIO] Limitaciones del Rate Limiter y CORS en `ser-y-hacer-admin-api`
- **[CONFIRMADO]** En [`SYH_Panel_Auth_Middleware::authenticate`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Auth/class-panel-auth-middleware.php#L37-L48), el `SYH_Rate_Limiter::check` usa `$_SERVER['REMOTE_ADDR']` antes de verificar el token. Si WordPress está detrás de un proxy inverso (Cloudflare/Nginx) o cuando el Backend Orquestador de Centro Ser y Hacer haga llamadas server-to-server desde una única IP, todas las peticiones compartirán el mismo contador (`rate_limit_per_minute = 120`).
- **Recomendación:** Aplicar el rate limit por `firebase_uid` (o eximir/ampliar el umbral para la cuenta de servicio del Backend Orquestador autenticada).

### 16.4. [MEDIO] Protección de Datos Personales de Pacientes (PII / Datos Clínicos)
- **[PROPUESTA]** WordPress (`Espacio Ser y Hacer`) es el sistema de gestión inmobiliaria/física de boxes y **no debe almacenar datos clínicos ni diagnósticos de los pacientes de Centro Ser y Hacer**.
- En `wp_syh_internal_booking_meta`, una reserva generada por una consulta presencial de Centro Ser y Hacer debe asociarse al `owner_user_id` del **psicólogo** (`wp_user_id`), guardando únicamente el `external_cita_id` (ID opaco de Firestore) y una etiqueta genérica (`"Consulta Centro Ser y Hacer"`), manteniendo el nombre, RUT, teléfono y motivo de consulta del paciente exclusivamente en Firebase/Centro Ser y Hacer bajo control de acceso estricto.

---

## 17. Plan de Implementación por Prioridades y Archivos Concretos a Modificar

### 17.1. Plan de Implementación por Fases

| Fase | Prioridad | Objetivo | Tareas Clave |
| :--- | :---: | :--- | :--- |
| **Fase 0: Nivelación y Hardening** | **P0 (Inmediata)** | Homologar versión del plugin y cerrar brechas de seguridad. | 1. Actualizar `ser-y-hacer-admin-api` a `v1.6.6` en TEST y PROD.<br>2. Limpiar el código muerto tras `return` en `SYH_Mobile_Data_Service`.<br>3. Restringir los endpoints públicos `__return_true` de escritura en `telegram-notification`. |
| **Fase 1: Extensión de `ser-y-hacer-admin-api` (`v1.7.0`)** | **P1 (Alta)** | Preparar WordPress para recibir reservas automatizadas desde el Orquestador de Centro. | 1. Extender `wp_syh_internal_booking_meta` con `external_source`, `external_reference_id` (`citaId`) y `booking_origin`.<br>2. Ajustar `form_availability()` para validar ocupación por `event_id` global y expirar `in_cart` vencidos.<br>3. Hacer `confirm()` idempotente.<br>4. Crear endpoint/servicio de auto-asignación de box (`create_auto_hold`) y reubicación de box (`PATCH /admin/bookings/{id}/box`). |
| **Fase 2: Backend Orquestador de Centro Ser y Hacer** | **P1 (Alta)** | Mover pagos, Zoom y coordinación Firestore ↔ WordPress al servidor. | 1. Extender el backend Node.js (`api.espacioseryhacer.com` o servicio dedicado) con Firebase Admin SDK.<br>2. Crear endpoints `/api/centro/disponibilidad`, `/api/centro/reservas/iniciar`, `/api/centro/pagos/confirmar` y `/api/centro/reservas/cancelar`.<br>3. Vincular `wpUserId` en los documentos `users/{psicologoId}` de Firestore. |
| **Fase 3: Refactor de Frontend `F:\WEBCENTROSERYHACER`** | **P2 (Media)** | Conectar la UI de pacientes al nuevo Orquestador sin exponer secretos. | 1. Eliminar secretos de Zoom/EmailJS de `Reservar.jsx`.<br>2. Consumir disponibilidad cruzada desde el Orquestador cuando `modalidad === 'Presencial'`.<br>3. Reemplazar la escritura en cliente de `PagoResultado.jsx` por lectura del estado confirmado en servidor. |

### 17.2. Archivos y Funciones Concretas que Habría que Modificar

#### A. En el plugin WordPress `ser-y-hacer-admin-api`
1. [`includes/Database/class-schema.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Database/class-schema.php) — **`SYH_Schema::install()`**:
   - Incrementar `SYH_Schema::VERSION` a `'1.7.0'`.
   - Añadir a la tabla `{$wpdb->prefix}syh_internal_booking_meta` las columnas:
     - `booking_origin varchar(32) NOT NULL DEFAULT 'panel_socio'`
     - `external_reference_id varchar(128) NULL` (con índice `KEY external_reference_id (external_reference_id)`)
2. [`includes/Services/class-internal-booking-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-internal-booking-service.php):
   - **`SYH_Internal_Booking_Service::form_availability()` (líneas 494–530):** Contabilizar reservas activas por `event_id`, `event_start` y `event_end` (sin depender de que reservas legacy tengan `form_id` poblado) y excluir filas `state = 'in_cart'` con `expiration_date < NOW()`.
   - **`SYH_Internal_Booking_Service::create_hold()` (líneas 26–234):** Aceptar parámetros opcionales `booking_origin` (`'centro_paciente'`), `external_reference_id` (`citaId` de Firestore) y `pricing_mode` (para permitir tarifa \$0 si el costo del box está incluido en la comisión del Centro).
   - **`SYH_Internal_Booking_Service::confirm()` (líneas 236–320):** Hacer la operación **idempotente** (si `series->state === 'confirmed'`, retornar `200 OK` con el estado actual en vez de error `409`).
   - **Nuevo método `SYH_Internal_Booking_Service::create_auto_hold(WP_REST_Request $request)`:** Recibir `(date, start, end, owner_user_id, preferred_box_keys, allowed_box_keys, external_reference_id)` y ejecutar el algoritmo de selección + `GET_LOCK` con fallback automático entre boxes libres.
3. [`includes/Services/class-booking-owner-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-booking-owner-service.php):
   - **Nuevo método `SYH_Booking_Owner_Service::relocate_box(WP_REST_Request $request)`:** Permitir a administración mover una reserva existente a otro `box_key` (`form_id`, `activity_id`, `event_id`) en la misma fecha y hora verificando disponibilidad con `GET_LOCK`.
4. [`includes/Controllers/class-api-controller.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Controllers/class-api-controller.php) — **`SYH_API_Controller::routes()`**:
   - Registrar `POST /app/v1/admin/internal-bookings/auto-hold` y `PATCH /app/v1/admin/bookings/(?P<booking_id>\d+)/box`.
5. [`includes/Services/class-mobile-data-service.php`](file:///F:/APPCENTROSERYHACER/AppAdminCentroSeryHacer/releases/ser-y-hacer-admin-api/ser-y-hacer-admin-api/includes/Services/class-mobile-data-service.php):
   - **`availability()` (líneas 15–31) y `products()` (líneas 45–55):** Eliminar el código inalcanzable posterior a `return $this->native_availability($request);` y `return $this->native_products();`.

#### B. En el plugin WordPress `telegram-notification`
1. [`include/api/api_box_availability.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_box_availability.php) y [`include/api/api_mobile_reservation_order.php`](file:///C:/wamp64/www/wordpresstest.com/wp-content/plugins/telegram-notification/include/api/api_mobile_reservation_order.php):
   - Reemplazar `'permission_callback' => '__return_true'` en los endpoints de escritura (`/box-reserve`, `/mobile-reservation-order`, `/mobile-reservation-cart-lock`, `/mobile-reservation-payment-confirm`, `/cancel-booking`, `/reschedule-booking`) por un middleware de autenticación válido.
   - En `sh_box_reserve_callback`, incluir siempre `form_id` en el `$wpdb->insert` hacia `wp_bookacti_bookings`.

#### C. En el Backend de Pagos / Orquestador (`api.espacioseryhacer.com`) y Frontend `F:\WEBCENTROSERYHACER`
1. [`transbank_api.js`](file:///C:/wamp64/www/api.espacioseryhacer.com/api.espacioseryhacer.com/transbank_api.js) (o nuevo servicio orquestador Node.js):
   - Incorporar `firebase-admin` y un cliente HTTP autenticado hacia `/wp-json/app/v1/` (usando un usuario de servicio vinculado en WordPress con rol `syh_centro_admin`).
   - Implementar la creación de holds antes de `WebpayPlus.Transaction.create` y la confirmación (`POST /holds/{token}/confirm` + actualización de Firestore + creación de sala Zoom) dentro de `/confirmar-transaccion`.
2. [`src/pages/Reservar.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/Reservar.jsx) y [`src/pages/PagoResultado.jsx`](file:///f:/WEBCENTROSERYHACER/src/pages/PagoResultado.jsx):
   - En `Reservar.jsx`: consultar los horarios disponibles a través del endpoint del Orquestador (que intersecta Firestore + WordPress cuando la modalidad es presencial) e iniciar el flujo de reserva/pago llamando al Orquestador.
   - En `PagoResultado.jsx`: eliminar la creación de citas desde `sessionStorage` en el navegador y limitarse a consultar el resultado ya procesado y confirmado por el servidor.
