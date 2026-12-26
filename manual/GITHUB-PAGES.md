> Consultar [memoria operativa](MEMORIA_OPERATIVA.md) y [decisiones](DECISIONES.md) para el estado actual y los límites de los documentos históricos.

> **26 de diciembre de 2026.** El propietario decidió retirar GitHub Pages. El sitio se publica solo en [descubriendovenezuela.pulsove.site](https://descubriendovenezuela.pulsove.site/) con [`v2/`](../v2/README.md). Lo que sigue se conserva como referencia.

# Sitio estático en GitHub Pages

Repositorio: medinacaj/descubriendo-vzla.

El proyecto genera `docs/index.html`, `docs/explorar/index.html`, `docs/lugares/<id>/index.html`, `docs/regiones/<region>/index.html` y `docs/sitemap.xml` desde `content/places.json`. Las fichas se enlazan sin depender exclusivamente de rutas hash; el explorador original permanece como vista ligera.

Configurar GitHub Pages en **Settings → Pages → Build and deployment → Source: GitHub Actions**. El flujo de CI publica el artefacto únicamente después de superar las comprobaciones. La configuración antigua «Deploy from a branch → main → /docs» debe sustituirse para aplicar este bloqueo de publicación.

URL pública: https://medinacaj.github.io/descubriendo-vzla/

El armado del artefacto adapta enlaces de raíz, metadatos y caché PWA al nombre del repositorio. La CI ejecuta la navegación también sobre `work/pages/`, no solo sobre `docs/`.

Comandos: `npm ci`, `npm run build:pages`, `npm run test:pages`. Las nuevas pruebas de rutas se ejecutan también con `npm test`. El flujo de GitHub Actions ejecuta pruebas de aplicación, base y generación; para publicar solo deben integrarse cambios validados.

**Limitaciones:** la vista estática muestra hechos documentados, no confirmación de apertura ni disponibilidad. El panel editorial, PostgreSQL, registro de propietarios, pagos y reservas no funcionan en Pages. No activar anuncios hasta contar con contenido y políticas adecuados.

## Publicación condicionada a las pruebas

El flujo `.github/workflows/ci.yml` ahora prepara `work/pages` y publica ese artefacto solo después de validar datos, licencias, regeneración, base de datos, build, accesibilidad y navegadores. El artefacto excluye documentación operativa, credenciales y datos editoriales privados. Los PR validan pero no despliegan; solo `main` o la ejecución manual sobre `main` pueden publicar. Se utilizan runners estándar y Pages en este repositorio público, sin contratar servicios.

Para utilizar este flujo, seleccionar **Settings → Pages → Build and deployment → Source: GitHub Actions**. La aplicación Next sigue necesitando Node/PostgreSQL; el despliegue de Pages no publica el panel ni la base de datos.

Next y Pages comparten los IDs públicos `/lugares/<catalog_id>`. En la aplicación, las URLs UUID antiguas de registros importados redirigen permanentemente a esos IDs. Los UUID de fichas editoriales independientes se conservan; los borradores siguen ocultos. La indexación de Next exige `SITE_PUBLIC_READY=true` y un `APP_ORIGIN` HTTPS válido. Admin y registros DEMO continúan con noindex. El sitemap Next usa los mismos IDs públicos que las tarjetas y metadatos.

Pruebas del flujo completo de la aplicación: con una base local exclusiva preparada, ejecutar `npm run db:migrate`, `npm run catalog:import`, `npm run build` y `npm run test:e2e`. Playwright inicia automáticamente el servidor de producción; no ejecutar las pruebas editoriales en producción. Las pruebas E2E de publicar/retirar requieren el editor DEMO creado por el procedimiento de desarrollo.

## Paridad temporal entre rama y Actions

Durante la convivencia de ambos mecanismos, `docs/` se genera con el prefijo
vigente `/descubriendo-vzla/`, igual que el artefacto validado del mismo
repositorio. La salida aislada de Actions sigue aceptando el nombre histórico
`medinacaj/descubriendovenezuela` si se prepara explícitamente para ese
repositorio. El generador reserva `docs/` para material público. Las guías, capturas e informes
se guardan en `manual/`, fuera del árbol de publicación.

Ejecutar `npm run build:pages` y después `node scripts/stage-pages.mjs`. El segundo
comando genera `work/pages/` desde cero y copia solo los medios del catálogo y sus
variantes de 480 y 800 px. Comprueba ambas listas de archivos, compara bytes
para el destino vigente y rechaza enlaces simbólicos, archivos exclusivos y
medios sin identificación. También comprueba las direcciones canónicas, los
atributos locales `href`, `src` y `srcset`, el manifiesto y el ámbito del service
worker. Para el nombre histórico se comprueba el prefijo correspondiente en cada
árbol y la igualdad binaria de los medios.

Si hay un script antiguo exclusivo de `docs/js/`, comprobar si sigue enlazado
antes de retirarlo del árbol público. La preparación del artefacto nunca borra
archivos de `docs/`. Probar el resultado con
`PAGES_TEST_ARTIFACT=1 npm run test:pages`.

Esto evita rutas distintas, pero no convierte el despliegue directo de rama
en una publicación validada. Para retirar la duplicación de forma separada:
comprobar el origen en Pages, elegir GitHub Actions en una ventana de cambios,
ejecutar el flujo oficial en `main` y verificar tanto el despliegue exitoso
como portada, mapa, CSS, JS y manifest en el dominio público. Comparar los
archivos servidos con el artefacto antes de cerrar el seguimiento; no cambiar
DNS ni dominio. Si falla la validación antes del cambio, mantener el origen
existente y conservar publicado el último artefacto verificado.
