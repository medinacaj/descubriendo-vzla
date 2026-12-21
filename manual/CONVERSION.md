# Solicitud y conversión · 20 de diciembre de 2026

Base 203807e02def2dca0b46f23546497c2990506970, publicación de #73 verificada en el alojamiento. [Revisión de este incremento](https://github.com/medinacaj/descubriendo-vzla/pulls?q=is%3Apr+head%3Amejora%2Fconversion-20261220).

- La guía abre la solicitud con una de las cuatro opciones. La elección se puede modificar. El parámetro modalidad solo afecta a la selección inicial. El servidor sigue validando cada envío.
- El resumen muestra el espacio y el precio que presenta el formulario. Funciona sin transmitir datos del formulario y el envío se conserva si el navegador desactiva JavaScript.
- En Publicidad y pagos, seleccionar el mes en que se recibió la solicitud. El porcentaje indica cuántas solicitudes de modalidades comerciales conservan un abono confirmado. Las gratuitas, cortesías e intercambios se excluyen. Las reembolsadas permanecen en el denominador. Los períodos anteriores pueden cambiar al resolver gestiones pendientes. Los importes por mes de movimiento permanecen en el informe existente.
- Sin cambios de tarifas, cuentas ni tablas. Ningún píxel de seguimiento. No se mide la conversión de visitantes únicos.

## Operación

Usar Python 3.11 desde un directorio privado nuevo con panel/visibility.py, panel/conversion.py y panel/conversion/. Ejecutar panel/conversion.py con verify, apply y status en orden. Comprobar el respaldo antes de salir. rollback solo acepta la versión íntegra. No regenerar el manifiesto en el servidor. En el siguiente empaquetado aplicar esta capa después de #73.

Prueba aislada sobre las cinco rutas del manifiesto y panel PHP del repositorio, con catálogo vacío y usuarios temporales. Se adaptó commerce_checks.py para comprobar las cuatro modalidades, el cambio de selección, el parámetro inválido, autorización, transferencias, devolución, anuncio gratuito y mes sin solicitudes. Anchos de 320, 390, 768 y 1440 px. Se omitió el recorrido cartográfico ajeno al formulario. La CI de GitHub valida por separado Next y Pages. Pendiente al redactar la confirmación de publicación.
