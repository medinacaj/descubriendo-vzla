"""Pruebas con el servidor PHP desechable de panel/serve.mjs. Sin red externa."""
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
import os
from PIL import Image
from playwright.sync_api import sync_playwright


def check_sales(browser, admin, origin):
    assert origin in ('https://127.0.0.1:8443', 'https://127.0.0.1:8543')
    base=origin+'/admin/'
    today=datetime.now(ZoneInfo('America/Caracas')).date().isoformat()
    public=browser.new_page(ignore_https_errors=True,service_workers='block',viewport={'width':390,'height':840})
    public.set_default_timeout(4000)
    errors=[]
    for tab in (public,admin):
        tab.on('pageerror',lambda e:errors.append(str(e)))
        tab.on('response',lambda r: errors.append(r.status) if r.status>=500 else None)
    def go(p,path):
        r=p.goto(base+'?v='+path)
        assert r.status==200,(r.status,p.locator('body').inner_text()[:95])
    def click(p,action):
        p.locator('button[value="'+action+'"]').click()
        assert 'Servicio temporalmente' not in p.locator('body').inner_text()
    def fill(p,**values):
        for k,v in values.items():
            p.locator('[name='+k+']').fill(v)
    def screen(p,name):
        for w in [320,390,768,1440]:
            p.set_viewport_size({'width':w,'height':870})
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(name,w)
            if os.getenv('VEM_SCREEN') and w in [390,1440]:
                p.screenshot(path=name+str(w)+'.jpg',quality=80,full_page=True)
        p.set_viewport_size({'width':390,'height':840})
    go(public,'anunciar')
    assert public.locator('[name=fax]').is_hidden()
    screen(public,'anuncios')
    go(public,'anunciar&espacio=hospedajes')
    assert public.locator('[name=plan]').input_value()=='3'
    assert public.locator('[name=tier]:checked').input_value()=='premium'
    screen(public,'hospedajes')
    go(public,'anunciar')
    assert 'Sin costo' in public.locator('body').inner_text()
    assert 'A convenir' in public.locator('body').inner_text()
    for path in ['comercio','ventas','recibo&id=1']:
        assert public.request.get(base+'?v='+path).status==403
    go(admin,'comercio')
    detail=admin.locator('details').filter(has_text='Destacada')
    detail.locator('summary').click()
    for k,v in [('amount','23,05'),('currency','EUR'),('days','30'),('instructions','Beneficiario de prueba ficticio')]:
        detail.locator('[name='+k+']').fill(v)
    detail.locator('button[value=rate]').click()
    assert 'EUR 23,05' in admin.locator('body').inner_text()
    def create(tier,company):
        go(public,'anunciar')
        assert 'Beneficiario de prueba' not in public.content()
        public.locator('input[value="'+tier+'"]').check()
        fill(public,company=company,area='Mérida',email='anuncio@example.invalid')
        public.locator('[name=sector]').select_option('1')
        public.locator('form button').click()
        assert public.locator('[name=consent]:invalid').count()==1
        public.locator('[name=consent]').check()
        public.locator('form button').click()
        code=public.locator('code').inner_text()
        assert len(code)==32 and code not in public.url
        go(admin,'comercio')
        admin.get_by_role('link',name=company).click()
        return code,admin.url.split('id=')[-1]
    def track(code):
        go(public,'seguimiento')
        fill(public,code=code)
        click(public,'track')
        assert code not in public.url
    track('F'*32)
    assert 'incorrecto o ha vencido' in public.locator('body').inner_text()
    code,num=create('plus','Comercio del ensayo')
    track(code)
    assert 'Beneficiario de prueba' not in public.content()
    assert 'En evaluación' in public.locator('body').inner_text()
    admin.locator('[name=method]').select_option('transfer')
    admin.locator('[name=checked]').check()
    click(admin,'approve')
    assert 'Pendiente de transferencia' in admin.locator('body').inner_text()
    assert not admin.locator('[value=publish]').count()
    track(code)
    assert 'Beneficiario de prueba ficticio' in public.locator('body').inner_text()
    screen(public,'transferencia')
    print('OK acceso privado, tarifas, consentimiento y propuesta')
    Image.new('RGB',(100,40),'green').save('ensayo.png')
    def proof(ref,amount='23.05',valid=True):
        fill(public,reference=ref,paid_day=today,amount=amount)
        public.locator('[name=receipt]').set_input_files('ensayo.png' if valid else dict(name='falso.png',mimeType='image/png',buffer=b'archivo no valido'))
        public.locator('[name=redacted]').check()
        click(public,'submitProof')
    proof('PRUEBA-009',valid=False)
    assert 'JPEG o PNG' in public.locator('body').inner_text()
    track(code)
    proof('PRUEBA-009','22')
    assert 'no coinciden' in public.locator('body').inner_text()
    track(code)
    proof('PRUEBA-009')
    assert 'Comprobante en revisión' in public.locator('body').inner_text()
    admin.reload()
    assert not admin.locator('[value=publish]').count()
    image=base+'?v=recibo&id='+num
    assert public.request.get(image).status==403
    assert admin.request.get(image).body().startswith(b'\xff\xd8')
    fill(admin,note='Aclarar el número de referencia')
    click(admin,'observe')
    assert admin.request.get(image).status==404
    track(code)
    assert 'Aclarar el número' in public.locator('body').inner_text()
    proof('PRUEBA-010')
    admin.reload()
    screen(admin,'revision')
    form=admin.locator('form:has([value=confirm])')
    csrf=form.locator('[name=csrf]').input_value()
    version=form.locator('[name=version]').input_value()
    payload=dict(action='confirm',tier='plus',version=version,csrf=csrf)
    assert admin.request.post(admin.url,form=payload).status==409
    assert admin.request.post(admin.url,form=dict(payload,verified='1',csrf='incorrecto')).status==403
    admin.locator('[name=verified]').check()
    click(admin,'confirm')
    assert admin.request.post(admin.url,form=dict(payload,verified='1')).status==409
    assert admin.request.get(image).status==404
    assert public.request.get(base+'?v=empresa&id='+num).status==404
    print('OK imagen falsa, monto, aislamiento, observación, verificación, CSRF y concurrencia')
    def publish(photo=False):
        if photo:
            admin.locator('summary').filter(has_text='Agregar una foto').click()
            admin.locator('summary').filter(has_text='Ubicación pública').click()
            fill(admin,lat='8.59',lon='-71.14',region='Mérida',municipality='Libertador')
            admin.locator('[name=geoOK]').check()
            fill(admin,hours='Solo con cita',whatsapp='10000000000',credit='Ensayo local autorizado')
            admin.locator('[name=cover]').set_input_files('ensayo.png')
            admin.locator('[name=authorized]').check()
        fill(admin,details='Descripción de ejemplo',link='https://example.org/')
        admin.locator('[name=checked]').check()
        click(admin,'publish')
        assert 'Ver ficha pública' in admin.locator('body').inner_text(),admin.locator('body').inner_text()[:200]
    publish(True)
    go(public,'empresas&q=MERIDA&sector=1')
    public.get_by_role('link',name='Comercio del ensayo').click()
    assert 'Patrocinado' in public.locator('body').inner_text()
    photo=base+'?v=portadaEmpresa&id='+num
    assert public.request.get(photo).body().startswith(b'\xff\xd8')
    assert 'Solo con cita' in public.locator('body').inner_text()
    assert 'Ensayo local autorizado' in public.locator('figcaption').inner_text()
    wa=public.request.get(base+'?v=contacto&canal=wa&id='+num,max_redirects=0)
    assert wa.headers['location']=='https://wa.me/10000000000'
    for private in ['PRUEBA010','Beneficiario de prueba','anuncio@example.invalid','23,05',code]:
        assert private not in public.content()
    assert public.request.get(base+'?v=contacto&id='+num,max_redirects=0).status==303
    admin.locator('summary').filter(has_text='Programar seguimiento').click()
    fill(admin,due=today)
    click(admin,'follow')
    assert 'Recordatorio' in admin.content()
    url=admin.url
    go(admin,'comercio')
    admin.locator('#reporte summary').click()
    admin.locator('#reporte button').click()
    assert admin.locator('.comparisons section').count()==2
    assert 'Confirmado EUR 23,05' in admin.locator('.comparisons').inner_text()
    assert 'Seguimiento '+today in admin.content()
    assert '1 por WhatsApp' in admin.content() and 'Libertador' in admin.content()
    admin.goto(url)
    assert 'Cómo llegar' in public.locator('body').inner_text()
    public.get_by_text('Ver en el Atlas',exact=True).click()
    public.locator('.shop-pin').first.wait_for(timeout=8500)
    public.locator('.shop-pin').first.click()
    assert 'Comercio del ensayo' in public.locator('#modal').inner_text()
    assert public.locator('#modal article a').first.get_attribute('href').endswith('id='+num)
    public.keyboard.press('Escape')
    public.locator('.shop-toggle').click()
    public.locator('#modal select').select_option('Gastronomía')
    assert public.locator('#modal article').count()==1
    public.locator('#modal article button').first.click()
    assert public.locator('.shop-pin').first.is_visible()
    public.goto(origin+'/')
    frame=public.frame_locator('.atlas-home iframe')
    frame.locator('.shop-toggle').wait_for(timeout=10000)
    for width in [390,1280]:
        public.set_viewport_size({'width':width,'height':880})
        assert public.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('VEM_SCREEN'):
            public.screenshot(path='portal'+str(width)+'.jpg',quality=85)
    frame.locator('.shop-toggle').click()
    assert frame.locator('#modal article').count()==1
    public.goto(origin+'/admin/?v=empresas')
    print('OK Atlas, filtro, marcador, ubicación, informe y recordatorio')
    click(admin,'pause')
    assert public.request.get(base+'?v=mapaEmpresas').text()=='window.vemPublicShops=[];'
    assert public.request.get(photo).status==404
    assert public.request.get(base+'?v=empresa&id='+num).status==404
    click(admin,'resume')
    assert public.request.get(base+'?v=empresa&id='+num).status==200
    csv=admin.request.get(base+'?v=ventas').text()
    assert '23.05' in csv and 'anuncio@example' not in csv and 'PRUEBA010' not in csv
    paid_admin_url=admin.url
    next_code,_=create('plus','Segundo negocio')
    admin.locator('[name=method]').select_option('transfer')
    admin.locator('[name=checked]').check()
    click(admin,'approve')
    go(admin,'comercio')
    detail.locator('summary').click()
    detail.locator('button[value=unrate]').click()
    assert 'Destacada · Por configurar' in admin.content()
    track(next_code)
    assert 'Beneficiario de prueba ficticio' in public.locator('body').inner_text()
    proof('prueba 010')
    assert 'No se pudo registrar' in public.locator('body').inner_text()
    admin.goto(paid_admin_url)
    admin.locator('summary').filter(has_text='reembolso').click()
    admin.locator('[name=verified]').check()
    click(admin,'refund')
    assert public.request.get(base+'?v=empresa&id='+num).status==404
    assert 'Reembolsada' in admin.locator('body').inner_text()
    print('OK ficha pública, suspensión, contador, CSV, referencia duplicada y devolución')
    free,free_id=create('free','Ficha sin cargo')
    fill(admin,days='14')
    admin.locator('[name=checked]').check()
    click(admin,'approve')
    publish()
    track(free)
    assert 'Ver ficha pública' in public.locator('body').inner_text()
    go(public,'empresa&id='+free_id)
    assert 'Ficha gratuita' in public.locator('body').inner_text()
    go(admin,'comercio')
    screen(admin,'comercio')
    assert not errors,errors
    print('OK ficha gratuita, cuatro anchos y cero errores de aplicación')
    public.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        admin=browser.new_page(ignore_https_errors=True,service_workers='block')
        admin.set_default_timeout(4500)
        origin='https://127.0.0.1:8543'
        admin.goto(origin+'/admin/')
        admin.locator('[name=token]').fill(Path('temp-code').read_text())
        admin.locator('[name=name]').fill('prueba')
        admin.locator('[name=pass]').fill('clave-temporal-de-ensayo')
        admin.locator('button').first.click()
        check_sales(browser,admin,origin)
