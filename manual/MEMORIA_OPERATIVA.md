# Memoria operativa · 20 de diciembre de 2026

**20 de diciembre de 2026 · [Ajuste móvil](https://github.com/medinacaj/descubriendo-vzla/pulls?q=is%3Apr+head%3Amejora%2Fencuadre-20261220)** · Base 483816b. Se verificaron 322 archivos. En Chrome persistía el recorte móvil, reproducido después con estilos prioritarios. Se probaron 24 combinaciones en Chromium aislado. Confirmar el resultado en el dominio.

**20 de diciembre de 2026 · [Lectura, pruebas y PR](LECTURA.md)** · Base dffe98e. Navegación, copia y menú probados en entorno aislado. Comprobar el estado de producción por separado.

**20 de diciembre de 2026 · [Conversión, pruebas y PR](CONVERSION.md)** · Base 203807e. Guía con selección de modalidad, resumen y reporte privado. Pruebas en entorno aislado.

**20 de diciembre de 2026 · [Visibilidad, PR y pruebas](VISIBILIDAD.md)** · Base 95252aa. Pruebas en copia aislada de 323 archivos, 313 fichas, anuncios y PDF. Pendientes CI y comprobación de producción al redactar.

**20 de diciembre de 2026 · Atlas y seguimiento.** Base `7ec4ce9`, [PR #71 integrado](https://github.com/medinacaj/descubriendo-vzla/pull/71). El módulo de [Atlas y seguimiento](COMERCIO.md) pasó el panel genérico y la instalación con aportes en copias aisladas. Ensayo de instalación y reversión de 12 archivos. Pendiente comprobar el servidor.

### Publicidad por transferencia · 20 de diciembre de 2026

Base `63ccc4f`. [Glosario de pruebas y entrega](COMERCIO.md). Pasaron el ensayo de reversión, el panel de 313 fichas y el recorrido de publicidad con dos sesiones, tanto en el panel genérico como en la copia con aportes. Pendientes instalación en PulsoVE y configuración comercial autorizada.

### Acceso para anunciantes · 20 de diciembre de 2026

Base `d5295c9`, [PR #68](https://github.com/medinacaj/descubriendo-vzla/pull/68). Ver [matriz de la auditoría](AUDITORIA-36-2026-12-20.md). La guía dirige al formulario comercial desde la portada y el Atlas. Se comprobaron el filtrado y la recepción en una copia temporal. Revisar el despliegue de PulsoVE por separado.

### Calendario, portada y clasificación · 16 de diciembre de 2026

Base `17f1057` del [PR #66](https://github.com/medinacaj/descubriendo-vzla/pull/66), verificada en Pages y PulsoVE. La actualización en `mejora/calendario-tipos-20261216` retira las escapadas, simplifica el acceso al catálogo, añade el crédito de creación y compacta las noticias de archivo. Sin alterar fechas, fuentes ni permisos. El calendario calcula fechas tradicionales en Venezuela. En el panel se almacena una lista de tipos de hospedaje por edición sin migraciones.

Pruebas locales de portada entre 320 y 1920 px, fechas de 2027 a 2028 y cambios de día en Caracas. En PHP 8.2 y SQLite desechable se publicó una ficha sintética como posada y hotel, apareció una sola vez en el total y en ambos filtros, se abrió de nuevo y se reclasificó como Otro. Doce vistas sin hallazgos automáticos de axe. Los seis artículos siguen en archivo y requieren revisión editorial para renovar su vigencia. Consultar Actions para el resto de pruebas.

### Hospedajes y solicitudes comerciales · 16 de diciembre de 2026

Base `7ae5ec6` del [PR #65](https://github.com/medinacaj/descubriendo-vzla/pull/65), ya verificado en Pages y en PulsoVE, incluidas las ocho huellas de la actualización anterior. En `mejora/hospedajes-destacados-20261216` la sección `#hospedajes` reúne 25 fichas de 11 territorios. Ofrece búsqueda por nombre y localidad, filtro por tipo y territorio, guardado y conexión desde una ficha del Atlas. La ilustración genérica se identifica como tal cuando falta una fotografía del establecimiento. Las ediciones públicas del panel tienen prioridad sobre las tarjetas iniciales.

Comprobación local con Chromium entre 320 y 1920 px, 12 vistas de axe sin incidencias, compilación del panel y prueba en PHP 8.2 con SQLite desechable. Se comprobó la solicitud con consentimiento y su llegada al administrador, la aparición de un patrocinio identificado, un clic agregado y la retirada. La prueba utilizó datos ficticios sin enviar mensajes. La compilación de Next, la validación de tipos y las pruebas con PostgreSQL corresponden a Actions. Verificar la integración y el despliegue en cada destino por separado. Consultar [Hospedajes](ATLAS.md#hospedajes).

### Portada de viaje · 16 de diciembre de 2026

Base `b39f3de` de [#64](https://github.com/medinacaj/descubriendo-vzla/pull/64). La entrega anterior con #63 y #64 se verificó en Pages y PulsoVE. En esta última instalación se contrastaron las huellas de los nueve archivos de la actualización anterior. La rama `mejora/guia-de-viaje-20261216` retira el carrusel, integra el buscador, los destacados, cuatro planes, el filtro de hospedaje y un calendario con fuentes. Conserva Mi viaje y el tratamiento propio de imágenes de cada instalación. Las ediciones anteriores del panel siguen en su almacén. El editor omite campos que ya no aparecen.

Pruebas locales de esta revisión con Chromium en seis anchuras de 320 a 1920 px para Pages y hosting. Navegación sin conexión del hosting y auditoría axe de 12 vistas sin hallazgos. Simulación HTTPS con PHP 8.2 aislado en cinco anchuras, las diez imágenes autorizadas, apertura del editor de textos, ubicación simulada de Caracas, fuera del país y permiso denegado. Alternativas sin JavaScript y con el Atlas bloqueado. Compilación del paquete del panel con una sola invitación comercial. La compilación Next, los tipos y las pruebas con BD quedan en la CI aislada de GitHub. La publicación se debe acreditar por separado.

### Portada con Atlas · 16 de diciembre de 2026

Base `5660303`, con [#63](https://github.com/medinacaj/descubriendo-vzla/pull/63) integrado. La rama `mejora/atlas-portada-20261216` convierte el Atlas en el primer bloque del inicio y conserva una sola barra para las experiencias. Los 313 lugares y los 25 territorios proceden del catálogo existente. El carrusel fotográfico sigue debajo, junto con las secciones editoriales.

Se verificaron el inventario público, las rutas adaptadas a la raíz, la auditoría automatizada de 12 vistas y la navegación local en Chromium. Se probó también una copia local con los complementos de PulsoVE y PHP aislado en cinco anchos de 320 a 1440 px. Se comprobó el acceso alternativo sin JavaScript y ante un fallo del mapa. Consultar la validación remota para el resto de motores, la compilación Next y las pruebas de base de datos. La instalación de PulsoVE sigue siendo independiente de Pages.

### Administración de PulsoVE · 16 de diciembre de 2026

Sobre `3bd0287` (atlas integrado en #62), la rama `mejora/admin-claro-20261216` unifica la navegación, el acceso y las vistas privadas del panel PHP. La interfaz observada en PulsoVE incluía catálogo, reservas y aportes. El paquete de actualización recompone los enlaces de la bandeja y cambia solo cinco archivos.

En un entorno local desechable pasaron `panel/verify.sh` con Chromium y PHP 8.2 en WebAssembly, las pruebas de administración, edición y gestión de hospedajes, y el control de sintaxis de los dos scripts. Se comprobó el ajuste de la interfaz a anchos entre 320 y 1300 píxeles. La integración local con aportes pasó la prueba de recepción, privacidad por perfil, reintento, revisión, reapertura y borrado. Se adaptó el paso que abre Equipo en la prueba temporal. Se verificaron los cinco archivos antes y después con referencias locales. Sin ejecución local de la suite Next/PostGIS en esta revisión. El ensayo no acredita la instalación en el alojamiento.

### Verificación de PulsoVE · 14 de diciembre de 2026

El [PR #59](https://github.com/medinacaj/descubriendo-vzla/pull/59) se integró en main en `15e79bf`. La página pública /contribuir/ todavía mostró el envío desactivado y la opción de copiar. No se enviaron datos. En `mejora/comprobar-aportes-pulsove` pasaron siete pruebas de Python y la comparación de los nueve archivos de `739bdd0`. Se comprobó la sintaxis de ambos scripts JS y se reprodujo admin/index.php con el controlador inicial. Sin acceso al sistema de archivos del servidor ni despliegue. No se ejecutaron las suites de Node, PHP, PostgreSQL ni Pages en esta revisión del comprobador.

La guía [Venezuela en el Mapa](https://medinacaj.github.io/descubriendo-vzla/) se genera desde `content/places.json`. El repositorio oficial es [medinacaj/descubriendo-vzla](https://github.com/medinacaj/descubriendo-vzla), ID 1445188413. La aplicación Next/PostGIS y el sitio estático comparten los identificadores públicos. El panel de administración requiere servidor y base de datos.

### PulsoVE y bandeja privada · 14 de diciembre

El [PR #58](https://github.com/medinacaj/descubriendo-vzla/pull/58) quedó integrado y publicado en Pages en `69e8878`. El propietario confirmó `descubriendovenezuela.pulsove.site` y la recepción privada en su panel. Sobre esa base, `mejora/bandeja-pulsove` prepara una [actualización de nueve archivos](HOSTING.md) para la primera versión documentada en `03ec79b`. El ZIP de `publicacion/pulsove-aportes` en `739bdd0` se descargó y coincidió con el paquete local. PHP 8.2 en WebAssembly, SQLite en memoria y Chromium comprobaron la entrega con y sin JavaScript, privacidad por rol, reintento, revisión, reapertura y eliminación. Se probó también la integración local con el borrador del [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57) en `a834b85`, que se mantiene aparte.

Pasaron la instalación limpia, generación de 313 fichas y 346 páginas indexables, tipos y 102 pruebas locales sin integración de PostgreSQL. El control editorial mantiene el aviso de revisión de seis noticias archivadas. La prueba de caché se ejecutó por separado en un servidor local. El entorno bloqueó el acceso al dominio de PulsoVE. La instalación, la compatibilidad con la versión exacta del servidor y la entrega real siguen sin verificar.

### Historial de la guía estática

El [PR #52](https://github.com/medinacaj/descubriendo-vzla/pull/52) reunió #46–51. La [validación](https://github.com/medinacaj/descubriendo-vzla/actions/runs/48910909564) incluyó Firefox y WebKit. La portada pública coincidió con la generada tras publicar `15c9659` en `main`. La API indicaba Pages desde `main/docs`. La [revisión local](REVISION-36.md) refleja el estado anterior a esa publicación.

La dirección antigua de Pages devuelve 404. No reutilizar el nombre antiguo del repositorio, porque GitHub aún redirige sus enlaces Git. La creación del sitio de usuario independiente necesita permisos adicionales. Se mantiene pendiente la [auditoría #36](https://github.com/medinacaj/descubriendo-vzla/issues/36).

El respaldo del [PR #40](https://github.com/medinacaj/descubriendo-vzla/pull/40) se conserva en el [archivo del 26 de noviembre](history/MEMORIA_OPERATIVA-2026-11-26.md). Para las limitaciones de esa sesión se puede consultar el [README histórico](history/README-continuidad-2026-11-26.md).

En la rama `entrega/catalogo-y-continuidad`, sobre `15c9659`, se incorporan los antecedentes de #22, #40 y #42. Se unifica la ficha del Museo de los Niños con conservación de fuentes, identificadores anteriores y favoritos. Hay 313 fichas, 113 con fotografía. La nueva prueba comprueba las 346 URLs indexables. Se verificaron localmente la actualización de una base aislada con ambos registros previos, la importación repetida, las rutas del museo y diez vistas con axe. Consultar el [estado de publicación y permisos](PUBLICACION.md) y confirmar en Actions la revisión desplegada.

El [PR #53](https://github.com/medinacaj/descubriendo-vzla/pull/53) se integró en `7b75ae8` y [se publicó correctamente](https://github.com/medinacaj/descubriendo-vzla/actions/runs/48984216315). El [PR #54](https://github.com/medinacaj/descubriendo-vzla/pull/54) se integró en `d635468`. A petición del propietario se retira el destinatario de la web y del árbol actual. La vista de aportes solo prepara y copia borradores, sin envíos. Los commits previos y las copias externas pueden conservar datos antiguos.

El 13 de diciembre, sobre la corrección publicada en `e60bee1`, la rama `mejora/canal-privado-aportes` prepara un enlace de respuesta para Google Forms u OpnForm. Se probaron localmente ambos proveedores con destinos simulados en cuatro anchos, con y sin JavaScript. Con `responseUrl` en `null` el contenido público permanece idéntico. El envío y la recepción de avisos siguen pendientes de un formulario real bajo control del equipo.

El [PR #55](https://github.com/medinacaj/descubriendo-vzla/pull/55) se integró en `1a450a2`. Sobre esa base se preparó el [paquete para Namecheap](HOSTING.md) en `despliegue/hosting-propio`. El ZIP de `publicacion/namecheap` en `730d53a` se descargó y extrajo con los 713 archivos idénticos a la salida local. Se validaron las 346 páginas indexables, los tipos, 102 pruebas sin integración de base de datos, seis anchos en Chromium y once vistas con axe sin hallazgos automáticos. Se probaron el mapa, la búsqueda y los favoritos sin conexión. La revisión editorial mantiene seis noticias en archivo a la espera de actualización documental.

Al 14 de diciembre, la red del entorno impidió acceder al panel y al subdominio. No se ha comprobado el DNS, el certificado ni la publicación en Namecheap. La guía de Pages sigue independiente. No se ha activado el envío de aportes.

Sobre `0d7068c` del [PR #56](https://github.com/medinacaj/descubriendo-vzla/pull/56), la rama `mejora/portada-sin-destinos-repetidos` retira seis tarjetas de la portada. Río Caribe, Carúpano, Güiria, Boconó, La Vela de Coro y Cabo San Román conservan sus fichas y sus enlaces en Explorar y en Sucre, Trujillo y Falcón. El HTML de inicio pasa de 85 252 a 74 048 bytes. Se comprobaron los enlaces de las 313 fichas, TypeScript y 102 pruebas locales sin integración de base de datos. En las dos distribuciones solo cambian la portada y la versión de caché.

## PulsoVE · 14 de diciembre de 2026 · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

Sobre la base 0d7068c se instaló la distribución adaptada a https://descubriendovenezuela.pulsove.site/ y la extensión de [administración y campañas](../panel/README.md). El destino real sustituye al previsto bajo incotic.com. Se verificaron HTTPS, portada, Coro, directorio y activación privada. En local pasaron las pruebas específicas con PHP 8.2, SQLite y jsdom. Pendiente crear la cuenta administradora y comprobar el flujo real. No se activaron pagos ni aportes ciudadanos.

### Ampliación del catálogo en cPanel

El [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57) actualiza 968eadb sobre main 69e8878. Se contrastaron los 313 registros con el catálogo de main. Se ensayó la distribución local de PulsoVE con PHP 8.2 en WASM, SQLite desechable, jsdom y Chromium. Pasaron las pruebas del panel, galería WebP, portada, habitaciones, permisos, borradores, historial, solicitudes, opiniones y búsqueda. El filtro sin fotografía incluye 195 pendientes y 5 con mapa. No se ejecutaron npm ci, editorial:check, build:pages, typecheck, build, npm test, test:pages ni test:e2e de la aplicación completa. Falta validar la generación desde un checkout actualizado, el alojamiento aislado y la caché. Sin despliegue de esta ampliación.

### Reservas y pago directo · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

Sobre 4a54541 se añadieron unidades, solicitudes, confirmaciones y cancelaciones, consulta privada, pagos manuales, vencimientos, recordatorios, sugerencia de categoría e itinerarios. Se verificó la [validación remota de la base](https://github.com/medinacaj/descubriendo-vzla/actions/runs/49258704745). Las pruebas locales de la ampliación pasaron con PHP 8.2 WASM, SQLite de prueba, jsdom y Chromium, incluidas dos sesiones, solapamiento, saldo y devolución. No se realizaron operaciones en producción.

### Revisión del panel · 14 de diciembre de 2026

El panel de `a834b85` aceptaba dos viajeros tras reducir a uno el cupo de la habitación. Se reprodujo el problema y se verificó la corrección junto con tarifas, pagos y mantenimiento. [Matriz de evidencia de la auditoría #36](REVISION-36-PANEL.md). El directorio público mostró 313 resultados y 25 hospedajes. Esta observación no identifica la versión PHP instalada. Sin instalación ni movimientos de dinero.

## Atlas claro · 15 de diciembre de 2026

Sobre la base `3307a5a`, en la rama `publicacion/atlas-claro-20261215`, la tarea de Pages añade el enlace Atlas en la portada y genera `atlas/` a partir del catálogo validado. Se conserva la ruta `mapa/`. El generador usa las capas de referencia de Natural Earth, el relieve de Basemap y Blue Marble de NASA, con fuentes y licencias incluidas en el panel de información del atlas.

El artefacto de partida de la ejecución 49465056391 coincidió con la reconstrucción local. Pruebas en Chromium de la navegación en Pages, los filtros, el globo, el guardado local y la descarga del viaje. Se verificaron las 113 imágenes del catálogo y las dos opciones de capas base. El sitio de Pages y la instalación de PulsoVE se publican por separado. La instalación de PulsoVE requiere conservar los cambios propios del panel y los retratos. El despliegue no incluye un cambio de cuenta, de servicios o de DNS.

## Versión 2 independiente · 26 de diciembre de 2026

El propietario pidió una versión propia desde cero con las mismas funciones y otras recomendadas. Está en [`v2/`](../v2/README.md), en la rama `aj/project-thread-22ho5a`, sobre main `1fc3698`. No modifica Pages, Next, el panel ni PulsoVE. Lee `content/places.json` y las fotos de `docs/media` sin duplicarlas. Pruebas locales con PHP 8.3 y Chromium sobre bases desechables: 673 comprobaciones de reglas y 233 del recorrido en navegador, incluido axe sin hallazgos automáticos a 1280 y 360 px, sobre el ZIP desempaquetado. No se ha instalado en cPanel ni se han migrado los datos de producción. El 26 de diciembre el propietario prefirió el diseño original: la portada de `v2/` pasó a usar el motor y las texturas de `scripts/atlas/`, y el resto de sus páginas y el panel adoptaron la misma paleta y tipografía. Siguiente acción: instalarla en un subdominio de prueba y decidir si sustituye al sitio actual.

**26 de diciembre de 2026 · Publicación.** `ffe97a8` sustituyó al sitio anterior en el dominio de PulsoVE, sobre LiteSpeed y PHP 8.3. La base anterior no tenía ediciones, solicitudes, anuncios ni reservas. Se conservaron diez retratos en `data/retratos`. Las 349 direcciones del sitemap anterior responden. El propietario confirmó la lista y pidió no conservar copia: los archivos anteriores se borraron del hosting ese día.
