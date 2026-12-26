# Venezuela en el Mapa, versión 2

Versión nueva, escrita desde cero, de la guía. Desde el 26 de diciembre de 2026 es la que se publica en `descubriendovenezuela.pulsove.site`.

Es una sola aplicación PHP con SQLite. No necesita Node, compilación, servicios de pago ni línea de comandos en el servidor. Lee el mismo catálogo (`content/places.json`) y conserva fuentes, autores, licencias e identificadores.

## Requisitos

PHP 8.2 o superior con `pdo_sqlite`, `gd` con WebP y `mbstring`. En cPanel se activan en **Select PHP Version**.

## Instalar en cPanel

Instálala primero en un subdominio de prueba, por ejemplo `nueva.tudominio.com`. No la copies sobre el sitio actual.

1. En **Administrador de archivos**, sube `venezuela-v2.zip` a tu carpeta de inicio (`/home/USUARIO/`, fuera de `public_html`) y usa **Extraer**. Queda la carpeta `venezuela/`.
2. En **Dominios**, crea el subdominio con la raíz del documento `venezuela/public`.
3. En **Select PHP Version**, elige PHP 8.2 o superior para la cuenta y marca las extensiones anteriores. Comprueba antes que tus otros sitios admiten esa versión.
4. Abre el subdominio. La primera visita crea la base y carga el catálogo.
5. Abre `/panel/`. Te pedirá el código guardado en `venezuela/data/CODIGO-DE-ACTIVACION.txt`; ábrelo con el Administrador de archivos, crea tu cuenta y el archivo se borra.
6. En **Tarifas**, escribe tus precios y datos para transferir. Mientras no existan, se muestra «A convenir».
7. Comprueba que el sitio abre con HTTPS y que la raíz del documento es `venezuela/public`, no `venezuela`.

Google no indexa el sitio hasta que marques la casilla en **Ajustes**. Así la copia de prueba no compite con la actual.

**Copia de seguridad:** en **Ajustes**, *Descargar copia*. Incluye datos personales: guárdala en privado. La carpeta `data/` contiene todo lo que cambia (base y fotos subidas).

**Retratos de creadores:** guárdalos como `data/retratos/{id}.jpg`, con el `id` de `editorial-highlights.json`. Sin archivo se muestran las iniciales.

**Actualizar:** reemplaza `app/`, `public/` y `bin/`. No borres `data/`. Las fichas editadas en el panel se conservan.

**Mantenimiento:** se ejecuta con la primera entrada diaria al panel. Si quieres que no dependa de eso, crea un cron diario: `php /home/USUARIO/venezuela/bin/mantenimiento.php`.

## Qué cambia frente a la versión actual

| | Actual | Versión 2 |
|---|---|---|
| Tecnología | Sitio generado, panel PHP y aplicación Next con PostGIS | Una aplicación PHP y SQLite |
| Publicar un cambio | Generar, empaquetar y subir | Botón *Publicar* |
| Diseño | Atlas con relieve, postales, capas y globo | El mismo, en todas las páginas |
| Mapa | Postales por estado | Además: pueblos dentro del estado, fiestas con su fecha, recorrido automático, pantalla completa con la ficha al lado, resumen por estado y enlace que conserva los filtros |
| Feriados | No | Feriados nacionales calculados cada año, con los días seguidos que forman, la semana dibujada y el día que conviene pedir |
| Catálogo | Exactamente 313 fichas | Cualquier cantidad |
| Calidad | Revisión manual | Lista de lo que falta, ordenada por visitas |
| Anuncios | Solicitud, pago manual y publicación | Lo mismo, más renovación con mensaje listo para WhatsApp, reclamo de fichas y resultados del mes |
| Fiestas | Contenido editorial | Fechas calculadas cada año y descarga para el calendario |
| Sin internet | No | Se puede guardar un estado completo |

Se mantienen las decisiones vigentes: sin pasarela de pago, conciliación bancaria a mano, publicación como paso separado, máximo tres anuncios por espacio con la etiqueta *Publicidad*, pago directo al hospedaje, retención de datos de contacto por 90 días y ningún planificador personal.

## Qué falta

- **Contenido.** 200 fichas no tienen foto, 142 tienen una descripción muy corta y 10 no tienen consultada su fuente primaria. El panel las lista.
- **Pueblos.** 80 de las 313 fichas nombran un pueblo que está en GeoNames y aparecen sobre él. Las demás se cuentan como «Otros lugares» del estado.
- **Feriados.** El Gobierno propuso en diciembre de 2026 pasarlos a viernes. Si se publica el cambio, escribe las fechas nuevas en **Ajustes**.
- **Avisos.** No envía correos; los pendientes aparecen al entrar al panel.

## Desarrollo

```sh
php -S localhost:8080 -t v2/public v2/public/index.php   # usa las fotos de docs/media
php v2/pruebas/reglas.php                                 # reglas de negocio
node v2/pruebas/recorrido.cjs                             # recorridos; requiere Playwright y axe-core
php v2/bin/empaquetar.php                                 # crea v2/venezuela-v2.zip
php v2/bin/mapa.php                                       # regenera los contornos por estado
php v2/bin/atlas.php                                      # regenera texturas y geografía de la portada
php v2/bin/localidades.php cities500.json                 # regenera las coordenadas de los pueblos (GeoNames)
```

Las pruebas crean y borran su propia base. `VEM_DATOS` cambia la carpeta de datos.

`app/` contiene la lógica (`catalogo`, `comercio`, `reservas`), las rutas y las vistas. `public/` es lo único accesible desde la web.

El mapa de portada parte del diseño y el motor del atlas del sitio actual (`scripts/atlas/`). `bin/atlas.php` extrae de ahí las texturas y la geografía; el estilo está en `atlas.css` y la lógica en `atlas.js`.

Tipografía DM Sans (SIL OFL). Relieve y geografía: Natural Earth y Basemap; globo: Blue Marble de NASA. Coordenadas de pueblos: GeoNames, CC BY 4.0. Licencias en `public/assets/atlas/LICENCIAS.txt`.

## Noticias

La portada muestra seis: primero las vigentes y después las más recientes del archivo, con la etiqueta «Archivo». Cada una lleva la foto de una ficha de la guía, con su autor y licencia, y se presenta como ilustrativa. Las noticias de partida (`NOTICIAS` en `app/catalogo.php` y `content/editorial-highlights.json`) entran una sola vez. Si alguien borra una en el panel, no vuelve al actualizar.

**Automáticas.** `bin/noticias.php` lee los canales RSS de los medios de `CANALES` (`app/noticias.php`), elige las que tratan de turismo en Venezuela y guarda título, extracto de hasta 200 caracteres y enlace. Nunca copia el artículo ni sus fotos. Descarta sucesos, repetidas y lo que tenga más de 15 días, y admite tres por medio y día. Cron recomendado, cada cuatro horas:

    15 */4 * * * php /home/USUARIO/venezuela/bin/noticias.php >/dev/null

`php bin/noticias.php --prueba` muestra qué elegiría sin guardar nada. En el panel se puede ocultar una noticia, pausar un medio y ver cuál falla.
