# Extensión de la guía para el hosting de PulsoVE

Instalada el 14 de diciembre de 2026 en https://descubriendovenezuela.pulsove.site/ sobre la distribución pública de Namecheap. Base del repositorio 0d7068c. Las 313 fichas documentales conservan sus fuentes y autoría. Esta extensión publica novedades de forma independiente del catálogo y del panel Next. Las fichas adicionales no entran al buscador, el sitemap ni el mapa base. Las actualizaciones se muestran junto al original. El catálogo editorial se sigue reconstruyendo con el flujo habitual.

## Primer acceso y operación

1. Visita /admin/ con HTTPS. En Inicio del administrador de archivos del hosting muestra los archivos ocultos y consulta en privado .vem-pulsove/activar.txt. Copia el código en el formulario y define usuario y contraseña únicos. El código se elimina al crear la primera cuenta. No compartas el código, la contraseña ni copias de la base.
2. Crea editores para preparar borradores. La cuenta administradora revisa las fuentes y permisos antes de marcar Publicar. El horario de vigencia se calcula en Caracas. La portada admite cuatro publicaciones recientes por tipo y las fichas muestran su última actualización. Las fotos deben ser JPEG de hasta 3 MB y 8 megapíxeles con autorización y crédito.
3. En /admin/?v=anunciar los negocios pueden solicitar una propuesta tras la activación. Gestiona el seguimiento desde Solicitudes. No hay notificaciones automáticas. La depuración de datos de más de 90 días se ejecuta al tramitar solicitudes o entrar en administración. No copies contactos privados al contenido público.
4. En Crear campaña elige portada, directorio o un destino. Usa un enlace HTTPS autorizado y acuerda fechas y precio por separado. Hay tres plazas simultáneas por ubicación. Los importes en USD son acumulados manuales por campaña, incluso en borradores y campañas vencidas. No se emiten facturas ni se cobra en línea. Los clics agregados pueden incluir repetidos y no se deben usar para facturación. El directorio se publica en /negocios/.
5. Conserva una copia privada consistente de SQLite y del sitio antes de actualizar. La base debe permanecer fuera de toda raíz web. No muevas la extensión a una subcarpeta pública. Se espera una raíz propia directamente bajo el directorio de la cuenta, PHP 8.2 con PDO SQLite, sesiones y GD para fotos. No distribuir la carpeta de datos.

## Reconstrucción

Desde la raíz del repositorio ejecuta npm run build:hosting -- https://descubriendovenezuela.pulsove.site/ y después python3 panel/build.py work/hosting work/panel.zip sobre una salida limpia. Instala la distribución base y superpón el ZIP en la raíz exclusiva del subdominio. No subas el código fuente del repositorio. Para retirar la extensión restaura los archivos estáticos previos, retira las carpetas y recursos añadidos por este paquete de la raíz pública y conserva los datos privados. Una actualización estática sin esta segunda fase elimina los enlaces del panel.

## Verificación

Se probaron PHP 8.2 en WebAssembly y SQLite desechable, acceso inicial, permisos, solicitudes, campañas, límite de inventario y visibilidad. Se probó la presentación y el conteo de clics simulado con jsdom. Para repetir instala @php-wasm/node y @php-wasm/universal 3.1.68 y jsdom 31.3.0 en un entorno descartable con Node 24. Ejecuta node panel/test.mjs y node panel/ui-test.mjs desde la raíz con la distribución base en site/. No uses cuentas reales para las pruebas.

En producción se observaron la portada HTTPS, la ficha de Coro, la pantalla de activación, la base privada creada y el directorio vacío. Pendientes la creación privada del administrador, la revisión con una cuenta real y la comprobación de carga de imágenes. No se probaron Next, PostGIS, CI ni la suite completa del repositorio.
