# Revisión local de la auditoría #36 · 12 de diciembre de 2026

**La versión candidata sigue en revisión.** Parte de `615de6b`, el último de los borradores encadenados [#46](https://github.com/medinacaj/descubriendo-vzla/pull/46) a [#51](https://github.com/medinacaj/descubriendo-vzla/pull/51). La [auditoría #36](https://github.com/medinacaj/descubriendo-vzla/issues/36) permanece abierta. La rama principal consultada fue `39eb61c`. No se alteraron el alojamiento, los permisos ni los datos de producción.

## Evidencia del candidato

Pruebas del 12 de diciembre en Debian 13 con Node 24.22.3, Chromium 156, Next 16.4.5 y PostgreSQL 17 con PostGIS 3.5 en un contenedor temporal. Los casos de edición y los datos de demostración se ejecutaron en una copia aislada con credenciales temporales.

| ID | Requisito | Estado inicial | Componente | Acción | Prueba en el entorno indicado | Estado final | Riesgo pendiente |
|---|---|---|---|---|---|---|---|
| P1.1 | Mismo contenido en ambas salidas públicas | Parcial | `scripts/stage-pages.mjs` | Mover 19 documentos y recursos de apoyo a `manual/`, retirar tres scripts sin referencias y comparar inventarios | 712 archivos idénticos, incluidos 345 medios. Pruebas negativas de archivos exclusivos, medios desconocidos, enlaces simbólicos y cambios binarios | Verificado | El origen configurado en Pages sigue sin confirmarse |
| P1.2 | Mismos IDs y datos entre Pages y Next | Parcial | `tests/catalog.spec.ts` | Contrastar el sitemap y todas las páginas de la API con el catálogo tras importaciones sucesivas | 314 IDs coincidentes. Verificados territorio, fuente, fecha, categoría, alcance y créditos | Verificado | Un par de fichas parece corresponder al mismo museo |
| P1.3 | Procedencia, licencias y fechas | Parcial | `tests/content.test.ts`, `tests/catalog.test.ts` | Cruzar cada foto con su manifiesto y rechazar fechas imposibles en catálogo e importador | 113 fotografías con autor, fuente, licencia, URL y texto alternativo coincidentes. Pruebas de febrero bisiesto y abril de 31 días | Parcial | Falta revalidar derechos y fuentes externas. Diez fichas declaran `primaryConsulted: false` |
| P1.4 | Vigencia de noticias | Parcial | `content/editorial-highlights.json` | Marcar la edición como archivo y mostrar las fechas anunciadas sin invitar a asistir | Seis entradas del 9 de noviembre o anteriores, Filven hasta el 23 y DiverFest hasta el 21 de noviembre. La validación de estructura pasa y `--freshness` devuelve 1 | Bloqueado | El proxy rechazó las seis consultas con 403. Conservar la alerta hasta revisar nuevas fuentes |
| P1.5 | Borradores y acceso editorial | No inspeccionado en esta rama | `tests/integration.test.ts`, `tests/demo.spec.ts` | Migrar una base desechable, importar el catálogo y probar edición y retirada | Sesión, publicación, retirada, visibilidad, redirección UUID, 401 y 403 en pruebas locales | Verificado | La configuración del entorno real requiere revisión independiente |
| P2.1 | Navegación y legibilidad | Parcial | `scripts/test-pages.mjs`, `scripts/audit-accessibility.mjs` | Cargar también CSS y JS editoriales en axe y oscurecer el texto de dos rótulos y las etiquetas de perfiles | 26 nodos con contraste insuficiente antes del ajuste, incluidas las copias del carrusel. Cero hallazgos de axe en diez vistas a 390 px tras corregirlo | Parcial | Revisión manual, dispositivos físicos y otros motores pendientes |
| P2.2 | Rutas, SEO y caché | Parcial | `scripts/pages-inventory.mjs`, `tests/publication.test.ts` | Validar canónicas, referencias locales, alcance del manifiesto y service worker | 349 HTML con 15 463 referencias locales en href, src y srcset sin destinos ausentes. Se ensayó también el prefijo histórico | Verificado | La prueba excluye enlaces externos y rutas construidas dinámicamente |
| P2.3 | Carga de imágenes | Parcial | `content/photo-variants.mjs`, carruseles y ruta de medios de Next | Servir variantes existentes según la densidad de pantalla | Portada a 390 px con 75,1 % menos bytes en la muestra local | Parcial | Faltan mediciones de campo e INP |

## Mediciones locales

Tres cargas por ruta sobre el artefacto de Pages servido en loopback sin compresión. Cada carga usó un contexto nuevo de Chromium a 390 × 844 px, densidad 1, sin service worker ni limitación de red. Se sumó `encodedBodySize` de navegación y recursos 1,2 s después del evento de carga. Se registró el último candidato LCP de cada carga y la suma de desplazamientos sin interacción reciente durante esa ventana.

| Ruta | Bytes de respuesta | Mediana LCP | Mayor desplazamiento acumulado |
|---|---:|---:|---:|
| Portada antes de las variantes editoriales | 2 217 637 | 340 ms | 0 |
| Portada con variantes | 551 155 | 352 ms | 0 |
| Mapa | 251 325 | 188 ms | 0 |
| Explorar | 755 147 | 324 ms | 0 |
| Ficha de Mérida | 153 916 | 184 ms | 0,077 |

El ahorro observado es de 1 666 482 bytes por carga de portada. La diferencia de 12 ms entre las medianas de LCP queda dentro de la variación entre cargas. Estas muestras breves no permiten inferir el rendimiento de visitantes reales.

## Pruebas y publicación

- Pasaron TypeScript, la compilación de Next, 77 pruebas de Vitest, tres de `node --test tests/detail-media.test.mjs` y 14 casos de Playwright para Next en móvil y escritorio.
- Se comprobó la navegación de Pages sobre `docs/` y sobre el artefacto a 320, 390, 768, 1024, 1440 y 1920 px. A 390 y 1440 px se probaron también los filtros, los guardados entre pestañas, el plan y las fichas. El entorno bloqueó las descargas de Firefox y WebKit. Los comandos de generación se describen en [GitHub Pages](GITHUB-PAGES.md).
- En producción, portada, explorador, mapa, manifiesto, CSS base, JS del explorador y service worker respondieron HTTP 200 y coincidieron byte a byte con el artefacto reconstruido de `39eb61c`. Para ese mismo commit figuran [un despliegue automático](https://github.com/medinacaj/descubriendo-vzla/actions/runs/47284458258) y [el flujo de validación](https://github.com/medinacaj/descubriendo-vzla/actions/runs/47284460517). Confirmar el origen elegido en Settings antes de integrar la cadena.
- La consulta de GitHub devolvió `protected: false` para `main` y una lista vacía de reglas de repositorio visibles. Revisar la protección de rama y los controles obligatorios con el responsable del repositorio. La [revisión semanal](https://github.com/medinacaj/descubriendo-vzla/actions/runs/47955935701) permanece pendiente.

## Decisiones pendientes

1. Revisar los dos registros del Museo de los Niños de Caracas, `museo-de-los-ninos-de-caracas` y `museo-de-los-ninos-caracas`. Comparten nombre y territorio pero tienen distintas fuentes. Conservar ambas rutas hasta definir cómo redirigir la anterior, reunir la evidencia y migrar los guardados y planes.
2. Consultar fuentes editoriales actuales, conservar el historial y sustituir la selección de archivo. El campo `newsArchivedOn` registra la decisión de archivo y nunca renueva `reviewedOn` ni `checkedOn`.
3. Revisar por separado [#40](https://github.com/medinacaj/descubriendo-vzla/pull/40), que propone documentos bajo `docs/` y requiere adaptar rutas a `manual/`. [#42](https://github.com/medinacaj/descubriendo-vzla/pull/42) propone una segunda plantilla de incidencias. [#22](https://github.com/medinacaj/descubriendo-vzla/pull/22) ajusta etiquetas que ya no aparecen en el HTML generado.

Esta revisión cubre parte del marco solicitado. Siguen abiertos la evaluación completa de las secciones 0–31, la comprobación legal y editorial externa, la operación de producción y la evaluación manual de accesibilidad.
