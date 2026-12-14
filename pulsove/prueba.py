"""Usar solo con el servidor PHP WASM local recién iniciado y su SQLite en memoria."""
import os
import secrets
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = 'https://127.0.0.1:8443'
PUBLIC = BASE + '/contribuir/'
API = BASE + '/admin/?v=aportar&formato=json'
INBOX = BASE + '/admin/?v=aportes'


def exercise(browser):
    def page(width=1280, js=True):
        ctx = browser.new_context(ignore_https_errors=True, java_script_enabled=js,
                                  viewport={'width': width, 'height': 880})
        return ctx.new_page()

    owner, visitor, editor = page(), page(390), page(390)
    for p in [owner, visitor, editor]:
        p.set_default_timeout(6000)
    assert visitor.request.get(API).status == 503
    assert visitor.request.get(INBOX).status == 403
    owner.goto(BASE + '/admin/')
    owner.locator('[name=token]').fill(Path('temp-code').read_text().strip())
    owner.locator('[name=name]').fill('prueba-local')
    owner.locator('[name=pass]').fill(secrets.token_hex(14))
    owner.get_by_role('button', name='Crear administrador').click()
    expect(owner.get_by_role('link', name='Aportes privados')).to_be_visible()
    secret = secrets.token_hex(14)
    owner.locator('#equipo details').first.locator('summary').click()
    owner.locator('#equipo [name=name]').fill('editor-local')
    owner.locator('#equipo [name=pass]').first.fill(secret)
    owner.get_by_role('button', name='Crear editor').click()
    editor.goto(BASE + '/admin/')
    editor.locator('[name=name]').fill('editor-local')
    editor.locator('[name=pass]').fill(secret)
    editor.get_by_role('button', name='Entrar').click()
    expect(editor.get_by_role('link', name='Crear contenido')).to_be_visible()
    expect(editor.get_by_role('link', name='Aportes privados')).to_have_count(0)
    assert editor.request.get(INBOX).status == 403
    print('Acceso de administración y separación de roles OK')

    visitor.goto(PUBLIC)
    form = visitor.locator('#contribution-form')
    send = visitor.get_by_role('button', name='Enviar aporte')
    status = visitor.locator('#contribution-status')
    expect(send).to_be_visible()
    assert visitor.locator('a[href^="mailto:"],a[href*="/issues"],input[type=email]').count() == 0
    sent = []
    visitor.on('request', lambda r: sent.append(r.method) if r.url.startswith(API) else None)
    form.locator('[name=kind]').select_option(label='Corregir información')
    form.locator('[name=place]').fill('Río Caribe')
    form.locator('[name=region]').fill('Sucre')
    form.locator('[name=source]').fill('https://example.org/guia')
    text = 'Aporte exclusivo de la prueba local.\nSegunda línea con ñ & café.'
    form.locator('[name=message]').fill(text)
    visitor.get_by_role('button', name='Copiar borrador').click()
    send.click()
    expect(status).to_contain_text('Autoriza')
    assert not sent
    form.locator('[name=consent]').check()
    visitor.context.set_offline(True)
    send.click()
    expect(status).to_contain_text('No pudimos confirmar')
    expect(form.locator('[name=message]')).to_have_value(text)
    visitor.context.set_offline(False)
    send.click()
    expect(status).to_contain_text('Aporte recibido')
    expect(form.locator('[name=message]')).to_have_value('')
    assert sent.count('POST') == 1
    assert visitor.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert visitor.request.get(INBOX).status == 403
    assert text not in visitor.request.get(BASE+'/admin/?v=feed').text()
    public_session = visitor.request.get(API)
    assert 'no-store' in public_session.headers['cache-control']
    assert set(public_session.json()) == {'token'}
    data = dict(token=public_session.json()['token'], kind='Corregir información', place='Río Caribe',
                region='Sucre', source='https://example.org/guia', message=text, consent='1')
    assert visitor.request.post(API, form=data).json() == {'received': True}
    print('Copia local, envío con autorización y conexión interrumpida OK')

    owner.get_by_role('link', name='Aportes privados').click()
    expect(owner.get_by_role('heading', name='Río Caribe')).to_have_count(1)
    expect(owner.locator('section')).to_contain_text('Segunda línea con ñ & café.')
    expect(owner.get_by_role('link', name='Pendientes (1)')).to_be_visible()
    assert 'no-store' in owner.request.get(INBOX).headers['cache-control']
    assert owner.request.post(INBOX+'&id=1', form={'csrf':owner.request.get(API).json()['token'],
                               'action':'revisar'}).status == 403
    owner.get_by_role('button', name='Marcar como revisado').click()
    owner.get_by_role('link', name='Revisados (1)').click()
    owner.get_by_role('button', name='Volver a pendientes').click()
    owner.get_by_role('link', name='Pendientes (1)').click()
    owner.locator('details summary').first.click()
    owner.locator('[name=confirmar]').check()
    owner.get_by_role('button', name='Eliminar definitivamente').click()
    expect(owner.get_by_text('No hay aportes pendientes.')).to_be_visible()
    print('Un único registro tras reintento, revisión, reapertura y borrado confirmado OK')

    plain = page(320, False)
    plain.goto(PUBLIC)
    plain.get_by_role('link',name='Abrir el formulario sin JavaScript').click()
    plain.locator('[name=place]').fill('Boconó')
    plain.locator('[name=message]').fill('Fuente de prueba, sin JavaScript')
    plain.locator('[name=consent]').check()
    plain.get_by_role('button',name='Enviar aporte').click()
    expect(plain.get_by_role('heading', name='Aporte recibido')).to_be_visible()
    owner.reload()
    expect(owner.get_by_role('heading', name='Boconó')).to_be_visible()
    owner.set_viewport_size({'width': 320, 'height': 840})
    assert owner.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print('Formulario sin JavaScript y bandeja móvil OK')
    assert visitor.request.post(API, form={**data, 'consent': ''}).status == 422
    assert visitor.request.post(API, form={**data, 'source': 'texto sin enlace'}).status == 422
    assert visitor.request.post(API, form=data).status == 429
    print('Consentimiento, validación de la fuente y límite por dirección OK')


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            exercise(browser)
        finally:
            browser.close()
