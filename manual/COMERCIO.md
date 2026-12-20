# Publicidad por transferencia · Venezuela en el Mapa

Entrega sobre `63ccc4f` de PulsoVE. Las marcas ✅ corresponden a pruebas aisladas en PHP, SQLite y Chromium. La activación del dominio se comprueba por separado.

## Glosario de avances

| Fase | Resultado | Estado |
|---|---|---|
| 01 · Infraestructura | Copia consistente antes de cambiar archivos, integridad, permisos y reversión del código | ✅ Ensayo local. Falta comprobar el servidor y sus tareas programadas |
| 02 · Anuncios | Gratuita, Destacada, Premium y Patrocinador. Tarifas retirables y condiciones por propuesta | ✅ Probado con datos ficticios. Tarifas reales sin configurar |
| 03 · Transferencias | Código privado, imagen, observaciones, conciliación, publicación y registro de devolución total | ✅ Probado sin movimientos reales |
| 04 · Directorio | Fichas por categoría y localidad, enlace, WhatsApp, horario, foto autorizada, suspensión y reactivación | ✅ Probado en el directorio comercial |
| 05 · Diseño | Formulario y gestión comercial a 320, 390, 768 y 1440 píxeles | ✅ Sin desborde en las vistas probadas. Pendiente revisión global |
| 06 · Mapas | Integración de las nuevas fichas con el Atlas | ⏳ Pendiente |
| 07 · Estadísticas | Visitas, clics, vencimientos, importes por moneda y CSV | ✅ Pruebas básicas. Pendientes informes por período |
| 08 · Seguimiento | Solicitud, acuerdo, revisión y estados del anuncio | ✅ Flujo básico. Pendientes recordatorios |
| 09 · Contenido y buscadores | Rutas públicas indexables de empresas | ⏳ Las vistas actuales del panel mantienen noindex |
| 10 · Idiomas | Traducción de la experiencia comercial | ⏳ Pendiente |

## Operación

1. En **Publicidad y pagos → Tarifas y cuentas** registrar solo importes, moneda de tres letras, duración y datos de recepción autorizados. Hasta entonces se muestra «A convenir». Retirar una tarifa conserva las propuestas ya aprobadas.
2. El anunciante entra por **Publica tu anuncio** y guarda el código que aparece una vez. Lo escribe en **Consultar solicitud** para revisar la respuesta durante 90 días. El contacto se gestiona desde Solicitudes. No se envían avisos automáticos.
3. Administración comprueba la identidad, los permisos, las fechas y el cupo antes de aprobar. Los acuerdos gratuitos, de cortesía o intercambio se registran por separado. La cuenta de destino solo se muestra al aprobar una transferencia y consultar con el código.
4. Para informar un abono se requiere fecha, referencia, importe exacto e imagen JPEG o PNG de hasta 2 MB y 5 megapíxeles con datos ajenos ocultos. El equipo contrasta el ingreso en el banco. Puede pedir una corrección o confirmar el abono. La imagen se retira al resolver la revisión. El código, el contacto y los comprobantes pendientes se depuran al pasar 90 días durante mantenimiento o actividad del panel. La depuración cierra las solicitudes sin resolver. Conciliar los pendientes antes de ese plazo.
5. Publicar requiere una segunda acción. Revisar los datos públicos, el período y la autorización de imagen. La ficha gratuita usa el directorio. Las campañas comparten el límite de tres espacios simultáneos por ubicación. La visibilidad depende de las fechas de Caracas. El pago de publicidad es independiente de las reservas.
6. Suspender oculta la ficha, la foto y la campaña. Reactivar vuelve a comprobar el cupo. Registrar un reembolso total exige haber devuelto antes el dinero por fuera del sitio. Los clics miden interacciones y pueden repetirse.

## Instalación privada y recuperación

El paquete incremental solo sirve para la instalación ampliada con aportes posterior al PR #68. El ZIP contiene siete archivos web. Mantener instalador, paquete, copias y datos fuera del directorio público. Requiere Python 3.10 o superior con SQLite, PHP con PDO SQLite y GD con JPEG y PNG. Revisar límites de carga y programación de mantenimiento. Comprobar que la ruta del dominio coincide con la del instalador. Si el sitio difiere, conciliar los cambios antes de preparar otra entrega.

Para reproducir las pruebas desde la raíz del repositorio con las dependencias del panel y una copia estática preparada, ejecutar:

```sh
bash panel/verify.sh work/hosting
python3 -B panel/commerce_release.py build /ruta/privada/entrega.zip --site /ruta/privada/referencia
```

La referencia contiene el aviso de privacidad del dominio previo a la actualización. Cada nueva compilación genera su propia suma. El ZIP ensayado el 20 de diciembre tiene SHA-256 `26b8f9edc1bedb41d4545b7a5f4526f76ecf8e62e6fe4ba9ac122bd9b663c32e`.

Desde una carpeta privada de la cuenta del alojamiento, con el instalador y el paquete ensayado, usar una carpeta de respaldo nueva.

```sh
sha=26b8f9edc1bedb41d4545b7a5f4526f76ecf8e62e6fe4ba9ac122bd9b663c32e
python3 -B commerce_release.py apply Venezuela-en-el-Mapa-Comercio.zip --sha "$sha" --backup ./previo-comercio
```

Verificar por HTTPS el formulario, Hospedajes, privacidad, el directorio, el acceso restringido a recibos, la bandeja de aportes y la administración. Dejar vacías las tarifas hasta recibir los datos autorizados. Para revertir el código en esa misma carpeta usar:

```sh
python3 -B commerce_release.py rollback Venezuela-en-el-Mapa-Comercio.zip --sha "$sha" --backup ./previo-comercio
```

La reversión conserva la base actual, las tablas adicionales y las entradas creadas. Si hay campañas activas, suspenderlas antes de revertir. Proteger los respaldos y revisar su retención. Evitar restaurar una base antigua encima de registros posteriores.
