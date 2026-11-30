# Implementación local — dos modelos de reservas

Se preparó `wordpress/ser-y-hacer-admin-api` versión 1.7.0 a partir de la copia 1.6.6 del repositorio administrativo. La web usa ahora prerreserva, checkout WooCommerce y confirmación consultada al servidor.

**Preservación:** los archivos de fórmulas de arriendo, cuentas corrientes y monitor de cancelaciones conservan exactamente su contenido original. No se modificaron bases de datos, saldos ni configuración financiera real. La extracción del motor físico conserva sus reglas y claves de concurrencia; las consultas se registran en una tabla separada.

**Verificado:** 38 pruebas Node del panel original, 6 pruebas Node nuevas, 5 suites PHP y sintaxis PHP 7.4. Compilación Vite correcta. Las pruebas nuevas cubren creación, reintentos, pago confirmado/no confirmado, vencimiento, monto/moneda distintos, reversión de escritura, liberación, separación de deuda, agenda y firma del adaptador. Son pruebas locales con dobles de WordPress/WooCommerce/DB.

**No completado en entorno real:** instalación y configuración en staging, mapeo de productos/profesionales, conexión del adaptador de agenda, pasarela del Centro y prueba de pago/confirmación con concurrencia MySQL real. No se localizaron reglas de comisión de consultas: comisión y monto profesional quedan pendientes de configuración; no se inventaron importes ni se habilitaron pagos automáticos.

Configuración y límites: [BOOKING-MODELS.md](wordpress/ser-y-hacer-admin-api/BOOKING-MODELS.md). Pruebas reproducibles: `powershell -ExecutionPolicy Bypass -File scripts/test-booking-models.ps1`. El código original del panel y sus releases permanecen intactos; el nuevo plugin se entrega en este repositorio y en ZIP.
