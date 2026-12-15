# Cómo retomar el proyecto

**14 de diciembre de 2026.** #59 ya está integrado. La página de aportes de PulsoVE seguía en modo borrador. Antes de instalar, contrastar una copia privada del servidor con la distribución original según [Hosting](HOSTING.md). Verificar después los nueve archivos y la entrega privada con autorización. Mantener #57 separado.

1. Confirmar el ID de repositorio 1445188413, el SHA de main, las ramas, los PR abiertos y los resultados de Actions. Revisar el estado local antes de integrar cambios.
2. Leer [memoria](MEMORIA_OPERATIVA.md), [decisiones](DECISIONES.md), [reglas](../AGENTS.md) y [operación de Pages](GITHUB-PAGES.md).
3. Revisar los pendientes de la [auditoría #36](https://github.com/medinacaj/descubriendo-vzla/issues/36). Contrastar la versión pública con el artefacto del SHA publicado. Verificar por separado redirecciones, fuentes y vigencia.
4. Probar con cuentas y bases desechables. Consultar el [README](../README.md) antes de ejecutar pruebas editoriales.

**Prioridad para PulsoVE.** El cambio de portada del [PR #58](https://github.com/medinacaj/descubriendo-vzla/pull/58) se publicó en Pages en `69e8878`. Para la instalación independiente consultar [Hosting](HOSTING.md) y [Aportes](APORTES.md). La actualización de la bandeja en `publicacion/pulsove-aportes` corresponde a la primera versión. Verificar el panel del servidor antes de actualizarlo y preservar la cuenta, los datos y las extensiones. Registrar la fecha, la revisión y las pruebas reales. No instalar la distribución de Incotic ni publicar las reservas del borrador comercial con esta actualización.

## Antecedentes históricos

La [instrucción de noviembre](history/CONTINUIDAD_NUEVA_SESION-2026-11-26.md) corresponde a una sesión anterior.

Para la entrega de diciembre, revisar la rama `entrega/catalogo-y-continuidad` basada en `15c9659`. Verificar en la web que la búsqueda del museo devuelve una ficha y que su enlace anterior lleva a la ficha canónica. Seguir la [guía de publicación](PUBLICACION.md) para la URL anterior, los permisos y las comprobaciones externas.

Para los aportes, la corrección sobre `d635468` mantiene el destinatario privado. Comprobar el código generado, la caché actualizada y la ausencia de direcciones en el formulario. No activar envíos hasta verificar el canal privado.

Para continuar la rama `mejora/canal-privado-aportes`, basada en `e60bee1`, comprobar en GitHub su integración y leer [Aportes](APORTES.md). Verificar la URL pública y los permisos del proveedor antes de activar `responseUrl`. La simulación del enlace no confirma entrega de avisos.

**Registro anterior a la confirmación de PulsoVE.** El texto que sigue conserva el identificador de la primera distribución estática. El procedimiento vigente está en [Hosting](HOSTING.md).

Comprobar la integración de `mejora/portada-sin-destinos-repetidos` sobre `0d7068c` del [PR #56](https://github.com/medinacaj/descubriendo-vzla/pull/56). Verificar que las seis fichas siguen en Explorar y en sus estados y que la sección ya no aparece en la portada. Para Namecheap, comprobar la vigencia del ZIP de `publicacion/namecheap` con la portada simplificada (`81625dc`). Seguir la [guía de instalación y verificación](HOSTING.md) cuando se disponga de acceso autorizado al alojamiento. Verificar la raíz exclusiva del subdominio antes de copiar archivos. Registrar la revisión realmente instalada, la respuesta HTTPS y las pruebas de navegación. Comprobar los aportes por separado.

## PulsoVE · 14 de diciembre de 2026 · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

Consultar [las instrucciones del panel](../panel/README.md) antes de publicar. Conservar la base privada y la extensión cuando se regenere la guía. Confirmar la activación del propietario, los permisos y el formulario de propuestas. No exponer códigos de acceso. Las siguientes mejoras comerciales deben distinguir solicitudes, acuerdos y dinero recibido. El panel no sustituye al generador de las 313 fichas base.

### Ampliación del catálogo en cPanel

Para retomar la ampliación del [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57), revisar [panel/README.md](../panel/README.md). Base principal 69e8878 y trabajo anterior 968eadb. La cuenta original se activó posteriormente. La ampliación del catálogo aún requiere validación en alojamiento aislado, revisión de permisos, retención, caché, regeneración de rutas y capacidad. No se desplegó ni se fusionó.

### Reservas y pago directo · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

La revisión amplía 4a54541. Seguir [las instrucciones de operación](../panel/README.md), comprobar los resultados de Actions, probar el alojamiento en una cuenta aislada con datos sintéticos y comprobar la ejecución CLI antes de activar cron. Pendientes la revisión de retención y la conciliación del inventario externo. No fusionar ni instalar sin decisión del propietario.

### Revisión del panel · 14 de diciembre de 2026

Revisar [las pruebas del panel](REVISION-36-PANEL.md) y Actions en #57. La prueba CLI local ya pasó dos veces. Siguen pendientes la prueba en alojamiento aislado, inventario externo y revisión de copias. Antes de integrar, conciliar la documentación con main (`15e79bf` al consultar), la bandeja de #59 y las comprobaciones de #60. No instalar la versión comercial sobre un panel sin identificar.

### Retratos de PulsoVE · 15 de diciembre de 2026

Tras generar el paquete del panel, ejecutar `python3 panel/retratos.py work/panel.zip /ruta/privada/fotos.zip work/retratos.zip`. El segundo argumento es el archivo de referencia aprobado, fuera del sitio y del repositorio. Aplicar la actualización sobre la misma versión del panel. Conservar copia de la portada y de `sw.js` fuera de la carpeta pública. Instalar primero recursos y después portada y caché. Verificar en `/#creadores` las diez fotos y las dos ilustraciones. Si cambia una imagen, revisar el permiso antes de actualizar la huella.
