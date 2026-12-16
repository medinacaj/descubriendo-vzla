# Atlas de viaje

Desde la raíz del proyecto, el comando `npm run build:pages` genera la página en `docs/atlas/` y la muestra directamente en la portada. La URL independiente también figura en el sitemap. Se sirve desde la ruta de la guía, junto a los recursos de `media/`. Las fotos se solicitan al mostrar la postal o la ficha. El selector permite alternar entre Relieve y Vista natural. En el globo se puede girar la Tierra y volver a Venezuela.

Los favoritos usan la misma clave local de la guía. El orden personal de Mi viaje se puede exportar. La aplicación no consulta servicios de navegación. Los límites son orientativos, los totales pertenecen a territorios y los aros dobles permiten desplegar agrupaciones a baja escala. El catálogo y la cartografía de estados del proyecto se vuelven a leer durante cada generación.

## Integración con la guía

`scripts/atlas/home.mjs` coloca el Atlas al inicio, seguido de alojamiento, destacados, escapadas, creadores, fiestas, noticias y participación. `inicio.js` monta la ruta del mismo origen y utiliza `inicio.css` para integrar el buscador, los filtros y Mi viaje. El pie enlaza a la página independiente. Si el Atlas no carga, permanecen los enlaces al mapa por estados y a la vista independiente.

Cada escapada agrega solo las paradas que faltan. Organizar por días abre el planificador local. La consulta meteorológica abre una búsqueda externa con el nombre del destino y su territorio. Compartir utiliza la URL pública de la ficha. El calendario indica celebraciones tradicionales y enlaza las fuentes de la UNESCO. Confirmar cada programación anual antes de anunciar actividades con fecha y hora.

Cerca de mí funciona en un contexto seguro después de una confirmación y del permiso del navegador. Compara localmente con centros poblados hasta 120 km en línea recta y ofrece hasta ocho fichas que tienen una localidad asociada en el Atlas. No guarda ni envía las coordenadas a la guía. El resultado carece de precisión para guiar hasta una puerta y no calcula una ruta por carretera.

## Hospedajes

En `scripts/atlas/stays.mjs` se genera la colección con el catálogo del Atlas. Se ven inicialmente una posada, un hotel y una estancia en distintas zonas. El resto está en «Ver los 25 hospedajes». Las posiciones iniciales son editoriales. Desde una ficha con alojamientos en el territorio se puede abrir la selección correspondiente. El acceso a `/posadas/` sigue disponible en «Posadas y planes en familia». Las páginas interiores actualizan el menú compartido al iniciarse el navegador. Sin scripts queda disponible la guía anterior.

El botón «Promociona tu hospedaje» en Pages y PulsoVE abre el formulario de PulsoVE. La exportación independiente sin PHP conserva la propuesta de lugares. El panel registra «Patrocinio en Hospedajes» en **Solicitudes comerciales**. Revisar la solicitud y acordar fechas, precio, enlace y permisos. En **Crear campaña**, elegir la ubicación **Hospedajes**, completar la información y publicar únicamente tras la revisión. Se conservan el límite de tres campañas simultáneas por espacio, las fechas de vigencia, la visibilidad restringida de importes y el contador agregado de clics. El anuncio usa el área `hospedajes`. No afecta al orden de la guía. No se genera un cobro al solicitar una propuesta.

## Datos y licencias

- La capa regional de [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19/geojson) usa los centros poblados de Venezuela, cuatro aeropuertos, ríos, lagos y polígonos urbanos. Las capas vectoriales son de escala 1:10 millones, excepto las áreas urbanas de 1:50 millones. La coincidencia con ciudades usa el nombre de localidad normalizado.
- El globo y la vista natural usan Blue Marble de NASA. El relieve se colorea en el navegador. Las texturas proceden de [Basemap](https://github.com/matplotlib/basemap/tree/912b90bdf9245a84db5e523fef57b491b4b958e1/data/basemap_data). La ventana regional abarca 89° O a 44° O y 12° S a 25° N. La textura global es de 2160 por 1080 píxeles. Son imágenes de archivo.
- El HTML incluye los avisos de licencia de Basemap y DM Sans. Los créditos de las fotografías se conservan en cada ficha y en la información general. Las fichas que carecen de fotografía se identifican con la silueta del territorio.

## Comprobación

Ejecutar `npm run test:pages` y `node scripts/audit-accessibility.mjs`. Verificar que el mapa se ve sin pulsar ningún botón, que hay una sola barra de experiencias y que funcionan las capas y Mi viaje tanto en escritorio como en móvil. El comando `npm run build:hosting -- https://descubriendovenezuela.pulsove.site/` adapta las rutas de la instalación estática. La distribución producida requiere las personalizaciones del dominio antes de sustituir una instalación existente.
