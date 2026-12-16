# Atlas de viaje

Desde la raíz del proyecto, el comando `npm run build:pages` genera la página en `docs/atlas/` y la muestra directamente en la portada. La URL independiente también figura en el sitemap. Se sirve desde la ruta de la guía, junto a los recursos de `media/`. Las fotos se solicitan al mostrar la postal o la ficha. El selector permite alternar entre Relieve y Vista natural. En el globo se puede girar la Tierra y volver a Venezuela.

Los favoritos usan la misma clave local de la guía. El orden personal de Mi viaje se puede exportar. La aplicación no consulta servicios de navegación. Los límites son orientativos, los totales pertenecen a territorios y los aros dobles permiten desplegar agrupaciones a baja escala. El catálogo y la cartografía de estados del proyecto se vuelven a leer durante cada generación.

## Integración con la guía

`scripts/atlas/home.mjs` sustituye los dos menús antiguos y coloca la vista del Atlas antes del carrusel. `inicio.js` monta la ruta del mismo origen, ajusta la altura del mapa y de las fichas y utiliza `inicio.css` para integrar la cabecera. El título permite entrar en la vista independiente. Si el navegador no puede cargar el Atlas, permanecen los enlaces al mapa por estados y a la vista independiente.

## Datos y licencias

- La capa regional de [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19/geojson) usa los centros poblados de Venezuela, cuatro aeropuertos, ríos, lagos y polígonos urbanos. Las capas vectoriales son de escala 1:10 millones, excepto las áreas urbanas de 1:50 millones. La coincidencia con ciudades usa el nombre de localidad normalizado.
- El globo y la vista natural usan Blue Marble de NASA. El relieve se colorea en el navegador. Las texturas proceden de [Basemap](https://github.com/matplotlib/basemap/tree/912b90bdf9245a84db5e523fef57b491b4b958e1/data/basemap_data). La ventana regional abarca 89° O a 44° O y 12° S a 25° N. La textura global es de 2160 por 1080 píxeles. Son imágenes de archivo.
- El HTML incluye los avisos de licencia de Basemap y DM Sans. Los créditos de las fotografías se conservan en cada ficha y en la información general. Las fichas que carecen de fotografía se identifican con la silueta del territorio.

## Comprobación

Ejecutar `npm run test:pages` y `node scripts/audit-accessibility.mjs`. Verificar que el mapa se ve sin pulsar ningún botón, que hay una sola barra de experiencias y que funcionan las capas y Mi viaje tanto en escritorio como en móvil. El comando `npm run build:hosting -- https://descubriendovenezuela.pulsove.site/` adapta las rutas de la instalación estática. La distribución producida requiere las personalizaciones del dominio antes de sustituir una instalación existente.
