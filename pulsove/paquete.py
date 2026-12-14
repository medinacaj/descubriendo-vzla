"""Genera solo los archivos de la actualización. La entrada es una copia sin datos."""
import hashlib
import re
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOMAIN = 'https://descubriendovenezuela.pulsove.site/'
V1 = '2890e0fb5892dcb69e879d46d41a8b0b798c14249fde8295b6a2daf2eb225b15'
REVIEW = 'e7b9b3cca4940f269f9b4d06c84cb5c7f232aaf41d508d8fff37b2323206310f'


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Revisa la plantilla antes de actualizar ({old[:55]})')
    return text.replace(old, new)


def link_panel(controller):
    hook = "define('PULSOVE_APORTES', true); require __DIR__.'/aportes.php'; exit;"
    # El formulario público usa un token distinto del de administración.
    owner = "$owner=$user&&$user['role']==='admin';"
    action = "$action=$post?val('action',24):'';"
    csrf = "if($post&&!hash_equals($_SESSION['csrf'],val('csrf',64)))"
    if not controller.index(owner) < controller.index(csrf) < controller.index(action):
        raise ValueError('Ha cambiado el orden de validación del panel')
    controller = replace_once(controller, owner, owner + "\nif($view==='aportar'){" + hook + "}")
    controller = replace_once(controller, action, action + "\nif($view==='aportes'){" + hook + "}")
    anchor = '<a href="/admin/#solicitudes">Solicitudes</a>'
    return replace_once(controller, anchor, '<a href="/admin/?v=aportes">Aportes privados</a>' + anchor)


def form_pages(html):
    html = html.replace(
        'Prepara y copia un borrador para proponer un lugar, corregir información o documentar una fuente.',
        'Envía propuestas, correcciones y fuentes a la bandeja privada de la guía.')
    html = replace_once(html, 'Prepara los detalles y copia el texto para conservarlo.',
                        'Comparte los detalles para que podamos revisar la ficha.')
    html = replace_once(html,
        '<strong>El envío está temporalmente desactivado.</strong> Tu borrador se queda en este dispositivo. El equipo de la guía no lo recibe.',
        '<strong>Tu aporte es privado.</strong> Solo lo recibe la administración de la guía. No se publica automáticamente.')
    html = replace_once(html, 'Para preparar y copiar un borrador, activa JavaScript.',
                        '<a href="/admin/?v=aportar">Abrir el formulario sin JavaScript</a>')
    html = replace_once(html, 'aria-label="Borrador de propuesta o corrección"',
                        'method="post" action="/admin/?v=aportar" aria-label="Propuesta o corrección"')
    for field, name in [('type','kind'), ('place','place'), ('region','region'),
                        ('source','source'), ('message','message')]:
        key = f'id="contribution-{field}"'
        html = replace_once(html, key, key + f' name="{name}"')
    copy = '<button id="copy-contribution" class="button" type="submit">Copiar borrador</button>'
    send = '<button id="send-contribution" class="button" type="submit" hidden>Enviar aporte</button>'
    consent = '''<div hidden><input name="website" type="text" tabindex="-1" autocomplete="off"></div>
      <label class="aportes-consent"><input name="consent" type="checkbox" value="1">
        Autorizo la revisión privada de este aporte y su conservación durante 90 días.</label>'''
    note = r'<p class="contribution-hint"(?: data-vem="[a-z0-9]+")?>Copia el texto antes de cerrar la página\. La guía no guarda los borradores\.</p>'
    html, changes = re.subn(note, consent, html)
    if changes != 1:
        raise ValueError('Revisa el aviso de privacidad del formulario')
    html = replace_once(html, copy, send + '\n        ' + copy)
    # Usar los mismos campos y opciones cuando el navegador no ejecuta scripts.
    form = html[html.index('<form id="contribution-form"'):].split('</form>', 1)[0]
    if '<?' in form or form.count('<form') != 1:
        raise ValueError('Formulario inesperado')
    form = replace_once(form, ' autocomplete="off" hidden>', ' autocomplete="off">')
    form = replace_once(form, 'name="consent"', 'name="consent" required')
    form = replace_once(form, send, send.replace(' hidden>', '>'))
    form = replace_once(form, copy, '<input type="hidden" name="token" value="<?=h($token)?>">')
    return html, form.split('<p id="contribution-status"', 1)[0] + '</form>'


def build(site, out, test_only=False):
    site, out = site.resolve(), out.resolve()
    if out.is_relative_to(site) or out.suffix != '.zip':
        raise ValueError('Guarda el ZIP fuera de la web')

    def read(name):
        path = site / name
        if path.is_symlink() or not path.resolve().is_relative_to(site):
            raise ValueError('Ruta no admitida')
        return path.read_text(encoding='utf-8')

    def source(name):
        return (HERE / name).read_text(encoding='utf-8')

    version = hashlib.sha256((site/'admin/index.php').read_bytes()).hexdigest()
    if version != (REVIEW if test_only else V1):
        raise ValueError('Panel distinto de la versión prevista. Conserva sus cambios antes de integrar.')
    result = {}
    for path in ['index.html','contribuir/index.html','politica-editorial/index.html','privacidad/index.html']:
        text = read(path)
        if f'rel="canonical" href="{DOMAIN}{path.removesuffix("index.html")}"' not in text:
            raise ValueError('Dominio o ruta incorrectos en ' + path)
        result[path] = text
    if 'independent-title' in result['index.html'] or 'src="/guia.js"' not in result['index.html']:
        raise ValueError('Falta la portada simplificada con la extensión del panel')
    if ('src="/catalog.js"' in result['index.html']) != test_only:
        raise ValueError('La versión de la portada no coincide con el panel')

    result['admin/index.php'] = link_panel(read('admin/index.php'))
    result['contribuir/index.html'], native = form_pages(result['contribuir/index.html'])
    result['admin/aportes.php'] = replace_once(source('aportes.php'), '<!-- FORMULARIO_SIN_JS -->', native)
    js = replace_once(read('js/contribute.js'), '    const body = [', '''    if (event.submitter?.id === "send-contribution") {
      await enviarAporte(form, status, manual);
      return;
    }
    const body = [''')
    js = replace_once(js, '  form.hidden = false;', '''  const send = form.querySelector("#send-contribution");
  if (send) send.hidden = false;
  form.hidden = false;''')
    result['js/contribute.js'] = source('aportes.js') + '\n' + js
    result['contribute.css'] = read('contribute.css') + source('aportes.css')
    result['politica-editorial/index.html'] = replace_once(result['politica-editorial/index.html'],
        'preparar una propuesta o solicitud de corrección o retirada</strong></a>. El envío de aportes está temporalmente desactivado.',
        'enviar una propuesta o solicitar una corrección o retirada</strong></a>. La administración revisa cada aporte en privado.')
    result['privacidad/index.html'] = replace_once(result['privacidad/index.html'],
        'solo prepara un borrador en tu navegador. No lo envía, publica ni guarda en el sitio.',
        'guarda el tipo de aporte, el lugar, la zona, la fuente y el mensaje en una bandeja privada si autorizas el envío. '
        'Solo la administración puede revisarlo. No pedimos tu correo ni publicamos el mensaje. '
        'Los aportes se eliminan a los 90 días al recibir otro aporte o abrir la bandeja. '
        'Para limitar envíos se usa una cookie de sesión y una huella de la dirección de red con vigencia de 15 minutos.')
    worker = read('sw.js')
    if not worker.startswith('const BASE="/";') or '"admin/' in worker:
        raise ValueError('Revisar el alcance de la caché')
    worker, n = re.subn('const REVISION="[a-f0-9]{24}";', 'const REVISION="";', worker)
    if n != 1:
        raise ValueError('Revisión de caché inesperada')
    digest = hashlib.sha256(worker.encode())
    for path, text in sorted(result.items()):
        digest.update((path + '\0' + text + '\0').encode())
    result['sw.js'] = worker.replace('const REVISION="";', f'const REVISION="{digest.hexdigest()[:24]}";')
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
        for name, text in sorted(result.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 14, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, text.encode(), compress_type=zipfile.ZIP_DEFLATED)
    print('Solo pruebas del panel ampliado' if test_only else 'Panel inicial de PulsoVE', len(result), 'archivos')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Uso: python3 pulsove/paquete.py COPIA_DEL_SITIO SALIDA.zip')
    build(Path(sys.argv[1]), Path(sys.argv[2]))
