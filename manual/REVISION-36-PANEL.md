# Hospedajes, reservas y pagos directos

Revisión del 14 de diciembre de 2026 para [#36](https://github.com/medinacaj/descubriendo-vzla/issues/36) sobre [#57](https://github.com/medinacaj/descubriendo-vzla/pull/57), base de trabajo `a834b85`. Ensayo local con Node 24, PHP 8.2 en WebAssembly, SQLite desechable y Chromium 158. Las cuentas, reservas y movimientos fueron ficticios.

| ID | Requisito | Estado inicial | Componente | Acción | Prueba local | Estado final | Riesgo pendiente |
|---|---|---|---|---|---|---|---|
| P1.1 | Identidad y procedencia | Parcial | panel/catalog.py | Cruzar el catálogo con las páginas generadas | Coinciden 313 identificadores, nombres, categorías y territorios. Se comprobó la inclusión de las fuentes del catálogo | Parcial | Revalidar derechos y vigencia externa. Quedan 200 fichas sin fotografía del lugar |
| P1.2 | Borradores y gestión | Confirmado existente | panel/test.mjs | Publicar, retirar, restaurar y consultar con perfiles distintos | El borrador no apareció en cambios públicos. El gestor solo recibió su ficha y el editor no pudo publicarla | Verificado | Revisar cuentas y permisos del servidor por separado |
| R1 | Capacidad y precio | Ausente al confirmar | admin/stays.php | Comprobar de nuevo la oferta en la transacción | Antes se confirmó para dos con cupo de uno. Ahora tanto cupo insuficiente como cambio de tarifa devuelven 409. Restaurar condiciones permite confirmar. Probados los rótulos de una y dos noches y de un huésped | Verificado | Los demás canales de venta requieren conciliación |
| R2 | Abonos y devoluciones | Parcial | panel/integration.py y panel/test.mjs | Probar dos sesiones y límites del saldo | Tarifa de 35,25 USD, abono de 15 y saldo de 20,25. Rechazo de referencia repetida, exceso, abono tras cancelar y devolución superior al neto | Verificado | El gestor verifica externamente cada movimiento |
| R3 | Mantenimiento | Implementado sin verificar en CLI | panel/maintenance-test.mjs | Ejecutar el mismo trabajo dos veces | Vencimiento, depuración a los 91 días, conservación de opinión aprobada sin contacto y dos movimientos. Un recordatorio de saldo en ambas pasadas | Verificado | Probar PHP nativo y retención de copias. Sin cron instalado |
| P2.1 | Navegación y accesibilidad | Parcial | scripts/test-pages.mjs y scripts/audit-accessibility.mjs | Probar Pages local entre 320 y 1920 px | Seis anchos y once vistas con axe a 390 px sin hallazgos automáticos | Parcial | Falta evaluación manual y de tecnologías de apoyo. Este análisis de axe no cubre el panel |
| P2.2 | Publicación | Parcial | scripts/stage-hosting.mjs | Generar distribución local | 713 archivos públicos y 346 páginas indexables antes de superponer el panel | Parcial | Comprobar caché, rutas y versión en alojamiento aislado |

## Reproducción y alcance

Seguir [la preparación del panel](../panel/README.md) y ejecutar `bash panel/verify.sh work/hosting`. Pasaron la integración local HTTPS con dos sesiones, la edición y la demo móvil. El navegador del ensayo del panel bloqueó el service worker. No se activaron reservas ni se hicieron envíos en el alojamiento.

En la aplicación principal pasaron instalación limpia, control editorial con aviso de seis noticias archivadas, tipos, compilación de Next, 102 pruebas de Vitest sin integración, pruebas de Pages y axe. No se ejecutaron integración PostgreSQL/PostGIS ni E2E de Next en este entorno sin servidor configurado. Quedan pendientes las métricas de campo y la revisión externa de las fuentes. La auditoría permanece abierta.
