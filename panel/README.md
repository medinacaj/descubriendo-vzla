# Panel de PulsoVE para cPanel

## Interfaz de administración · 16 de diciembre de 2026

Desde el resumen se entra a las fichas, las publicaciones y el seguimiento comercial. La barra lateral se convierte en un menú desplegable en móviles. Sus opciones dependen de la cuenta. El catálogo conserva filtros, posición y orden al volver de la edición. Permite alternar entre lista y tarjetas, localizar lugares que solo tienen mapa y revisar la cobertura fotográfica de cada territorio. La búsqueda en bandejas se limita a los registros cargados. Los importes siguen siendo anotaciones manuales.

### Actualizar solo el panel ampliado con aportes

Esta actualización corresponde a la versión de `3bd0287` con la integración de `pulsove.paquete.link_panel` y la bandeja privada instalada. No sirve para instalar un panel nuevo. El generador conserva los enlaces de aportes y empaqueta solo los cinco archivos de la interfaz, sin leer sesiones ni la base instalada.

1. Comparar los cinco archivos instalados con la referencia. Para una comparación local usar una copia privada de esos archivos. Confirmar que existe `admin/aportes.php`. Si hay diferencias, conciliarlas antes de continuar.
2. Respaldar en privado los archivos que se vayan a reemplazar. Generar el ZIP fuera de la web. Probarlo en un entorno aislado.
3. Actualizar solo `admin/editor.js`, `admin/studio.css`, `admin/studio.js`, `admin/manage.php` y al final `admin/index.php` del ZIP. Conservar el resto del alojamiento. El controlador del repositorio sin empaquetar carece de los enlaces de la bandeja.
4. Comprobar los archivos actualizados, el acceso, el resumen, el catálogo, los aportes y las reservas sin enviar datos reales de prueba. Para revertir la interfaz restaurar los cinco archivos del respaldo en conjunto.

```sh
python3 -B panel/admin_update.py --antes /ruta/privada/antes/admin
python3 -B panel/admin_update.py --zip work/admin-pulsove.zip
python3 -B panel/admin_update.py --despues /ruta/privada/despues/admin
```

El generador rechaza un ZIP ya existente. El ensayo con `panel/verify.sh` incluye las pruebas de navegación y de los tres perfiles en `panel/admin_checks.py`. La demostración HTML se limita al catálogo.

Ampliación en revisión en el [PR 57](https://github.com/medinacaj/descubriendo-vzla/pull/57). La primera versión del panel se instaló en el alojamiento de PulsoVE. Esta ampliación se ensayó en local. La publicación de la rama no cambia el servidor.

## Cómo trabajar

Desde /admin/ abre **Catálogo y galerías**. Busca una ficha y revisa sus datos, fuentes y derechos. Los 25 hospedajes incluyen pestañas de habitaciones y políticas. El filtro sin fotografía incluye las cinco fichas que solo tienen mapa y las 195 que carecen de imagen. Las 113 restantes tienen fotografías del lugar.

- Arrastra imágenes propias o autorizadas, escribe crédito y texto alternativo, y selecciona la portada. El cliente convierte cada foto a WebP de hasta 1800 píxeles. GD la vuelve a codificar. La imagen documental se conserva. El editor admite hasta 100 fotos por ficha. El límite de carga de PHP debe superar 3 MB por petición.
- Usa el mismo nombre de álbum en las fotos y la habitación. Publica tarifas solo cuando estén confirmadas y especifica moneda. El filtro de presupuesto usa USD. El editor guarda borradores y administración publica. El historial carga una versión anterior en el editor. Guárdala para que surta efecto.
- En **Portada y textos** se gestionan los textos del carrusel y una selección de etiquetas, títulos y párrafos. Los cambios se muestran con JavaScript. No hay constructor visual ni control de todos los componentes.
- El directorio /directorio/ incluye fichas nuevas, filtros, fuentes, opiniones y consultas. Una consulta no reserva inventario. Moderar las opiniones y eliminar datos personales antes de su difusión. Rechazar cualquier texto que no se pueda publicar. No hay comprobación automática de estancia.
- En **Propietarios y consultas**, verificar manualmente la identidad antes de asignar un gestor. Cada cuenta de gestor se vincula a una sola ficha. El plan y su fecha de revisión son manuales. No se ejecutan cargos. El gestor puede preparar borradores y atender consultas de su ficha.
- Los patrocinios anteriores mantienen espacios separados, tres campañas simultáneas por ubicación y contadores agregados. El seguimiento comercial anterior permanece en el panel principal. No hay correo automático.

## Compilación separada

Desde la raíz, con Node, Python 3.10 o superior y Pillow, prepara la distribución pública y genera la extensión en una ubicación privada.

```sh
npm ci
npm run build:hosting -- https://descubriendovenezuela.pulsove.site/
python panel/build.py work/hosting work/panel.zip
python panel/demo.py work/hosting work/estudio-local.html
```

El ZIP se superpone a la salida de hosting con la que se compiló. La prueba HTML usa almacenamiento local del navegador, sin cuentas ni conexión al servidor. No subir la prueba, el ZIP ni el repositorio al directorio público. El generador contrasta identificadores, títulos, regiones, categorías y fuentes con content/places.json. La distribución conserva las páginas originales y los créditos. El primer acceso al catálogo importa las 313 fichas a original_places. Las ediciones se almacenan por separado en editions. Una reconstrucción no reemplaza las originales ya importadas. Cualquier cambio posterior de la fuente debe conciliarse antes de la siguiente publicación.

## Verificación

Usar exclusivamente archivos públicos generados y datos de prueba. En un entorno aislado instalar @php-wasm/node y @php-wasm/universal 3.1.68, jsdom 31, Python Playwright, Chromium, Pillow, unzip y OpenSSL. El script usa HTTPS local en el puerto 8443 y una base desechable en memoria. Si Chromium está instalado fuera de Playwright, definir CHROMIUM con su ruta.

```sh
bash panel/verify.sh work/hosting
```

Las pruebas cubren reservas en sesiones independientes, solapamientos, pagos directos, devoluciones, recomendaciones, activación, control de acceso, versiones concurrentes, borradores, papelera, publicación, gestión de usuarios, campañas, consultas, opiniones, edición de portada, fotos múltiples, tarifas y búsqueda. La prueba de mantenimiento ejecuta PHP CLI dos veces en WebAssembly con una copia desechable de la base del ensayo. Comprueba vencimiento, depuración de contactos y conservación de movimientos. Se bloquea el service worker en la prueba HTTPS local. Revisar aparte caché, red lenta y dispositivos reales.

## Antes de instalar

1. Probar en una cuenta de alojamiento aislada. El servidor requiere HTTPS, PHP 8.2, PDO SQLite, sesiones y GD con WebP. La raíz pública debe estar un nivel por debajo del directorio de la cuenta. El directorio privado .vem-pulsove se comparte entre raíces hermanas. No probar en otra raíz de la misma cuenta conectada a la base real.
2. Respaldar los archivos públicos y hacer una copia consistente de la base privada. Verificar la restauración antes de cualquier cambio. En instalación nueva el código de un solo uso se lee en el directorio privado de la cuenta. En una actualización se conserva la cuenta existente.
3. Revisar límites de almacenamiento y retención. Las fotos y sus versiones consumen espacio en SQLite, incluso las cargas abandonadas. No hay depuración de imágenes huérfanas. El plazo de contactos se comprueba durante solicitudes al panel y la limpieza de mensajes al abrir la bandeja. Las copias de respaldo requieren retención independiente. No abrir formularios al público sin revisar privacidad, consentimiento, moderación y conservación.
4. La papelera retira fichas del directorio dinámico. Las copias estáticas, el mapa, cachés, metadatos, enlaces y sitemap no se regeneran al editar. No usar la papelera para retirar información confidencial. Los cambios pendientes de conciliación con Pages y Next no se sincronizan automáticamente. No se han probado cargas masivas, transacciones bancarias, reservas reales, MariaDB ni integraciones externas.
5. Para revertir, detener la edición, guardar los cambios posteriores por separado y restaurar la distribución y la copia privada consistentes. Comprobar acceso, fichas, medios y campañas antes de reabrir.


## Operar las reservas

1. Publicar una habitación con nombre único, capacidad y tarifa positiva en USD por noche. Verificar las condiciones directamente con el establecimiento. La tarifa admite hasta siete cifras enteras y dos decimales, con coma o punto y sin separadores de miles. Las tarifas son por unidad, sin cálculo de impuestos, extras ni conversiones.
2. En **Reservas y pagos**, elegir la ficha y habilitar una unidad física por habitación vendible. El identificador interno debe ser único dentro del hospedaje. No habilitar unidades que no estén bajo control del gestor. No hay sincronización con otros canales.
3. Desde la ficha, el visitante elige fechas y cantidad de personas. La solicitud no retiene inventario. Su código de consulta se muestra una vez y el servidor conserva únicamente su huella. La estancia admite de 1 a 60 noches con entrada hasta dos años después de la fecha actual.
4. El gestor comprueba la disponibilidad externa, coordina con el cliente y confirma en la guía. Las solicitudes vencen a las 24 horas o al pasar el día de llegada, según la hora de Caracas. La confirmación usa una transacción de escritura y vuelve a comprobar el inventario, la capacidad y el importe publicado. Si la habitación deja de admitir al grupo o cambia el total, la solicitud queda pendiente con su importe original. Coordina con el viajero antes de cancelar y solicitar de nuevo. La salida no bloquea la noche siguiente. Para renombrar un tipo de habitación, primero conciliar las reservas y pausar sus unidades.
5. El viajero paga directamente al hospedaje. Verificar el abono por un canal confiable antes de registrar importe y referencia interna. No introducir datos de tarjeta, datos bancarios ni comprobantes con información personal. Los pagos parciales reducen el saldo. Cada referencia es única por solicitud. La cancelación libera el inventario. Registrar la devolución solo después de haberla efectuado por el canal original. El sistema no transfiere dinero, emite facturas ni confirma pagos automáticamente.

## Automatizaciones

La apertura de Reservas actualiza la lista de confirmaciones, llegadas, saldos, devoluciones, planes, campañas y consultas. Para ejecutar también en ausencia de visitas, tras instalar y abrir el módulo en una cuenta aislada, programar la ejecución de PHP CLI cada 15 minutos con el archivo admin/maintenance.php de esa instalación. El trabajo depura contactos de reservas después de 90 días desde la salida y aplica la retención de la bandeja de consultas. No se configuró cron ni se enviaron comunicaciones. Revisar los plazos y copias privadas antes de habilitar el servicio.

## Asistencia local

El directorio propone itinerarios por territorio mediante similitud TF-IDF y agrupa visitas que comparten localidad. No calcula distancias ni comprueba horarios. La sugerencia editorial utiliza un clasificador bayesiano entrenado en el navegador con las fichas disponibles. El editor elige la categoría final. No se emplean modelos externos ni se generan descripciones, imágenes o precios automáticamente.
