# Cómo retomar el proyecto

1. Confirmar el ID de repositorio 1445188413, el SHA de main, las ramas, los PR abiertos y los resultados de Actions. Revisar el estado local antes de integrar cambios.
2. Leer [memoria](MEMORIA_OPERATIVA.md), [decisiones](DECISIONES.md), [reglas](../AGENTS.md) y [operación de Pages](GITHUB-PAGES.md).
3. Revisar los pendientes de la [auditoría #36](https://github.com/medinacaj/descubriendo-vzla/issues/36). Contrastar la versión pública con el artefacto del SHA publicado. Verificar por separado redirecciones, fuentes y vigencia.
4. Probar con cuentas y bases desechables. Consultar el [README](../README.md) antes de ejecutar pruebas editoriales.

La [instrucción de noviembre](history/CONTINUIDAD_NUEVA_SESION-2026-11-26.md) corresponde a una sesión anterior.

Para la entrega de diciembre, revisar la rama `entrega/catalogo-y-continuidad` basada en `15c9659`. Verificar en la web que la búsqueda del museo devuelve una ficha y que su enlace anterior lleva a la ficha canónica. Seguir la [guía de publicación](PUBLICACION.md) para la URL anterior, los permisos y las comprobaciones externas.

Para los aportes, partir del [PR #53](https://github.com/medinacaj/descubriendo-vzla/pull/53) integrado en `7b75ae8` y comprobar el estado de `mejora/aportes-por-correo`. La dirección pública se configura en `scripts/contribution-page.mjs`. Al modificar el formulario, regenerar Pages y verificar en `/contribuir/` el destinatario, el texto copiado y el acceso sin JavaScript. Mantener las pruebas sin envíos reales.
