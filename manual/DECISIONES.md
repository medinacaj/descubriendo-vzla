# Decisiones del proyecto

**20 de diciembre de 2026 · [Ajuste móvil](https://github.com/medinacaj/descubriendo-vzla/pulls?q=is%3Apr+head%3Amejora%2Fencuadre-20261220)** · Base 483816b. Limitar la prioridad de tamaño y encuadre al elemento con foto de las fichas hasta 700 px. Se probaron 24 combinaciones en Chromium aislado. Confirmar el resultado en el dominio.

**20 de diciembre de 2026 · [Lectura, pruebas y PR](LECTURA.md)** · Base dffe98e. Adaptar la descarga al ancho de tarjeta y conservar los originales y sus créditos.

**20 de diciembre de 2026 · [Conversión, pruebas y PR](CONVERSION.md)** · Base 203807e. Medir abonos por mes de solicitud, sin contar fichas gratuitas, intercambios o cortesías.

**20 de diciembre de 2026 · [Visibilidad, PR y pruebas](VISIBILIDAD.md)** · Base 95252aa. Conservar las URL. Indexar solo el directorio sin filtros y las fichas comerciales activas. Mantener negociación y conciliación manual.

**20 de diciembre de 2026 · Atlas y seguimiento.** El Atlas usa exclusivamente puntos públicos autorizados y conserva el mapa editorial. Medir clics por canal sin identificar visitantes. Las alertas son internas y los textos se revisan antes de enviarse.

- **20 de diciembre de 2026 · Comercio.** Separar el cobro de publicidad por transferencia de las reservas. Requerir conciliación manual en el banco y una aprobación adicional para publicar. Mantener tarifas y cuentas sin valores iniciales. [Operación y privacidad](COMERCIO.md).

- **20 de diciembre de 2026 · Anuncios.** Usar «Publica tu anuncio» para abrir una solicitud sujeta a revisión. Eliminar controles personales de guardado y planificación. Mantener los destinos, sus identificadores históricos y las preferencias almacenadas sin consultarlas ni borrarlas.

- **16 de diciembre de 2026 · Calendario y fichas.** Conservar la ruta `#agenda` y usar «Calendario» en ambos rótulos. Ordenar por la siguiente fecha de referencia en Caracas. Carnaval toma el lunes y martes previos a Ceniza y Corpus el jueves a los 60 días de Pascua. Son referencias de viaje, sin confirmar programas locales. Conservar la guía familiar en el pie y el acceso a Mi viaje tras retirar las escapadas. Las categorías de un hospedaje son combinables e independientes del nombre y del texto opcional de detalle. Mantener la clasificación de fichas anteriores hasta que el editor las revise.

- **16 de diciembre de 2026 · Hospedajes.** Integrar las posadas dentro de la categoría de alojamiento. El enlace principal lleva a la colección justo después del Atlas. Conservar `/posadas/` para planes familiares. Mostrar las fichas de la guía de manera independiente al inventario publicitario. Solo la administración puede activar campañas y cada una se etiqueta como patrocinada. No ofrecer tarifas ni confirmar reservas desde las tarjetas.

- **16 de diciembre de 2026 · Guía de viaje en la portada.** Retirar el carrusel panorámico y la promoción duplicada del mapa. Conservar los filtros en el Atlas, el enlace a los estados en el pie y los controles de las secciones de noticias y creadores. Las escapadas reutilizan favoritos. Solo solicitar ubicación al confirmarla para comparar localidades, con distancias aproximadas. El peso de una localidad en el mapa o una coordenada de referencia nunca acredita la posición del negocio.

- **16 de diciembre de 2026 · Atlas en la portada.** Integrar la misma página del Atlas en la guía, con una única barra de filtros, antes del carrusel. Mantener el mapa por estados disponible incluso si el Atlas no carga. Reutilizar los datos, las licencias y el almacenamiento de Mi viaje. Las fichas y la vista ampliada ocupan la pantalla sin cambiar la selección. La rueda y el desplazamiento vertical permiten seguir leyendo la portada.

- **16 de diciembre de 2026 · Administración.** Mantener el modo claro y la identidad del atlas en el acceso y las pantallas privadas. Compartir navegación según la función de la cuenta, mantener los permisos en el servidor y conservar los formularios públicos. Preparar por separado la [actualización para PulsoVE con aportes](../panel/README.md), sin regenerar el portal público ni incluir datos de la instalación.

- Fijar el enlace de descarga de aportes a la revisión comprobada. Para cambiarla, revisar los nueve archivos y actualizar las huellas de [comprobar_aportes.py](../pulsove/comprobar_aportes.py) junto con la guía de instalación.

- Conservar fuentes, licencias, paleta, identificadores y enlaces de las fichas. Preservar los datos editoriales independientes y las preferencias locales de los visitantes.
- Publicar en `docs/` exclusivamente la salida pública. Guardar guías e informes en `manual/`. Mantener la comparación binaria con el artefacto de Actions.
- Conservar como archivo la selección del 9 de noviembre hasta poder revisar nuevas fuentes. Las fotos ilustrativas llevan créditos y las de cada destino requieren evidencia de correspondencia.
- El encargo del 12 de diciembre incluye publicar la revisión técnica tras las pruebas. El permiso de esta entrega no habilita cambios futuros de infraestructura ni contrataciones de pago.
- Las [decisiones del 26 de noviembre](history/DECISIONES-2026-11-26.md) registran el alcance y los límites del respaldo de esa fecha.
- Mantener como canónica la ficha del museo con fotografía. [Conservar las dos originales](../content/history/museo-de-los-ninos-2026-11.json) y retirar la anterior de la búsqueda pública solo si la de destino está publicada. No eliminar los UUID históricos.
- Omitir fechas de modificación del sitemap cuando no exista evidencia de una fecha real por página. Preparar el traslado de enlaces antiguos por separado en el sitio de usuario, para mantener operativos los remotos Git del proyecto.
- El buzón de destino es privado. Nunca incluirlo en HTML, JavaScript, pruebas, documentación, URLs ni configuración de cliente. El envío requiere un servicio de recepción con el destinatario configurado fuera del sitio estático.
- En la copia de GitHub Pages, si se habilita un canal externo, conectar un solo formulario alojado desde la [configuración de aportes](APORTES.md). El enlace se abre cuando el visitante lo decide, sin transferencia automática del borrador ni precarga del proveedor. Con el canal desactivado, conservar la copia local y explicar que no se ha enviado nada.
- El propietario confirmó `descubriendovenezuela.pulsove.site` como destino de la guía y eligió una bandeja privada en su panel. La dirección de Incotic y su ZIP son históricos. Para PulsoVE, mantener la sesión de administración, separar los aportes de ventas y evitar correo público, reenvíos automáticos o publicación automática. Generar una distribución estática separada, sin modificar la salida de Pages ni los demás sitios del dominio. Aislar la caché por instalación y limitarla al inventario público. Mantener el ZIP, el repositorio y la configuración privada fuera de la raíz web.
- Conservar las seis fichas de la antigua selección «Más allá de los destinos conocidos» en Explorar y en sus estados. El propietario pidió retirar la sección repetida de la portada para acortar el recorrido.

## PulsoVE · 14 de diciembre de 2026 · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

Cada adaptación debe considerar el objetivo de generar ingresos sin comprometer la confianza editorial. Ofrecer espacios comerciales identificados, separados de las fichas documentales, con vigencia, autorización y medición agregada. La instalación de PulsoVE usa PHP y SQLite privados para la extensión. Mantener fuentes y catálogo originales. Los cobros se registran de forma manual y los clics no se facturan.

### Ampliación del catálogo en cPanel

El [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57) concilia el panel de 968eadb con main 69e8878. Se conservan los identificadores de content/places.json, el origen documental, las versiones y los datos de Pages y Next. El gestor asignado solo prepara borradores de su ficha. Las solicitudes no confirman reservas. Los planes se registran manualmente y no hay cobros. Las ediciones dinámicas no se propagan automáticamente a las distribuciones estáticas.

### Reservas y pago directo · [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57)

El propietario eligió pago directo al hospedaje con verificación manual. Solo el gestor asignado y administración pueden registrar abonos y devoluciones ya verificados. No se integran pasarelas. Solo las confirmaciones bloquean unidades. Se adoptó USD para las tarifas por noche y 24 horas para la vigencia máxima de solicitudes. La decisión de fusionar e instalar sigue pendiente.

### Revisión del panel · 14 de diciembre de 2026

Las solicitudes de reserva conservan la cotización original. Al confirmar, si el importe vigente difiere o la capacidad resulta insuficiente, se detiene la operación sin asignar inventario. No se recalculan cobros ni se modifican reservas confirmadas. El pago directo sigue bajo verificación manual.

## Atlas de viaje · 15 de diciembre de 2026

Se autorizó publicar la experiencia con la identidad clara de Venezuela en el Mapa. El atlas ofrece relieve y vista natural. Se eliminó la opción nocturna y se mantuvo el mapa por estados en su dirección anterior. Los marcadores representan agregaciones territoriales. Las ubicaciones de referencia se deducen exclusivamente de nombres de localidades y no sitúan el acceso de establecimientos o parques. No se incluyen datos en directo ni credenciales de proveedores.

## Versión 2 en paralelo · 26 de diciembre de 2026

El propietario decidió el 26 de diciembre de 2026 que `v2/` sustituye a la versión instalada en PulsoVE. Usa una sola aplicación PHP con SQLite para reducir el mantenimiento en cPanel. Mantiene pago manual, conciliación bancaria, publicación separada, máximo tres anuncios por espacio y ausencia de planificador personal. No se indexa hasta que el propietario lo active. Conserva el diseño del atlas original (relieve, postales, capas y globo) porque el propietario lo prefirió al mapa plano de la primera entrega. Los feriados se muestran en su fecha legal; un traslado solo se anota en Ajustes cuando sea oficial. Los puntos dentro de un estado señalan pueblos con coordenadas de GeoNames, no la ubicación exacta de cada lugar. El propietario decidió el 26 de diciembre dejar la Guayana Esequiba como en el mapa actual, sin mostrarla.
