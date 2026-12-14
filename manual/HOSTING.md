# Publicar Venezuela en el Mapa en Namecheap

El destino solicitado es `https://descubriendovenezuela.incotic.com/`. La guía pública funciona con archivos estáticos. El panel editorial de Next y su base PostGIS requieren otra instalación. Para recibir aportes sigue pendiente [activar un formulario privado](APORTES.md). Hasta entonces el visitante puede copiar su borrador.

## Instalar en cPanel

1. Descarga el [ZIP de la guía pública](https://github.com/medinacaj/descubriendo-vzla/archive/refs/heads/publicacion/namecheap.zip). La rama `publicacion/namecheap` contiene exclusivamente los archivos de distribución. Evita descargar el código de la rama principal para instalarlo en la web.
2. En **Hosting List** de Namecheap abre **Go to cPanel** del alojamiento de `incotic.com`. En **Domains** localiza `descubriendovenezuela.incotic.com` y comprueba su **Document Root**. Si falta el subdominio, créalo con una carpeta exclusiva, sin compartir la raíz del dominio principal. Si la carpeta ya contiene otro sitio, detente y revisa el destino.
3. Guarda una copia de la instalación anterior fuera del directorio público. En **File Manager**, sube el ZIP a una carpeta temporal privada y usa **Extract**. Abre `descubriendo-vzla-publicacion-namecheap` y mueve **su contenido** a la raíz exclusiva del subdominio. Deben quedar allí `index.html`, `sw.js`, `media/`, `lugares/` y las demás rutas. Conserva la configuración del servidor y deja el ZIP fuera de la web.
4. Verifica que el DNS del subdominio apunta al alojamiento indicado por el proveedor. Si el DNS se administra fuera de cPanel, comprueba el registro en la zona autoritativa. Conserva el dominio principal, sus servidores de nombres y sus registros de correo. Comprueba que el certificado cubre el subdominio antes de activar **Force HTTPS Redirect** para él.
5. Abre la portada en una ventana privada, pulsa **Explorar**, busca «Museo de los Niños» y abre la ficha. Comprueba también `/mapa/`, `/contribuir/`, `/sitemap.xml` y `/robots.txt`. Verifica que las imágenes y los estilos cargan, los enlaces permanecen en el subdominio y no hay advertencias de certificado. Si falla la instalación, restaura la copia del subdominio.

La publicación en GitHub Pages sigue independiente. Los favoritos y los planes guardados en el navegador están separados por dominio. No hay migración automática entre ambos sitios.

## Regenerar y comprobar en local

Desde la raíz del repositorio con Node 24, las dependencias de `npm ci` y Chromium disponible para Playwright:

```sh
destino=https://descubriendovenezuela.incotic.com/
npm run build:hosting -- "$destino"
HOSTING_TEST_URL="$destino" npm run test:pages
HOSTING_TEST_URL="$destino" node scripts/audit-accessibility.mjs
git diff --exit-code -- docs/
```

Si Chromium se instaló con el sistema, define `CHROMIUM_PATH` con su ruta para ambas pruebas. Las pruebas sirven la guía en la interfaz local y no acceden al alojamiento real.

El generador reconstruye `work/pages/`, contrasta los archivos con `docs/` y regenera `work/hosting/`. Verifica canónicas, enlaces, medios, redirecciones, sitemap, manifiesto y ámbito de caché. Usa únicamente el contenido de `work/hosting/` para la distribución. No mezcles la rama de distribución con `main`. Cada cambio editorial exige regenerar, verificar y sustituir la versión de distribución. La integración de código en GitHub no actualiza Namecheap.
