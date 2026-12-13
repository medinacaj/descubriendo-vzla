# Memoria operativa · 12 de diciembre de 2026

La guía [Venezuela en el Mapa](https://medinacaj.github.io/descubriendo-vzla/) se genera desde `content/places.json`. El repositorio oficial es [medinacaj/descubriendo-vzla](https://github.com/medinacaj/descubriendo-vzla), ID 1445188413. La aplicación Next/PostGIS y el sitio estático comparten los identificadores públicos. El panel de administración requiere servidor y base de datos.

El [PR #52](https://github.com/medinacaj/descubriendo-vzla/pull/52) reunió #46–51. La [validación](https://github.com/medinacaj/descubriendo-vzla/actions/runs/48910909564) incluyó Firefox y WebKit. La portada pública coincidió con la generada tras publicar `15c9659` en `main`. La API indicaba Pages desde `main/docs`. La [revisión local](REVISION-36.md) refleja el estado anterior a esa publicación.

La dirección antigua de Pages devuelve 404. No reutilizar el nombre antiguo del repositorio, porque GitHub aún redirige sus enlaces Git. La creación del sitio de usuario independiente necesita permisos adicionales. Se mantiene pendiente la [auditoría #36](https://github.com/medinacaj/descubriendo-vzla/issues/36).

El respaldo del [PR #40](https://github.com/medinacaj/descubriendo-vzla/pull/40) se conserva en el [archivo del 26 de noviembre](history/MEMORIA_OPERATIVA-2026-11-26.md). Para las limitaciones de esa sesión se puede consultar el [README histórico](history/README-continuidad-2026-11-26.md).

En la rama `entrega/catalogo-y-continuidad`, sobre `15c9659`, se incorporan los antecedentes de #22, #40 y #42. Se unifica la ficha del Museo de los Niños con conservación de fuentes, identificadores anteriores y favoritos. Hay 313 fichas, 113 con fotografía. La nueva prueba comprueba las 346 URLs indexables. Se verificaron localmente la actualización de una base aislada con ambos registros previos, la importación repetida, las rutas del museo y diez vistas con axe. Consultar el [estado de publicación y permisos](PUBLICACION.md) y confirmar en Actions la revisión desplegada.

El [PR #53](https://github.com/medinacaj/descubriendo-vzla/pull/53) se integró en `7b75ae8` y [se publicó correctamente](https://github.com/medinacaj/descubriendo-vzla/actions/runs/48984216315). El [PR #54](https://github.com/medinacaj/descubriendo-vzla/pull/54) se integró en `d635468`. A petición del propietario se retira el destinatario de la web y del árbol actual. La vista de aportes solo prepara y copia borradores, sin envíos. Los commits previos y las copias externas pueden conservar datos antiguos.

El 13 de diciembre, sobre la corrección publicada en `e60bee1`, la rama `mejora/canal-privado-aportes` prepara un enlace de respuesta para Google Forms u OpnForm. Se probaron localmente ambos proveedores con destinos simulados en cuatro anchos, con y sin JavaScript. Con `responseUrl` en `null` el contenido público permanece idéntico. El envío y la recepción de avisos siguen pendientes de un formulario real bajo control del equipo.
