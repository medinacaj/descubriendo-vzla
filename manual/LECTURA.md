# Portada, lectura y menú · 20 de diciembre de 2026

Base dffe98e6a88cb39610ebc3fe2e9b239e54e73dab (#74), [PR](https://github.com/medinacaj/descubriendo-vzla/pulls?q=is%3Apr+head%3Amejora%2Flectura-20261220). #74 ya verificado en el alojamiento.

Las fotos autorizadas se conservan. Se generan cuatro copias cuadradas de 320 px a partir de retratos de 900 px para espacios de unos 138 px. Las tarjetas con variantes de 480, 800 y 1200 px pueden usar su ancho real en carga diferida. El Hotel Humboldt utiliza esas tres variantes existentes. Se mantienen atribución, textos y enlaces de fuentes. No se toca el Atlas. Las fichas ofrecen accesos a visita y fuentes y copian únicamente la URL canónica bajo acción explícita. La búsqueda del menú filtra enlaces del rol actual sin cambiar permisos.

Para actualizar tras #74, en carpeta privada nueva, usar Python 3.11 con panel/reading.py, panel/reading/, panel/visibility.py y panel/visibility/checks.json. verify exige las huellas previas de las páginas y del panel y crea lectura.json local para las variantes producidas por ImageMagick. apply exige las mismas huellas y respalda los archivos anteriores. status confirma cada destino. rollback recupera la versión previa si las huellas aún coinciden. Conservar el directorio privado. Para reconstrucción aplicar después de las capas previas.

Pruebas locales de navegación y copia sobre muestra aislada en Chromium a 320, 390, 768 y 1440 px. Menú administrativo en PHP WASM con usuario desechable, filtro sin tilde, resultado vacío y Escape. Revisar CI por separado y comprobar producción al publicar. El peso en disco no equivale al tráfico de una visita. Sin medición de usuarios reales ni certificación de accesibilidad.

## Ajuste de cabecera

La plantilla superpone título y portada en la misma fila de cuadrícula. En móvil se separan para que el encuadre completo conserve espacio propio. Activar los eventos de puntero en las acciones, incluso cuando el título no los acepte. En el despliegue existente ejecutar panel/reading_refresh.py desde la carpeta privada que contiene lectura.json de #75, con verify, apply y status. Conserva la hoja antigua para los documentos en caché. Antes de revertir el lote de #75 revertir los enlaces y recuperar lectura-74.css de anterior.css. Una instalación nueva del lector genera directamente lectura-76.css.
