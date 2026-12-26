// Recorrido completo en navegador sobre un servidor y una base desechables.
// node v2/pruebas/recorrido.cjs [carpeta de la aplicación] [carpeta de capturas]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), CAP = process.argv[3];
const PUERTO = 8199, B = `http://localhost:${PUERTO}`, D = fs.mkdtempSync(path.join(os.tmpdir(), 'vem-'));
const CLAVE = 'una-clave-de-prueba', FOTO = path.join(D, 'f.png');
const dia = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
let n = 0, mal = 0; const errores = [];
const ok = (c, t) => { n++; if (!c) { mal++; console.log('FALLA ', t); } };
let AXE = null; try { AXE = fs.readFileSync(require.resolve(process.env.AXE || 'axe-core'), 'utf8'); } catch { console.log('axe-core no está instalado: se omite la accesibilidad'); }

(async () => {
  const srv = spawn('php', ['-d', 'upload_max_filesize=8M', '-d', 'post_max_size=10M', '-S', `localhost:${PUERTO}`, '-t', 'public', 'public/index.php'], { cwd: APP, env: { ...process.env, VEM_DATOS: D, PHP_CLI_SERVER_WORKERS: '4' }, stdio: ['ignore', 'ignore', 'pipe'] });
  let registro = ''; srv.stderr.on('data', d => registro += d);
  const nav = await chromium.launch();
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(B + '/salud/'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const contexto = async (o = {}) => { const c = await nav.newContext({ viewport: { width: 1280, height: 860 }, locale: 'es-VE', ...o }); c.setDefaultTimeout(6000); c.on('response', r => { if (r.status() >= 400 && r.request().resourceType() === 'image') errores.push('imagen ' + r.url()); }); c.on('weberror', e => errores.push(e.error().message)); return c; };
    const V = await (await contexto()).newPage(), A = await (await contexto()).newPage();
    const texto = p => p.locator('main').innerText();
    const llenar = async (p, d, f = 'main') => { for (const [k, v] of Object.entries(d)) { const e = p.locator(`${f} [name="${k}"]`).first(); const t = await e.evaluate(x => x.tagName + ':' + x.type); if (t.startsWith('SELECT')) await e.selectOption(v); else if (t.endsWith('checkbox')) await e.setChecked(v); else if (t.endsWith('file')) await e.setInputFiles(v); else await e.fill(v); } };
    const pulsar = async (p, t) => { const b = p.getByRole('button', { name: t, exact: true }).first(); await Promise.all([p.waitForLoadState('load'), b.click()]); await p.waitForLoadState('networkidle'); };
    const revisar = async (p, r, nombre) => {
      const e = await p.goto(B + r); ok(e.status() === 200, `${r} responde ${e.status()}`);
      for (const w of [1280, 360]) {
        await p.setViewportSize({ width: w, height: 860 });
        const s = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(s <= 0, `${r} se desborda ${s}px a ${w}`);
        if (AXE) { if (r === '/') { await p.locator('.marker').first().waitFor(); await p.waitForTimeout(300); } await p.evaluate(AXE); const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] }).then(r => r.violations.map(x => `${x.id}: ${x.nodes.slice(0, 2).map(n => n.target).join(' | ')}`))); ok(!v.length, `${r} a ${w}: ${v.join('; ')}`); }
        if (CAP && nombre) await p.screenshot({ path: path.join(CAP, `${nombre}-${w}.png`), fullPage: true });
      }
      await p.setViewportSize({ width: 1280, height: 860 });
    };
    await V.goto('about:blank'); await V.screenshot({ path: FOTO });

    // Activación
    await A.goto(B + '/panel/'); ok(A.url().endsWith('/panel/activar/'), 'la primera visita pide activar');
    ok((await A.request.get(B + '/')).headers()['x-robots-tag']?.includes('noindex') || (await (await A.request.get(B + '/')).text()).includes('noindex'), 'sin indexar hasta autorizarlo');
    await llenar(A, { codigo: 'XXXX', nombre: 'Ana', correo: 'ana@ejemplo.test', clave: CLAVE }); await pulsar(A, 'Crear la cuenta de administración'); ok((await texto(A)).includes('no coincide'), 'rechaza un código falso');
    await llenar(A, { codigo: fs.readFileSync(path.join(D, 'CODIGO-DE-ACTIVACION.txt'), 'utf8').trim(), clave: CLAVE }); await pulsar(A, 'Crear la cuenta de administración');
    ok(A.url() === B + '/panel/' && !fs.existsSync(path.join(D, 'CODIGO-DE-ACTIVACION.txt')), 'activa y borra el código');

    // Anuncio de pago completo, reclamando una ficha
    await A.goto(B + '/panel/tarifas/'); const T = 'form:has(input[value="premium"])';
    await llenar(A, { importe: '45,50', dias: '30', instrucciones: 'Banco de prueba, cuenta 0000' }, T); await A.locator(T).getByRole('button', { name: 'Guardar' }).click(); await A.waitForLoadState('networkidle');
    await V.goto(B + '/lugares/hotel-humboldt/'); const rec = V.locator('a[href*="/anunciar/?lugar="]').first(); ok(await rec.count(), 'la ficha invita a reclamarla'); await rec.click();
    ok(await V.inputValue('[name=negocio]') !== '', 'rellena los datos de la ficha');
    await llenar(V, { plan: 'premium', espacio: 'portada', negocio: 'Posada <b>Prueba</b>', descripcion: 'Habitaciones con vista y desayuno criollo incluido.', whatsapp: '+58 412-5550123', localidad: 'Caracas', web: 'https://ejemplo.test', foto: FOTO, credito: 'Ana', derechos: true, persona: 'Eva', contacto: '584125550123', acepto: true });
    await pulsar(V, 'Enviar solicitud'); const cod = await V.locator('#codigo-nuevo').innerText(); ok(cod.length > 8, 'entrega el código privado');
    await A.goto(B + '/panel/anuncios/1/'); await pulsar(A, 'Aprobar'); ok((await texto(A)).includes('Esperamos el comprobante'), 'aprobado, por pagar');
    const consultar = async () => { await V.goto(B + '/seguimiento/'); await V.locator('main form').last().locator('[name=codigo]').fill(cod); await pulsar(V, 'Consultar'); };
    await consultar(); ok((await texto(V)).includes('45,50') && (await texto(V)).includes('Banco de prueba'), 'el anunciante ve cómo pagar');
    await llenar(V, { fecha: dia(0), importe: '40', referencia: 'REF-1', comprobante: FOTO }); await pulsar(V, 'Enviar comprobante'); ok(/45,50/.test(await texto(V)), 'rechaza un importe distinto');
    await llenar(V, { fecha: dia(0), importe: '45,50', referencia: 'REF-1', comprobante: FOTO }); await pulsar(V, 'Enviar comprobante'); ok((await texto(V)).includes('comprobando'), 'comprobante enviado');
    ok((await V.request.get(B + '/panel/comprobante/1/')).url().endsWith('/panel/entrar/'), 'el comprobante es privado'); ok((await A.request.get(B + '/panel/comprobante/1/')).headers()['content-type'] === 'image/webp', 'administración ve el comprobante');
    await A.goto(B + '/panel/anuncios/1/'); await pulsar(A, 'El dinero ingresó'); ok((await V.request.get(B + '/negocios/1/')).status() === 404, 'pagar no publica'); await pulsar(A, 'Publicar');
    await V.goto(B + '/'); ok((await texto(V)).includes('Posada <b>Prueba</b>') && /publicidad/i.test(await texto(V)), 'aparece en portada, etiquetado y sin interpretar HTML');
    const wa = await V.request.get(B + '/ir/1/whatsapp/', { maxRedirects: 0 }); ok(wa.status() === 302 && wa.headers().location.startsWith('https://wa.me/584125550123'), 'mide y abre WhatsApp');
    ok((await (await V.request.get(B + '/lugares/hotel-humboldt/')).text()).includes('/negocios/1/'), 'la ficha enlaza al negocio');
    await A.goto(B + '/panel/anuncios/1/'); await pulsar(A, 'Preparar renovación'); ok(/renovación/i.test(await texto(A)), 'renovación preparada');
    ok((await (await A.request.get(B + '/panel/anuncios.csv')).text()).includes('45,50'), 'exporta los anuncios');

    // Ficha: foto, borrador, publicación
    await A.goto(B + '/panel/lugares/702/').then(async r => { if (r.status() !== 200) await A.goto(B + '/panel/lugares/701/'); }); const fid = A.url().split('/').at(-2);
    await llenar(A, { nombre: 'Ficha editada', foto: FOTO, alt: 'Vista de prueba del lugar', autor: 'Ana', licencia: 'CC BY 4.0', origen: 'https://ejemplo.test/foto' }); await pulsar(A, 'Guardar borrador');
    ok(!(await (await V.request.get(`${B}/lugares/${fid}/`)).text()).includes('Ficha editada'), 'el borrador no es público'); await pulsar(A, 'Publicar');
    await V.goto(`${B}/lugares/${fid}/`); ok((await texto(V)).includes('Ficha editada'), 'la publicación es pública'); ok(await V.locator('main img').first().evaluate(i => i.complete && i.naturalWidth > 0), 'la foto subida se ve');

    // Reserva
    await A.goto(B + '/panel/reservas/'); await llenar(A, { lugar: 'hotel-humboldt', nombre: 'Doble', capacidad: '2', importe: '80' }); await pulsar(A, 'Añadir');
    await V.goto(B + '/reservar/1/'); await llenar(V, { entrada: dia(10), salida: dia(13), personas: '2', nombre: 'Luis', contacto: 'luis@ejemplo.test', acepto: true }); ok(/240/.test(await V.innerText('#total')), 'calcula el total');
    await pulsar(V, 'Enviar solicitud'); await A.goto(B + '/panel/reservas/1/'); await pulsar(A, 'Confirmar reserva'); await llenar(A, { importe: '100', referencia: 'TR-1' }); await pulsar(A, 'Registrar abono'); ok(/140,00/.test(await texto(A)), 'el abono baja el saldo');

    // Opinión moderada, consulta
    await V.goto(`${B}/contribuir/?tipo=opinion&lugar=${fid}`); await llenar(V, { nota: '5', mensaje: 'Un sitio que vale la pena visitar.', nombre: 'Rosa', acepto: true }); await pulsar(V, 'Enviar'); ok((await texto(V)).includes('Gracias'), 'opinión enviada');
    ok(!(await (await V.request.get(`${B}/lugares/${fid}/`)).text()).includes('vale la pena visitar'), 'la opinión espera revisión');
    await A.goto(B + '/panel/mensajes/'); await pulsar(A, 'Publicar opinión'); ok((await (await V.request.get(`${B}/lugares/${fid}/`)).text()).includes('vale la pena visitar'), 'opinión publicada');
    await A.goto(B + '/panel/noticias/'); await A.click('details summary'); await llenar(A, { titulo: 'Noticia de prueba', resumen: 'Resumen de prueba con más de treinta caracteres.', fuente: 'Medio', url: 'https://ejemplo.test/n', categoria: 'Tema de prueba' }); await A.selectOption('[name=lugar]', 'playa-el-yaque'); await pulsar(A, 'Publicar noticia'); ok((await (await V.request.get(B + '/noticias/')).text()).includes('Noticia de prueba'), 'noticia publicada');
    await A.goto(B + '/panel/noticias/'); await A.click('button[aria-label="Ocultar: Noticia de prueba"]'); await A.waitForLoadState(); ok(!(await (await V.request.get(B + '/noticias/')).text()).includes('Noticia de prueba'), 'noticia oculta'); await A.click('button[aria-label="Mostrar: Noticia de prueba"]'); await A.waitForLoadState();
    await A.click('button[aria-label="Pausar RNV"]'); await A.waitForLoadState(); ok(await A.locator('button[aria-label="Reanudar RNV"]').count() === 1, 'medio en pausa');
    await V.goto(B + '/'); ok(await V.locator('#noticias .noticia').count() === 6 && await V.locator('#noticias .noticia img').count() === 6, 'noticias con foto en la portada'); ok(await V.locator('#creadores .creador').count() === 12 && await V.locator('#fiestas .fiesta').count() === 4, 'tarjetas de creadores y fiestas');
    const riel = V.locator('#creadores .riel'), donde = () => riel.evaluate(e => e.scrollLeft); await riel.scrollIntoViewIfNeeded(); await V.waitForTimeout(900);
    ok(await riel.evaluate(e => e.offsetHeight === e.clientHeight && getComputedStyle(e).scrollbarWidth === 'none'), 'carrusel sin barra'); await V.click('#creadores .mover>button:nth-of-type(2)'); await V.waitForTimeout(900); const p1 = await donde(); ok(p1 > 500 && await V.locator('#creadores .puntos button').nth(1).getAttribute('aria-current') === 'true', 'la flecha avanza un grupo');
    const c = await riel.boundingBox(), antes = V.url(); await V.mouse.move(c.x + 700, c.y + 150); await V.mouse.down(); await V.mouse.move(c.x + 300, c.y + 150, { steps: 8 }); await V.mouse.up(); await V.waitForTimeout(900); ok(await donde() > p1 + 200 && V.url() === antes, 'se arrastra sin abrir la tarjeta');
    await V.locator('#creadores .puntos button').last().click(); await V.waitForTimeout(900); ok(await V.locator('#creadores .mover>button:nth-of-type(2)').isDisabled(), 'llega al final');
    await V.mouse.move(5, 5); await V.evaluate(() => document.activeElement.blur()); await V.waitForTimeout(9500); const s1 = await donde(); ok(s1 < 900, 'al terminar vuelve solo al principio'); await V.waitForTimeout(4600); ok(await donde() !== s1, 'avanza solo');
    await riel.hover(); await V.waitForTimeout(900); const s2 = await donde(); await V.waitForTimeout(5000); ok(await donde() === s2, 'espera mientras el cursor está encima');
    await V.click('#creadores .pausa'); await V.mouse.move(5, 5); await V.evaluate(() => document.activeElement.blur()); await V.waitForTimeout(5500); ok(await donde() === s2 && /Reanudar/.test(await V.locator('#creadores .pausa').getAttribute('aria-label')), 'el botón lo detiene');
    const QC = await (await contexto({ reducedMotion: 'reduce' })).newPage(); await QC.goto(B + '/'); ok(await QC.locator('.pausa').count() === 0, 'no avanza solo para quien pidió menos movimiento');

    // Perfiles y protección de formularios
    for (const [rol, x] of [['editor', {}], ['gestor', { lugar: 'hotel-humboldt' }]]) { await A.goto(B + '/panel/equipo/'); await llenar(A, { rol, nombre: rol, correo: rol + '@ejemplo.test', clave: CLAVE, ...x }); await pulsar(A, 'Crear cuenta'); }
    const abre = { editor: ['lugares/', 'noticias/'], gestor: ['reservas/', 'reservas/1/', 'lugares/hotel-humboldt/', 'mensajes/'] }, cierra = { editor: ['anuncios/', 'reservas/', 'equipo/', 'ajustes/', 'comprobante/1/'], gestor: ['anuncios/', 'lugares/', `lugares/${fid}/`, 'ajustes/', 'tarifas/'] };
    for (const rol of ['editor', 'gestor']) {
      const c = await contexto(), p = await c.newPage(); await p.goto(B + '/panel/entrar/'); await llenar(p, { correo: rol + '@ejemplo.test', clave: CLAVE }); await pulsar(p, 'Entrar'); ok(p.url() === B + '/panel/', `${rol} entra`);
      for (const r of abre[rol]) ok((await p.request.get(`${B}/panel/${r}`)).status() === 200, `${rol} abre ${r}`);
      for (const r of cierra[rol]) ok((await p.request.get(`${B}/panel/${r}`)).status() === 403, `${rol} no abre ${r}`);
      await c.close();
    }
    const falso = await A.request.post(B + '/panel/ajustes/', { form: { sitio: 'https://malo.test' } }); ok(falso.status() !== 200 || !(await falso.text()).includes('https://malo.test'), 'rechaza un formulario sin ficha');
    await A.goto(B + '/panel/ajustes/'); ok(await A.inputValue('[name=sitio]') !== 'https://malo.test', 'el ajuste no cambió');
    const [bajada] = await Promise.all([A.waitForEvent('download'), A.getByRole('button', { name: 'Descargar copia' }).click()]); ok(fs.readFileSync(await bajada.path()).subarray(0, 15).toString() === 'SQLite format 3', 'copia de la base');
    ok(!fs.readdirSync(D).some(f => f.startsWith('copia-')), 'no deja copias en el servidor');

    // Navegación pública
    await V.goto(B + '/'); await V.locator('#query').pressSequentially('choroni', { delay: 30 }); await V.waitForTimeout(400); ok(/Choroní/.test(await V.locator('#suggest').innerText()), 'sugiere sin tildes');
    await V.goto(B + '/?estado=falcon'); await V.locator('.marker').first().waitFor(); ok((await V.locator('#title').innerText()) === 'Falcón', 'la dirección abre un territorio'); await V.locator('#themes button', { hasText: 'Hospedaje' }).click(); ok(V.url().includes('ver=hospedaje'), 'el filtro queda en la dirección');
    await V.click('#layers'); ok(await V.locator('#filters').isVisible(), 'abre las capas'); await V.click('#round'); await V.locator('#openCountry').waitFor(); await V.click('#openCountry'); ok(await V.locator('#flat[aria-pressed=true]').count(), 'va al globo y vuelve'); await V.click('#expand'); ok(await V.locator('.atlas.wide').count() && await V.locator('#detail .btn').isVisible(), 'amplía el mapa con la ficha al lado'); await V.click('#choose'); await V.locator('#zones [data-zone]', { hasText: 'Mérida' }).click(); await V.locator('.marker.town').first().waitFor(); ok(await V.locator('.atlas.wide').count(), 'elige un estado sin salir de la vista ampliada'); await V.locator('.marker.town').first().click(); ok(/^1 lugar$/.test(await V.locator('#count').innerText()), 'filtra por pueblo'); await V.keyboard.press('Escape'); ok(!await V.locator('.atlas.wide').count(), 'sale con Escape');
    await V.goto(B + '/?ver=fiestas'); await V.locator('.marker.feast').first().waitFor(); ok(await V.locator('.marker.feast:visible').count() === 7, 'siete fiestas en el mapa'); await V.click('#tour'); await V.locator('#parada').waitFor(); await V.click('[data-parada="1"]'); ok(/2 \/ 7/.test(await V.locator('#parada').innerText()), 'el recorrido avanza'); await V.keyboard.press('Escape'); ok(!await V.locator('#parada').isVisible(), 'el recorrido termina');
    await V.goto(B + '/calendario/'); ok(await V.locator('.descanso').count() >= 11, 'muestra los feriados'); ok(await V.locator('.descanso .semana .feriado').count() >= 14, 'cada feriado marca sus días');
    const baja = V.locator('.fiesta:not(.descanso)').last(); ok(await baja.evaluate(e => e.classList.contains('espera')), 'las tarjetas lejanas esperan'); await baja.scrollIntoViewIfNeeded(); await V.waitForTimeout(1300); ok(await baja.evaluate(e => !e.matches('.espera,.entra') && getComputedStyle(e).opacity === '1'), 'y entran al llegar');
    const Q = await (await contexto({ reducedMotion: 'reduce' })).newPage(); await Q.goto(B + '/calendario/'); ok(await Q.locator('.espera').count() === 0, 'sin animación para quien la desactiva');
    ok((await V.request.get(B + '/calendario.ics').then(r => r.text())).includes('Feriado: Jueves Santo'), 'feriados en la descarga');
    const G = await contexto({ geolocation: { latitude: 8.59, longitude: -71.14 }, permissions: ['geolocation'] }), g = await G.newPage(); const pedidos = []; g.on('request', r => pedidos.push(r.url())); await g.goto(B + '/'); await g.getByRole('button', { name: 'Lugares cerca de mí' }).click(); await g.waitForTimeout(700); ok(/Mérida/.test(await texto(g)), 'ubica el estado'); ok(!pedidos.some(u => u.includes('8.59')), 'la ubicación no sale del navegador');
    await g.goto(B + '/regiones/merida/'); const gd = g.getByRole('button', { name: /sin conexión|guardar|descargar/i }).first(); ok(await gd.count(), 'ofrece guardar el estado');
    if (await gd.count()) { await g.evaluate(() => navigator.serviceWorker.ready); await gd.click(); await g.waitForTimeout(4000); const h = await g.locator('main a[href*="/lugares/"]').first().getAttribute('href'); await G.setOffline(true); await g.goto(B + h).catch(() => {}); ok(await g.locator('h1').count() && !(await g.locator('h1').innerText()).includes('sin conexión'), 'abre una ficha guardada sin conexión'); await G.setOffline(false); }
    const S = await contexto({ javaScriptEnabled: false }), s = await S.newPage(); await s.goto(B + '/explorar/?q=merida'); ok(await s.locator('main a[href*="/lugares/"]').count() > 3, 'busca sin JavaScript');
    const mapa = await (await V.request.get(B + '/sitemap.xml')).text(); ok((mapa.match(/<loc>/g) || []).length > 330, 'mapa del sitio'); ok(!(await V.request.get(B + '/robots.txt').then(r => r.text())).includes('undefined'), 'robots');

    for (const [r, nom] of [['/', 'inicio'], ['/explorar/', 'explorar'], [`/lugares/${fid}/`], ['/lugares/hotel-humboldt/', 'lugar'], ['/estados/'], ['/regiones/merida/', 'estado'], ['/hospedajes/'], ['/negocios/'], ['/negocios/1/', 'negocio'], ['/calendario/', 'calendario'], ['/creadores/'], ['/noticias/'], ['/anunciantes/', 'anunciantes'], ['/anunciar/', 'anunciar'], ['/seguimiento/'], ['/reservar/1/'], ['/contribuir/?tipo=lugar'], ['/privacidad/'], ['/politica-editorial/']]) await revisar(V, r, nom);
    for (const [r, nom] of [['/panel/', 'panel-inicio'], ['/panel/lugares/', 'panel-lugares'], [`/panel/lugares/${fid}/`, 'panel-lugar'], ['/panel/lugares/nuevo/'], ['/panel/mensajes/'], ['/panel/anuncios/', 'panel-anuncios'], ['/panel/anuncios/1/', 'panel-anuncio'], ['/panel/tarifas/', 'panel-tarifas'], ['/panel/reservas/', 'panel-reservas'], ['/panel/reservas/1/'], ['/panel/noticias/'], ['/panel/equipo/'], ['/panel/ajustes/']]) await revisar(A, r, nom);
    ok(!errores.length, 'errores de JavaScript: ' + [...new Set(errores)].join('; '));
    ok(!/PHP (Warning|Fatal|Deprecated|Notice)/.test(registro), 'avisos de PHP: ' + (registro.match(/PHP (?:Warning|Fatal|Deprecated|Notice).*/g) || []).slice(0, 5).join('\n'));
  } catch (e) { mal++; console.log('INTERRUMPIDO', e.stack.slice(0, 900)); for (const c of nav.contexts()) for (const p of c.pages()) console.log(p.url(), await p.evaluate(() => [...document.querySelectorAll(':invalid')].map(x => x.name + ':' + x.validationMessage).join()).catch(() => ''), (await p.locator('.falla').allInnerTexts().catch(() => [])).join(' / ')); } finally { await nav.close(); srv.kill(); fs.rmSync(D, { recursive: true, force: true }); }
  console.log(mal ? `${mal} de ${n} comprobaciones fallaron` : `${n} comprobaciones correctas`); process.exit(mal ? 1 : 0);
})();
