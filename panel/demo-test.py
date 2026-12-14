from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 t=b.new_page();t.set_default_timeout(3500);t.on('pageerror',lambda e:print(e));t.goto(Path("Venezuela-Estudio.html").resolve().as_uri())
 def click(a,x=''):t.locator('[data-a="'+a+'"]'+('[data-x="'+x+'"]' if x else '')).first.click()
 def field(k,v):t.locator('[data-field="'+k+'"]').fill(v)
 t.wait_for_selector('.item');print(t.locator('.metrics').inner_text());assert '200' in t.locator('.metrics').inner_text()
 click('nav','Hospedajes');t.locator('[type=search]').fill('ranchos');click('edit','los-ranchos-de-chano');click('tab','Habitaciones');click('room');field('rooms.0.name','Prueba');field('rooms.0.price','35');click('tab','Galería')
 t.locator('#photos').set_input_files([str(x) for x in list(Path('preview/media').glob('*.webp'))[:2]])
 for i in range(2):
  field('gallery.%s.credit'%i,'Prueba local');field('gallery.%s.alt'%i,'Test '+str(i))
 click('cover','1');click('draft');t.wait_for_selector('.item');t.reload();click('nav','Borradores');click('edit','los-ranchos-de-chano');click('tab','Galería');assert t.locator('[data-field="gallery.0.alt"]').input_value()=='Test 1';click('tab','Habitaciones');assert t.locator('[data-field="rooms.0.name"]').input_value()=='Prueba'
 t.set_viewport_size({'width':390,'height':844});assert t.evaluate('document.documentElement.scrollWidth')<=390
 click('live');click('nav','Catálogo');click('new');field('title','Ficha de prueba');field('region','Aragua');click('draft');t.wait_for_selector('.item');print('OK: edición, fotos, habitación, móvil, persistencia y alta')
