# Diagnóstico y plan — 11 de noviembre de 2026

## Alcance y arquitectura comprobada

Revisión del código y configuración locales de `F:\WEBCENTROSERYHACER`. Es una SPA React 18/Vite 5, React Router, Tailwind, React Query, Zustand y Firebase/Firestore; no se encontró WordPress ni WooCommerce en este proyecto. No corresponde migrarlo a WordPress sin otra justificación.

Firestore usa la base nombrada `bdcentroseryhacer`. `.env.local` contiene configuración Firebase; no contiene `VITE_API_BASE`. El dominio público y la separación entre pruebas y producción no están acreditados. No se consultaron datos de pacientes ni se invocaron pagos, correos o reservas reales.

Existen directorio, perfiles, calendario, checkout, resultado de pago y confirmación con descarga ICS. El código consulta directamente colecciones de profesionales, reservas, bloqueos, disponibilidad y pacientes. La presencia del código no demuestra que las reglas permitan esas consultas ni que los servicios funcionen.

El proxy de desarrollo apunta a un servicio externo de pagos; el logotipo e imágenes dependen del dominio de Espacio Ser y Hacer. Son referencias existentes: no se modificó ese sitio. No se encontraron backend Node, reglas Firestore, panel profesional/administrativo ni implementación o documentación de boletas en el directorio autorizado.

## Hallazgos priorizados

| Prioridad | Evidencia | Problema e impacto |
|---|---|---|
| Crítico | `src/pages/Reservar.jsx` | Token y clave de pagos incrustados en código entregado al navegador. No se reproducen aquí. Deben trasladarse al servidor; revisar su vigencia y coordinar rotación autorizada. |
| Crítico | `src/pages/PagoResultado.jsx` | El navegador interpreta `status=APROBADO` o `mock=1` como autorización para crear reserva. No hay verificación del pago en este cliente; debe comprobarse y exigirse en servidor. |
| Crítico | `src/pages/ResumenReserva.jsx` | Guarda contraseña sin cifrar en `localStorage` y anuncia cuenta registrada sin integrar autenticación. |
| Alto | `src/lib/api.js` | Errores reales activan fallbacks; `mock` se referencia sin definición, causando fallos de ejecución. Pago y Zoom también tienen respuestas simuladas de éxito. Una agenda vacía puede activar el fallback. |
| Alto | `src/lib/api.js`, `src/pages/Reservar.jsx` | Disponibilidad basada en lectura de documentos completos de reservas; búsqueda de pacientes por correo desde cliente. Exposición efectiva pendiente de revisar reglas. No hay evidencia local de autorización por recurso, transacciones contra doble reserva ni idempotencia. |
| Alto | `Reservar.jsx`, `store.js`, `SlotPicker.jsx` | Se ofrece la primera modalidad; el calendario no recibe duración del servicio. Cambiar profesional no limpia servicio/hora. El pago comienza antes de crear la reserva y no se observa retención del horario. |
| Alto | `validation.js` | Acepta fechas inválidas/pasadas y precios negativos; falta validación autoritativa de servicio, precio, intervalo y disponibilidad. |
| Alto | `vite.config.js` | Proxy de pagos solo configurado en desarrollo y verificación TLS desactivada. No hay configuración equivalente acreditada para producción. |
| Alto | `src/lib/email.js`, `Confirmacion.jsx` | Guardar un correo localmente se trata como enviado; confirmación afirma envío y reserva confirmada sin comprobar ambos estados. Datos personales persisten en almacenamiento local. |
| Alto | `src/index.css`, `tailwind.config.cjs` | `text-surface` equivale a blanco y se aplica sobre tarjetas blancas. Contraste y legibilidad afectados. |
| Medio | `PsicologoPerfil.jsx` | Calendario duplicado; seleccionar hora no navega ni conserva selección. Formación, experiencia y población atendida no tienen presentación específica. |
| Medio | Directorio y tarjetas | Faltan búsqueda por nombre, filtros por disponibilidad/precio y próxima hora real. Filtros estáticos, sin paginación ni estados de error completos. |
| Medio | Navegación/formularios | Menú oculto en móvil sin reemplazo; varios controles sin etiquetas asociadas. Fuentes oficiales ausentes; faltan comprobaciones visuales y de teclado para WCAG. |
| Medio | Consultas/SEO/build | Lecturas completas de colecciones y reservas sin acotar temporalmente en servidor; disponibilidad reutiliza caché global de 60 s sin refresco al enfocar. Bundle JS 675,76 kB (190,29 kB gzip), rutas sin división. Metadatos genéricos, sin sitemap/canonical local y sin exclusión específica de rutas privadas. |
| Medio | `MiCuenta.jsx`, `Legales.jsx` | Cuenta, cancelación y reprogramación no operativas en interfaz; textos legales mínimos. No hay panel operativo, roles, validación de profesionales ni métricas verificables aquí. |
| Bajo | Repositorio/README | `node_modules` y `.env.local` versionados; README no coincide completamente con implementación. Importaciones y flujo de confirmación duplicados; favicon referenciado no encontrado. |

## Plan concreto propuesto

1. **Preparación y seguridad:** conservar cambios previos y crear punto de reversión antes de editar; identificar entorno de pruebas y contrato del backend. Deshabilitar falsos éxitos y captura de contraseñas sin Auth; separar explícitamente simulación y operación real. Corregir legibilidad y estados de error. No cambiar credenciales sin autorización.
2. **UX/UI local:** mantener React, Firebase y componentes reutilizables. Navegación móvil, filtros, tarjetas y perfiles con marca oficial; calendario único con selección conservada, duración/modalidad correctas y limpieza de estado al cambiar profesional. Checkout corto con resumen y confirmación basada en estado verificado. PP Hatton requiere archivo/licencia disponible; conservar logotipo existente hasta verificar activo oficial.
3. **Integraciones verificadas:** servidor como autoridad de precio, agenda, pagos y permisos. Retención de horario con expiración, confirmación transaccional e idempotente, conciliación de pagos, notificaciones con reintentos y acceso seguro a reservas. Reutilizar backend existente después de inspeccionarlo; no inventar endpoints.
4. **DTE y operación:** integrar únicamente el contrato real de boletas. Relacionar documento/reserva/pago, impedir duplicados, mostrar estados reales y enlace PDF autorizado. Resolver pagos parciales, cancelaciones y correcciones según capacidad del backend. Panel y roles sobre datos confirmados; optimizar consultas, imágenes, caché y SEO.

Como referencia de navegación se revisó [RedSalud](https://www.redsalud.cl/): buscador destacado, acceso a profesionales y llamada a reservar. No se recorrió una reserva real ni se copiaron recursos.

Para tributación se consultaron [requisitos de exención del SII](https://www.sii.cl/preguntas_frecuentes/iva_serv_profesionales/001_400_8305.htm) y [orientación sobre actividades de salud](https://www.sii.cl/preguntas_frecuentes/rut_inicio_actividades/001_105_8702.htm). La exención y documento aplicable requieren verificar emisor, categoría tributaria y prestación; el RUT del código de pagos no acredita al emisor de DTE. No se comprobó soporte DTE 41. Emisión real debe permanecer deshabilitada hasta pruebas y autorización expresa.

## Verificación realizada y límites

- `npm run build`: correcto; generó `dist/`. Avisos de tamaño, datos de navegadores antiguos e importación dinámica sin división efectiva.
- Prueba local con Node y datos ficticios: reproducida aceptación incorrecta de fecha pasada, fecha inválida y precio negativo.
- Importación directa de `store.js` en Node: no ejecutable sin resolver sus imports propios de Vite; no se considera fallo del build.
- Inspección estática de rutas, consultas, estado, configuración, pagos, notificaciones, estilos y componentes. Sin suite de pruebas de aplicación definida.
- No se midieron Core Web Vitals ni se hizo QA visual/móvil, prueba de concurrencia, reglas de acceso, callbacks o integración real: faltan entorno aislado y servicios verificables. No se certifica operación de extremo a extremo.

## Estado y autorización

Solo se añadió este diagnóstico y se generó el build local; no se modificó código de aplicación, secretos, producción, datos ni backend compartido. Se preservaron la modificación previa de Vite y `.gitignore` sin versionar.

La instrucción del encargo exige presentar diagnóstico y luego ejecutar las mejoras aprobadas. Pendiente aprobar los pasos 1–2 locales y facilitar la ubicación autorizada del backend de reservas/pagos/boletas, reglas Firebase y entorno de pruebas. Modificar el backend compartido, rotar credenciales o habilitar emisión real requiere autorización específica. Con el material actual, la auditoría de infraestructura y operaciones reales permanece pendiente.
