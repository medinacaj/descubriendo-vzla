from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 ctx=b.new_context(ignore_https_errors=True,service_workers="block")
 t=ctx.new_page();t.set_default_timeout(4500);t.on('response',lambda r:print('HTTP error',r.url) if r.status>=400 else None);t.on('pageerror',lambda e:print('Error:',e));t.on('console',lambda m:print(m.text[:145]) if m.type=='error' else None)
 url='https://127.0.0.1:8443'
 t.goto(url+'/admin/');t.locator('[name=token]').fill(Path('temp-code').read_text());t.locator('[name=name]').fill('prueba');t.locator('[name=pass]').fill('demo-solo-para-pruebas-49');t.locator('button').first.click()
 t.locator('[href="/admin/?v=layout"]').click();t.locator('textarea').first.fill('Selección de prueba');t.locator('button[name=action]').click();t.goto(url+'/');t.get_by_text('Selección de prueba',exact=True).first.wait_for();t.goto(url+'/admin/')
 t.locator('[href="/admin/?v=studio"]').click()
 def click(a,x=''):t.locator('[data-a="'+a+'"]'+('[data-x="'+x+'"]' if x else '')).first.click()
 def field(k,v):t.locator('[data-field="'+k+'"]').fill(v)
 t.wait_for_selector('.item');click('nav','Hospedajes');t.locator('[type=search]').fill('ranchos');click('edit','los-ranchos-de-chano');click('tab','Habitaciones');click('room');field('rooms.0.name','Doble de prueba');field('rooms.0.price','35');click('tab','Galería')
 t.locator('#photos').set_input_files([str(x) for x in list(Path('preview/media').glob('*.webp'))[:2]])
 for i in range(2):
  field('gallery.%s.credit'%i,'Solo para prueba');field('gallery.%s.alt'%i,'Imagen '+str(i))
 click('cover','1');click('live');t.wait_for_selector('#msg');print(t.locator('#msg').inner_text());t.wait_for_selector('.item')
 t.goto(url+'/lugares/los-ranchos-de-chano/');t.wait_for_selector('#reviews',state='attached');assert 'Doble de prueba' in t.locator('body').inner_text();t.wait_for_function('document.querySelector(".dv-gallery img")?.naturalWidth>0');assert t.locator('.dv-gallery img').first.get_attribute('alt')=='Imagen 1'
 t.goto(url+'/directorio/');t.locator('#max').fill('40');t.locator('#pax').fill('2');assert t.locator('.card').count()==1;t.locator('.card h2 a').click();t.wait_for_selector('#reviews',state='attached');assert 'Doble de prueba' in t.locator('body').inner_text()
 print('OK: sesión, subida WebP, publicación, imagen, ficha y búsqueda')
