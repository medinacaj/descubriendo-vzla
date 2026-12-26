'use strict';
const BASE = document.currentScript.dataset.base, $ = s => document.querySelector(s);
document.documentElement.classList.add('js');
const crear = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* Menú */
const abre = $('.abre'), menu = $('#menu');
if (abre) {
  abre.hidden = false;
  const poner = v => { menu.classList.toggle('visible', v); abre.setAttribute('aria-expanded', v); };
  abre.onclick = () => poner(!menu.classList.contains('visible'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('visible')) { poner(false); abre.focus(); } });
}
$('.falla[role=alert]')?.focus();

/* Compartir, copiar y formularios */
for (const b of document.querySelectorAll('[data-compartir]')) if (navigator.share || navigator.clipboard) {
  b.hidden = false;
  b.onclick = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: b.dataset.titulo, url: b.dataset.compartir });
      await navigator.clipboard.writeText(b.dataset.compartir); b.lastChild.textContent = ' Enlace copiado';
    } catch { /* la persona cerró el menú de compartir */ }
  };
}
for (const b of document.querySelectorAll('[data-copiar]')) if (navigator.clipboard) {
  b.hidden = false;
  b.onclick = async () => { try { await navigator.clipboard.writeText($('#' + b.dataset.copiar).textContent); b.textContent = 'Código copiado'; } catch { b.textContent = 'Copia el código a mano'; } };
}
$('#filtros')?.addEventListener('change', e => { if (e.target.matches('select,[type=checkbox]')) e.currentTarget.requestSubmit(); });
$('#filtros')?.addEventListener('submit', e => { for (const c of e.target.elements) if (c.name && !c.value) c.disabled = true; });
const plan = $('#c-plan');
if (plan && $('#grupo-espacio')) { const v = () => $('#grupo-espacio').hidden = !['premium', 'patrocinador'].includes(plan.value); plan.onchange = v; v(); }
const reserva = $('#reserva');
if (reserva) {
  const sumar = () => {
    const [a, b] = [reserva.entrada.value, reserva.salida.value], n = (Date.parse(b) - Date.parse(a)) / 864e5;
    $('#total').textContent = n > 0 ? `${n} ${n === 1 ? 'noche' : 'noches'}. Total: ${(n * reserva.dataset.noche / 100).toLocaleString('es-VE', { minimumFractionDigits: 2 })} USD.` : '';
  };
  reserva.addEventListener('change', sumar); sumar();
}

/* Mapa */
const mapa = $('.inicio .mapa');
if (mapa) {
  const colores = { '': '#ffc91f', playas: '#ffc91f', montanas: '#14804a', parques: '#14804a', cultura: '#d3322a', localidades: '#7b3fa3', hospedaje: '#d95b00', gastronomia: '#c01f5d' };
  const todo = [0, 0, 1390, 1200], quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const enlaces = [...mapa.querySelectorAll('[data-e]')], zona = Object.fromEntries(enlaces.map(a => [a.dataset.e, a]));
  let datos, ver = '', activo = '', vista = todo, cuadro;
  const cargar = () => datos ??= fetch(BASE + '/datos.json').then(r => { if (!r.ok) throw r; return r.json(); }).catch(e => { datos = null; throw e; });
  const coincide = p => !ver || p.c === ver || (p.x || '').split('|').includes(ver);
  for (const k of ['la-guaira', 'distrito-capital', 'dependencias-federales', 'nueva-esparta']) mapa.querySelector(`[data-n=${k}]`).classList.add('mar-n');

  function encuadrar(d) {
    cancelAnimationFrame(cuadro);
    const o = vista, t0 = performance.now();
    mapa.style.setProperty('--k', d[2] / 1390);
    if (quieto.matches) { vista = d; mapa.setAttribute('viewBox', d.join(' ')); return; }
    const paso = t => {
      const k = Math.min(1, (t - t0) / 550), s = 1 - (1 - k) ** 3;
      vista = d.map((v, i) => o[i] + (v - o[i]) * s);
      mapa.setAttribute('viewBox', vista.map(v => v.toFixed(1)).join(' '));
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  }
  async function contar() {
    const l = (await cargar()).filter(coincide), n = {};
    for (const p of l) n[p.e] = (n[p.e] || 0) + 1;
    const max = Math.max(1, ...Object.values(n));
    mapa.style.setProperty('--t', colores[ver]);
    mapa.classList.toggle('filtrado', !!ver && ver !== 'playas');
    for (const [k, a] of Object.entries(zona)) {
      const c = n[k] || 0, t = mapa.querySelector(`[data-n=${k}]`);
      t.textContent = c; t.classList.toggle('cero', !c);
      a.style.setProperty('--p', !ver ? '100%' : c ? 22 + 48 * c / max + '%' : '6%');
      a.setAttribute('aria-label', `${a.getAttribute('aria-label').split(',')[0]}, ${c} ${c === 1 ? 'lugar' : 'lugares'}`);
    }
    return l;
  }
  async function abrir(k, foco = true) {
    let l;
    try { l = (await cargar()).filter(p => p.e === k && coincide(p)); } catch { location.href = zona[k].getAttribute('href'); return; }
    activo = k;
    for (const a of enlaces) a.classList.toggle('activo', a.dataset.e === k);
    const b = zona[k].getBBox(), m = Math.max(b.width, b.height) * .3 + 14;
    encuadrar([b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m]);
    mapa.classList.add('lejos'); document.body.classList.add('con-estado');
    const nombre = zona[k].getAttribute('aria-label').split(',')[0], filtro = ver && $(`[data-ver=${ver}]`).textContent.toLowerCase();
    const ul = crear('ul', { className: 'lista-mapa' }, ...l.map(p => {
      const img = crear('img', { src: p.f || `${BASE}/rayas/${p.c}-${p.e}.svg`, alt: '', loading: 'lazy' });
      return crear('li', {}, crear('a', { href: `${BASE}/lugares/${p.i}/` }, img, crear('span', {}, crear('strong', { textContent: p.n }), crear('small', { textContent: p.l || nombre }))));
    }));
    const h = crear('h2', { textContent: nombre, tabIndex: -1 });
    const ir = crear('a', { className: 'boton sol', href: zona[k].getAttribute('href'), textContent: 'Ver la página del estado' });
    $('#resultado').replaceChildren(h, crear('p', { textContent: `${l.length} ${l.length === 1 ? 'lugar' : 'lugares'}${filtro ? ' en ' + filtro : ''}` }), l.length ? ul : crear('p', { textContent: 'Prueba con otra categoría o abre la página del estado.' }), crear('p', { className: 'acciones' }, ir));
    $('#portada').hidden = true; $('#resultado').hidden = false; $('#alejar').hidden = false;
    if (foco) h.focus({ preventScroll: innerWidth > 960 });
  }
  function cerrar() {
    const k = activo; activo = '';
    for (const a of enlaces) a.classList.remove('activo');
    mapa.classList.remove('lejos'); document.body.classList.remove('con-estado');
    $('#portada').hidden = false; $('#resultado').hidden = true; $('#alejar').hidden = true;
    encuadrar(todo); if (k) zona[k].focus({ preventScroll: true });
  }
  for (const a of enlaces) a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(a.dataset.e); });
  $('#alejar').onclick = cerrar;
  addEventListener('keydown', e => { if (e.key === 'Escape' && activo) cerrar(); });
  for (const c of document.querySelectorAll('[data-ver]')) c.addEventListener('click', async e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault(); ver = c.dataset.ver;
    document.querySelectorAll('[data-ver]').forEach(x => x.toggleAttribute('aria-current', false));
    c.setAttribute('aria-current', 'true');
    try { const l = await contar(), n = new Set(l.map(p => p.e)).size; $('#aviso-mapa').textContent = ver ? `${l.length} lugares en ${n} ${n === 1 ? 'territorio' : 'territorios'}.` : ''; } catch { location.href = c.href; }
  });

  /* Búsqueda instantánea */
  const q = $('#q'), sug = crear('ul', { className: 'lista-mapa', id: 'sugerencias', hidden: true });
  $('.busca').after(sug);
  q.addEventListener('focus', () => cargar().catch(() => {}), { once: true });
  q.addEventListener('input', async () => {
    const t = normal(q.value.trim());
    if (t.length < 2) { sug.hidden = true; return; }
    let l; try { l = await cargar(); } catch { return; }
    if (normal(q.value.trim()) !== t) return;
    const e = enlaces.filter(a => normal(a.getAttribute('aria-label').split(',')[0]).startsWith(t)).slice(0, 2)
      .map(a => crear('li', {}, crear('a', { href: a.getAttribute('href') }, crear('span', {}, crear('strong', { textContent: a.getAttribute('aria-label').split(',')[0] }), crear('small', { textContent: 'Estado' })))));
    const punt = p => { const n = normal(p.n); return n.startsWith(t) ? 0 : n.includes(t) ? 1 : 2; };
    const r = l.filter(p => t.split(/\s+/).every(w => normal(`${p.n} ${p.l || ''} ${p.e}`).includes(w))).sort((a, b) => punt(a) - punt(b)).slice(0, 6 - e.length)
      .map(p => crear('li', {}, crear('a', { href: `${BASE}/lugares/${p.i}/` }, crear('span', {}, crear('strong', { textContent: p.n }), crear('small', { textContent: [p.l, zona[p.e].getAttribute('aria-label').split(',')[0]].filter(Boolean).join(', ') })))));
    sug.replaceChildren(...e, ...r); sug.hidden = !sug.children.length;
  });
  document.querySelector('.panel-mapa').addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || sug.hidden) return;
    const f = [q, ...sug.querySelectorAll('a')], i = f.indexOf(document.activeElement);
    if (i >= 0) { e.preventDefault(); f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length].focus(); }
  });

  /* Ubicación: se compara con los contornos dentro del navegador, sin enviarla */
  if (navigator.geolocation && isSecureContext) {
    const b = $('#cerca'), aviso = $('#aviso-mapa'); b.hidden = false;
    b.onclick = () => {
      aviso.textContent = 'Buscando tu ubicación…';
      navigator.geolocation.getCurrentPosition(({ coords: c }) => {
        const p = mapa.createSVGPoint(); p.x = (c.longitude + 73.6) * 100; p.y = (12.45 - c.latitude) * 100.9;
        const e = enlaces.find(a => a.firstElementChild.isPointInFill(p));
        aviso.textContent = e ? '' : 'Tu ubicación está fuera de los territorios del mapa. Elige un estado para empezar.';
        if (e) abrir(e.dataset.e);
      }, () => { aviso.textContent = 'No pudimos obtener tu ubicación. Elige un estado en el mapa.'; }, { timeout: 12000, maximumAge: 3e5 });
    };
  }
}

/* Uso sin conexión */
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register(`${BASE}/sw.js`).catch(() => {});
  const g = $('#guardar');
  if (g) {
    const aviso = $('#estado-guardar'), nombre = `vem-estado-${g.dataset.estado}`, rotulo = g.querySelector('span');
    g.hidden = false;
    caches.has(nombre).then(v => { if (v) rotulo.textContent = 'Actualizar la copia guardada'; });
    g.onclick = async () => {
      g.disabled = true;
      const paginas = [...new Set([...document.querySelectorAll('.tarjeta a[href*="/lugares/"]')].map(a => a.href))];
      const fotos = [...new Set([...document.querySelectorAll('.tarjeta img')].map(i => new URL(i.getAttribute('src'), location.href).href))];
      const urls = [location.pathname, ...paginas, ...fotos], temporal = nombre + '-nueva';
      let hechas = 0, peso = 0, fallas = 0;
      try {
        await caches.delete(temporal);
        const c = await caches.open(temporal), cola = [...urls];
        await Promise.all(Array.from({ length: 4 }, async () => {
          while (cola.length) {
            const x = cola.shift();
            try { const r = await fetch(x, { credentials: 'omit' }); if (!r.ok) throw r; peso += (await r.clone().blob()).size; await c.put(x, r); } catch { fallas++; }
            aviso.textContent = `Guardando ${++hechas} de ${urls.length}`;
          }
        }));
        if (fallas > urls.length / 4) throw new Error('red');
        const f = await caches.open(nombre);
        for (const k of await c.keys()) await f.put(k, await c.match(k));
        aviso.textContent = `Listo. ${paginas.length} lugares guardados (${(peso / 1048576).toLocaleString('es', { maximumFractionDigits: 1 })} MB)${fallas ? `. No se pudieron bajar ${fallas} archivos` : ''}.`;
        rotulo.textContent = 'Actualizar la copia guardada';
      } catch { aviso.textContent = 'No se pudo completar la descarga. Revisa tu conexión y el espacio libre.'; }
      await caches.delete(temporal); g.disabled = false;
    };
  }
}
