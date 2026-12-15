# PulsoVE · actualización de la guía y la bandeja privada

El destino confirmado es **[descubriendovenezuela.pulsove.site](https://descubriendovenezuela.pulsove.site/)**. El registro del proyecto documenta una primera instalación del panel PHP. Esta entrega añade aportes ciudadanos a esa versión. La instalación de esta actualización en el servidor sigue sin verificar.

[Descargar la actualización para el panel inicial](https://github.com/medinacaj/descubriendo-vzla/archive/739bdd048fe9d5658ab2a670884f26768d8af4f8.zip) · [Ver el formulario y la bandeja](APORTES.md)

**No instalar el ZIP anterior de Incotic.** Sus enlaces apuntan a otro dominio y su salida estática omite el panel. La ampliación de reservas y pagos del [PR #57](https://github.com/medinacaj/descubriendo-vzla/pull/57) continúa separada. Esta actualización requiere una instalación existente. Evita aplicarla a una instalación con cambios posteriores en administración.

## Antes de actualizar

1. En cPanel abre **Domains** y comprueba el **Document Root** exclusivo de `descubriendovenezuela.pulsove.site`, el certificado HTTPS y la cuenta administradora activa. Verifica que PHP 8.2 y PDO SQLite ya sirven el panel y que la base está fuera de toda raíz web.
2. Compara el archivo instalado `admin/index.php` con [la revisión inicial](https://github.com/medinacaj/descubriendo-vzla/blob/03ec79b094cd083fbad552302a44fc2b1d47fb65/panel/web/admin/index.php). El SHA-256 esperado es `2890e0fb5892dcb69e879d46d41a8b0b798c14249fde8295b6a2daf2eb225b15`. Puedes obtenerlo con `sha256sum admin/index.php` desde la raíz correcta o comparar una copia local en privado. Si difiere, si ya existe la bandeja o si aparecen «Catálogo y galerías» o «Reservas y pagos», detente y concilia la versión antes de copiar archivos.
3. Haz un respaldo privado de las páginas, del panel y una copia consistente de SQLite que puedas restaurar. Revisa los nueve archivos afectados por si hay personalizaciones en el servidor. No subas la base privada, sesiones, copias ni códigos de activación a GitHub o al directorio público.

## Comprobación local de archivos

Usa Python 3.10 o posterior fuera del servidor web. En la raíz del repositorio ejecuta estos comandos con rutas a carpetas privadas. Cada carpeta empieza en el nivel que contiene `admin/`. Para la comprobación previa usa una distribución inicial intacta e independiente de la copia instalada. Si no se conserva, sigue la revisión manual anterior.

```sh
python3 -B pulsove/comprobar_aportes.py copia-instalada --original distribucion-inicial
python3 -B pulsove/comprobar_aportes.py carpeta-del-parche
```

El primer comando exige el controlador de la primera versión, la ausencia de la bandeja y siete archivos iguales a la referencia inicial. El segundo compara los nueve archivos del parche con las huellas SHA-256 de `739bdd0`. Tras instalar, repite el segundo comando sobre una copia nueva de la web. El control solo lee las nueve rutas previstas. Ignora archivos adicionales, por lo que debes copiar únicamente los indicados abajo. Ante cualquier diferencia detén la actualización y revisa las personalizaciones. La coincidencia de archivos no comprueba sesiones, permisos ni entrega de mensajes.

Para probar el comprobador ejecuta `python3 -B -m unittest discover -s pulsove -p test_comprobar_aportes.py`.

## Instalación con File Manager

Extrae el ZIP fuera de la raíz pública. Abre la carpeta `descubriendo-vzla-739bdd048fe9d5658ab2a670884f26768d8af4f8`. En la raíz del subdominio actualiza solo estos archivos, conservando sus rutas. **Fusiona el contenido de los directorios. Conserva los demás archivos de cada carpeta.**

1. Copia `admin/aportes.php` y después `admin/index.php`. Confirma que se abre el panel y que la cuenta administradora ve **Aportes privados**.
2. Copia `js/contribute.js`, `contribute.css`, `privacidad/index.html`, `politica-editorial/index.html`, `contribuir/index.html` e `index.html`. La portada conserva las funciones de la primera versión y omite las seis tarjetas repetidas.
3. Copia `sw.js` al final. Si existe caché en el servidor, renueva los archivos de la guía y excluye las respuestas de `/admin/`. Mantén privado el acceso a la base de datos de la cuenta.

No hace falta configurar un correo, un proveedor de formularios ni una base adicional. No se modifica el DNS. El panel crea la tabla de aportes al abrir la bandeja o aceptar una solicitud.

## Comprobación y vuelta atrás

En una ventana privada abre [Aportar](https://descubriendovenezuela.pulsove.site/contribuir/) y comprueba que se puede copiar sin enviar. Con autorización del responsable usa un mensaje de prueba sin datos personales. Comprueba que aparece solo en [Aportes privados](https://descubriendovenezuela.pulsove.site/admin/?v=aportes), pasa a revisados y se puede eliminar. Revisa también portada, mapa, catálogo y directorio. Si falla el cambio, restaura los archivos respaldados y renueva la caché. Conserva las respuestas recibidas entre tanto. No sobrescribas la base con una copia anterior sin conciliar los cambios.

## Regenerar y ensayar en local

Desde un clon completo con Node 24, npm, Python 3.10 o posterior y Git, conserva las revisiones fijadas del panel y del servidor de pruebas. Si faltan, recupera el historial de la rama del panel con `git fetch origin despliegue/panel-pulsove-1412`. No es necesario fusionarla.

```sh
npm ci
python3 -B pulsove/generar.py
bash pulsove/verificar.sh
git diff --exit-code -- docs/ content/
```

El generador reconstruye `work/hosting/` para PulsoVE, superpone en una carpeta temporal el panel inicial de `03ec79b` y genera `work/aportes-pulsove.zip` con nueve archivos en la raíz del ZIP local. El ZIP de GitHub tiene la carpeta adicional descrita antes. La prueba requiere Playwright de Python, Chromium, OpenSSL y acceso al registro npm. Usa PHP 8.2 en WebAssembly, SQLite en memoria, un puerto local y cuentas sintéticas. El navegador se puede indicar en `CHROMIUM`. GitHub Pages conserva su distribución independiente. La integración del código no instala el ZIP en cPanel.
