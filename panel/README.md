# Panel de PulsoVE para cPanel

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

Las pruebas cubren activación, control de acceso, versiones concurrentes, borradores, papelera, publicación, gestión de usuarios, campañas, consultas, opiniones, edición de portada, fotos múltiples, tarifas y búsqueda. Se bloquea el service worker en la prueba HTTPS local. Revisar aparte caché, red lenta y dispositivos reales.

## Antes de instalar

1. Probar en una cuenta de alojamiento aislada. El servidor requiere HTTPS, PHP 8.2, PDO SQLite, sesiones y GD con WebP. La raíz pública debe estar un nivel por debajo del directorio de la cuenta. El directorio privado .vem-pulsove se comparte entre raíces hermanas. No probar en otra raíz de la misma cuenta conectada a la base real.
2. Respaldar los archivos públicos y hacer una copia consistente de la base privada. Verificar la restauración antes de cualquier cambio. En instalación nueva el código de un solo uso se lee en el directorio privado de la cuenta. En una actualización se conserva la cuenta existente.
3. Revisar límites de almacenamiento y retención. Las fotos y sus versiones consumen espacio en SQLite, incluso las cargas abandonadas. No hay depuración de imágenes huérfanas. El plazo de contactos se comprueba durante solicitudes al panel y la limpieza de mensajes al abrir la bandeja. Las copias de respaldo requieren retención independiente. No abrir formularios al público sin revisar privacidad, consentimiento, moderación y conservación.
4. La papelera retira fichas del directorio dinámico. Las copias estáticas, el mapa, cachés, metadatos, enlaces y sitemap no se regeneran al editar. No usar la papelera para retirar información confidencial. Los cambios pendientes de conciliación con Pages y Next no se sincronizan automáticamente. No se han probado cargas masivas, cobros, reservas confirmadas, MariaDB ni integraciones externas.
5. Para revertir, detener la edición, guardar los cambios posteriores por separado y restaurar la distribución y la copia privada consistentes. Comprobar acceso, fichas, medios y campañas antes de reabrir.
