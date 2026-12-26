# Venezuela en el Mapa

**Sitio publicado:** [descubriendovenezuela.pulsove.site](https://descubriendovenezuela.pulsove.site/)

El sitio es la versión 2, una aplicación PHP con SQLite que está en [`v2/`](v2/README.md). Allí se explica cómo instalarla, actualizarla y probarla. Se publicó el 26 de diciembre de 2026 y sustituyó a la versión anterior en el hosting. El propietario decidió retirar la copia de GitHub Pages, que ya no se genera al integrar cambios.

El catálogo sigue en [`content/places.json`](content/places.json). El resto de este documento describe la versión anterior, cuyo código se conserva como referencia y para generar y validar el catálogo.

---

[Glosario de publicidad, transferencias manuales y directorio](manual/COMERCIO.md) · Entrega en pruebas para PulsoVE.

Guía documental de Venezuela con **313 fichas en 25 territorios**, fuentes visibles y fotografías con licencia. El catálogo estático de GitHub Pages y la aplicación Next.js/PostgreSQL comparten IDs públicos y datos versionados. No hay pagos ni reservas ni se acredita operación actual de negocios.

## Catálogo · 12 de diciembre de 2026

[Abrir la guía](https://descubriendovenezuela.pulsove.site/) · [Publicación y pendientes](manual/PUBLICACION.md) · [Auditoría #36 y mediciones](manual/AUDITORIA-36-2026-12-20.md)

El Museo de los Niños de Caracas tiene una sola ficha. Los dos identificadores anteriores se mantienen disponibles y ambos enlaces llevan a la ficha con fotografía.

- **113 fichas con fotografía del lugar, 5 solo con mapa y 195 sin imagen propia.** Las fichas pendientes muestran una ausencia explícita; no usan imágenes de otros destinos como fotografías del sitio.
- **6 publicaciones de archivo** revisadas por última vez el 9 de noviembre. Las dos agendas muestran sus fechas pasadas. La nueva selección sigue pendiente. Las fotos de noticias son ilustrativas y no documentan los eventos. Las noticias anteriores se conservan en `content/editorial-news-archive.json`.
- **12 perfiles de creadores**, selección independiente sin afiliación ni respaldo implícitos; las imágenes son de destinos, no retratos de esas personas.
- Tarjetas, lista y fichas; búsqueda y filtros. La portada y el Atlas enlazan al formulario de anuncios de PulsoVE.
- URLs permanentes, metadatos sociales, sitemap, fuentes y créditos; Next redirige UUID importados a los IDs públicos. Borradores ocultos; DEMO y admin con noindex.
- Paleta viva conservada. Tarjetas revisadas en móvil/escritorio y créditos visibles.

La procedencia se conserva en [content/RESEARCH.md](content/RESEARCH.md), [créditos fotográficos](content/PHOTO-CREDITS.md) y [registro de revisión editorial](content/EDITORIAL-RESEARCH-2026-11-09.md). El [README anterior](manual/history/README-before-2026-11-09.md) queda archivado para conservar las etapas históricas sin mezclar sus cifras con el estado actual.

## Generar y verificar

Node.js 24 y npm:

```sh
npm ci
npm run editorial:check
npm run build:pages
node scripts/stage-pages.mjs
npm run test:pages
PAGES_TEST_ARTIFACT=1 npm run test:pages
npm run typecheck
npm run build
```

`npm test` incluye integración y requiere una base exclusiva `venezuela_test`; preparar con `npx tsx scripts/prepare-tests.ts` según la guía de desarrollo. Nunca ejecutar E2E editoriales sobre producción. El control editorial semanal con `npm run editorial:check -- --freshness` detecta selecciones sin revisión durante más de 14 días; mantiene la alerta durante el archivo. Para publicar una selección nueva, comprobar las fuentes, guardar la anterior en `content/editorial-news-archive.json`, registrar las fechas reales de consulta y retirar `newsArchivedOn`. La fecha de archivo no sustituye la revisión documental.

## Aplicación editorial local

```sh
bash scripts/setup-demo.sh
npm run catalog:import
npm run build
npm run test:e2e
```

Playwright inicia su servidor para E2E. Para explorar manualmente, ejecutar `npm run start` en otra terminal.

El procedimiento crea credenciales aleatorias en `.data/ACCESO.md`, ignorado por Git. No compartir `.env` ni `.data`. La importación del catálogo es idempotente y no borra fichas independientes. La importación DEMO solo se permite sobre una base local sin fichas reales. Para un entorno existente: seguir [deploy/README.md](deploy/README.md), migrar e importar el catálogo sin usar la importación DEMO.

## Publicación gratuita

La CI valida generación, créditos, datos, integración, navegadores y accesibilidad. Prepara un artefacto público y publica Pages desde `main` cuando las comprobaciones pasan. Los PR no despliegan. En Settings → Pages seleccionar **GitHub Actions** como fuente. [Configuración y operación](manual/GITHUB-PAGES.md).

Next requiere Node y PostgreSQL/PostGIS; GitHub Pages publica el catálogo estático y no ejecuta el panel. `SITE_PUBLIC_READY=true` y un origen HTTPS válido habilitan la indexación de Next después de revisar su operación. No se han contratado servicios.

## Evidencia que requiere trabajo externo

Faltan fotografías acreditadas para [200 fichas](manual/FOTOS-PENDIENTES.md), incluidas las cinco que solo tienen mapa. Los contactos, precios, accesos y condiciones de visita requieren fuentes actuales y autorización cuando corresponda. Las métricas de campo y la certificación formal WCAG requieren tráfico real y evaluación especializada; las pruebas automáticas son controles técnicos, no certificaciones. Estos límites se muestran públicamente y no se sustituyen por datos inventados.

## Referencias de operación

- [API](manual/api.md), [política editorial](manual/editorial-policy.md) y [privacidad de la demo](manual/demo-status.md).
- [Arquitectura](manual/architecture.md), [respaldos y operación](manual/operations.md), [procedencia cartográfica](public/maps/README.md).
- [Estado consolidado y pendientes con evidencia](manual/ESTADO-2026-11-09.md).

## Continuidad del equipo

Consulta primero la [memoria operativa](manual/MEMORIA_OPERATIVA.md), las [decisiones](manual/DECISIONES.md) y la [guía para retomar el trabajo](manual/CONTINUIDAD_NUEVA_SESION.md). El [historial](CHANGELOG.md) y las [reglas del proyecto](AGENTS.md) ayudan a distinguir versiones y comprobar el entorno de cada prueba.
