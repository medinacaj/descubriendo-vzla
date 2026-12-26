# Publicación y pendientes de administración

> **26 de diciembre de 2026.** El propietario decidió retirar GitHub Pages. El sitio se publica solo en [descubriendovenezuela.pulsove.site](https://descubriendovenezuela.pulsove.site/) con [`v2/`](../v2/README.md). Lo que sigue se conserva como referencia.

## Sitio público

Compartir [Venezuela en el Mapa](https://medinacaj.github.io/descubriendo-vzla/). El 12 de diciembre de 2026 la API de Pages indicaba la rama `main` y el directorio `/docs`. También existe el flujo de Actions. Comprobar el estado de ambos y comparar la portada, el sitemap y el trabajador de servicio con el contenido del commit integrado. La [publicación de #52](https://github.com/medinacaj/descubriendo-vzla/actions/runs/48912976877) pasó las pruebas y la comprobación de la portada pública.

`node scripts/stage-pages.mjs` comprueba la paridad de los archivos públicos con los de la rama. Las instrucciones operativas y los datos de desarrollo quedan fuera del artefacto.

## Recuperar los enlaces anteriores

El cambio de nombre del repositorio mantiene las redirecciones de GitHub para Git. La URL de Pages `/descubriendovenezuela/` devuelve 404. El sitio de proyecto solo controla `/descubriendo-vzla/`. Reutilizar el nombre del repositorio antiguo rompería la redirección de los remotos Git.

1. Comprobar con el propietario si ya existe el sitio de usuario `medinacaj/medinacaj.github.io`, cuál es su origen de publicación y si hay contenido o dominio propio en uso. El acceso de la integración a la creación de repositorios devolvió HTTP 403.
2. Preparar en una copia limpia de este proyecto con Node 24 y Chromium para Playwright. Para otro Chromium, indicar su ruta en `CHROMIUM_PATH`.

```sh
npm ci
npm run build:pages
node scripts/stage-pages.mjs
node scripts/legacy-pages.mjs
node scripts/test-legacy-pages.mjs
```

3. El generador exige un directorio de salida nuevo. Verifica el destino de cada enlace con la URL canónica. Las pruebas locales simulan el destino y cubren portada, mapa, explorador, región y museo con y sin JavaScript. El navegador conserva los parámetros y el fragmento con JavaScript.
4. Con permiso del propietario, añadir solo el subdirectorio `work/legacy-pages/descubriendovenezuela/` a la raíz pública del sitio de usuario. Revisar los posibles conflictos antes de integrarlo. Conservar la portada, la configuración y las demás rutas del sitio de usuario.
5. Verificar con un navegador la [portada anterior](https://medinacaj.github.io/descubriendovenezuela/) y una [búsqueda](https://medinacaj.github.io/descubriendovenezuela/explorar/?q=coro). Son páginas HTML de traslado. Pages no permite configurar respuestas HTTP 301 arbitrarias.

## Protección de main

La consulta de GitHub indicó que `main` seguía sin protección. Crear reglas devolvió HTTP 403. Se preparó [una propuesta de reglas](../deploy/proteger-main.json) que impide borrados y actualizaciones forzadas, exige PR, conversaciones resueltas y la validación de Actions sobre una rama al día. Permite trabajar a un propietario único sin exigir la aprobación de otro revisor.

Antes de activarla, comprobar las reglas actuales y el nombre de la tarea `validar`. El flujo de importación de fotos intenta escribir en `main` incluso cuando se ejecuta manualmente desde otra rama. Para mantener la protección, importar y regenerar las fotos en una rama de trabajo local y abrir un PR con los cambios completos. Usar una cuenta con permisos de administración y crear la regla solo si falta.

```sh
gh api repos/medinacaj/descubriendo-vzla/rulesets
gh api --method POST repos/medinacaj/descubriendo-vzla/rulesets --input deploy/proteger-main.json
gh api repos/medinacaj/descubriendo-vzla/rules/branches/main
```

## Contenido, buscadores y pruebas

- Revisar la [lista de fotos pendientes](FOTOS-PENDIENTES.md). Verificar cada fotografía antes de importarla.
- Las seis noticias del 9 de noviembre permanecen en el archivo. FILVEN y DiverFest ya pasaron. Mantener la alerta de vigencia hasta disponer de una nueva selección con fuentes y revisión humana.
- Verificar en [Search Console](https://search.google.com/search-console) la propiedad del prefijo exacto del sitio. Enviar el [sitemap](https://medinacaj.github.io/descubriendo-vzla/sitemap.xml) y revisar una ficha, la portada y la página de privacidad. Google consulta `/robots.txt` en la raíz del host. La ruta del proyecto no controla ese archivo de raíz. La presencia en el sitemap no garantiza indexación.
- Comprobar en teléfono real la búsqueda, el mapa, el enlace comercial y la recarga sin conexión. Revisar teclado, lector de pantalla y zoom. Las mediciones de laboratorio y las pruebas automáticas con axe y los motores de navegador tienen alcance limitado. Consultar métricas de campo cuando haya muestras suficientes.

## Servidor y dominio

Mantener Pages para la guía pública. Para administración con persistencia, evaluar un servidor Linux propio con acceso restringido y copias probadas. El [ejemplo de despliegue](../deploy/compose.yaml) usa Next.js y PostgreSQL 17 con PostGIS 3.5 en red interna, un volumen y escucha local en el puerto 3100. Preparar un entorno de prueba independiente, proxy HTTPS, secretos y origen exacto. Verificar migración, restauración y acceso editorial antes de exponer el panel. Evitar cuentas DEMO y mantener la indexación de este entorno desactivada.

Para un dominio opcional, `venezuelaenelmapa.com` coincide con la marca visible y `descubriendovzla.com` con el nombre del proyecto. Quedan por verificar disponibilidad, renovación y coste. No se contrató ningún servicio. Antes de cambiar la URL, adaptar el prefijo, las canónicas, los recursos, el manifiesto y el trabajador de servicio. Comprobar también los enlaces antiguos y la propiedad del dominio.
