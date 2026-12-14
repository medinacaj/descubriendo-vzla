# Recepción de aportes sin publicar el buzón

## PulsoVE

Tras [instalar la actualización del panel inicial](HOSTING.md), **Aportar o corregir** permite proponer un lugar, corregir información, aportar una fuente o pedir una retirada. La persona indica el lugar, escribe su mensaje y, si lo desea, añade la localidad y un enlace público. **Copiar borrador** conserva el texto localmente. **Enviar aporte** pide autorización y confirma la recepción solo cuando el servidor la registra. No se solicita correo ni se envían notificaciones.

![Formulario de aportes en la prueba local](screenshots/aportes-pulsove.png)

En **Panel → Aportes privados**, solo las cuentas administradoras activas pueden consultar los pendientes, marcarlos como revisados, reabrirlos o eliminarlos con confirmación. Los editores y visitantes no ven la bandeja. La revisión no publica el contenido ni modifica fichas. Comprueba siempre las fuentes y permisos. La captura usa un ejemplo ficticio.

![Bandeja privada con datos de prueba](screenshots/bandeja-pulsove.png)

Los mensajes quedan en una tabla separada de la base privada del panel y se depuran al recibir aportes o abrir la bandeja una vez transcurridos 90 días. No hay un trabajo programado. Mantén también las copias privadas sujetas a un plazo de conservación. El límite de cinco intentos por dirección de red cada quince minutos usa el mecanismo existente del panel. Una repetición idéntica en la misma sesión no duplica la entrada.

## GitHub Pages y canales externos opcionales

La copia estática de la guía se sirve desde GitHub Pages. La persona que visita [Aportar o corregir](https://medinacaj.github.io/descubriendo-vzla/contribuir/) puede copiar un borrador local. Para recibir respuestas se necesita un formulario publicado y controlado por el responsable de la guía. El alojamiento del formulario y las notificaciones se gestionan en el proveedor.

## Configuración del proveedor

- En Google Forms, publicar el formulario para responder mediante enlace. En la configuración, mantener desactivados el resumen público de respuestas, la recopilación de correo y la restricción a una sola respuesta. Comprobar los permisos de edición y activar los avisos desde la cuenta del equipo. Si el instalador ya creó el aviso, evitar duplicarlo.
- En OpnForm, usar el formulario publicado, mantener privados los resultados y configurar las notificaciones en el panel del propietario. No compartir enlaces de borrador o administración.
- En ambos casos, abrir el enlace en una ventana sin sesión y verificar que permite responder, que no se ve el destinatario y que no aparece el resumen de otras personas. Confirmar en privado que el aviso llega al buzón previsto antes de dar por verificada la entrega. No enviar pruebas reales sin autorización.

El formulario debe cubrir el tipo de aporte, el lugar y la descripción. La localidad y la fuente pública son opcionales. Evitar datos privados y ubicaciones sensibles.

## Conectar la guía

En [la configuración](../content/contribution-channel.json), sustituir únicamente el valor de `responseUrl` por la URL pública de respuesta. Usar el enlace completo de Google Forms terminado en `/viewform` o el de OpnForm con ruta `/forms/` y el identificador público. Si se recibe un enlace corto, confirmar el destino completo antes de configurarlo.

La URL es pública. Nunca guardar en el repositorio el buzón, credenciales, tokens, URL de edición, enlaces con respuestas rellenadas ni respuestas reales. La validación comprueba el formato del enlace. Los permisos y el estado de recepción se comprueban en el proveedor.

```sh
npm run build:pages
node scripts/stage-pages.mjs
npm run test:pages
PAGES_TEST_ARTIFACT=1 npm run test:pages
```

El generador actualiza la página de aportes, la política editorial, la privacidad y la revisión de caché. Verificar el cambio en esas páginas antes de publicar. El botón abre la página externa sin incluir el borrador ni la dirección de origen. El formulario externo es independiente del borrador del navegador.

Para desactivar el enlace, volver a poner `responseUrl` en `null`, regenerar y publicar. Si se necesita detener la recepción de inmediato, cerrar también el formulario en el proveedor.
