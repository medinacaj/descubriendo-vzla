'use strict';
const BASE = document.currentScript.dataset.base, $ = s => document.querySelector(s);
document.documentElement.classList.add('js');

/* Menú */
const abre = $('.abre'), menu = $('#menu');
if (abre) {
  abre.hidden = false;
  const poner = v => { menu.classList.toggle('visible', v); abre.setAttribute('aria-expanded', v); };
  abre.onclick = () => poner(!menu.classList.contains('visible'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('visible')) { poner(false); abre.focus(); } });
}
$('.falla[role=alert]')?.focus();

/* Carruseles: se deslizan con el dedo, se arrastran con el ratón y llevan flechas e indicador de posición */
for (const r of document.querySelectorAll('.riel')) {
  const fichas = [...r.children], nombre = r.getAttribute('aria-label').toLowerCase(), barra = document.createElement('div'), medio = document.createElement('div');
  const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const lugar = k => fichas[Math.min(Math.max(k, 0), fichas.length - 1)].offsetLeft - fichas[0].offsetLeft;
  const ir = k => r.scrollTo({ left: lugar(k), behavior: quieto() ? 'auto' : 'smooth' });
  const boton = (texto, accion) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', texto); b.onclick = accion; return b; };
  const tope = () => r.scrollWidth - r.clientWidth, paso = () => lugar(1) || 1;
  let caben = 1, paginas = 1;
  const primera = () => Math.round(r.scrollLeft / paso());
  const [atras, sigue] = [['Ver anteriores', -1], ['Ver siguientes', 1]].map(([t, d]) => {
    const b = boton(`${t}: ${nombre}`, () => ir(primera() + d * caben));
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
    return b;
  });
  barra.className = 'mover'; barra.append(atras, medio, sigue); r.after(barra);
  const ver = () => {
    const fin = r.scrollLeft >= tope() - 8, k = fin ? paginas - 1 : Math.min(Math.round(primera() / caben), paginas - 1);
    atras.disabled = r.scrollLeft < 8; sigue.disabled = fin;
    if (medio.className === 'posicion') medio.textContent = `${fin ? paginas : k + 1} / ${paginas}`;
    else [...medio.children].forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  };
  const medir = () => {
    caben = Math.max(1, Math.floor((r.clientWidth + 18) / paso())); paginas = Math.ceil(fichas.length / caben); barra.hidden = tope() < 8;
    medio.className = paginas > 6 ? 'posicion' : 'puntos'; medio.replaceChildren();
    if (paginas <= 6) for (let i = 0; i < paginas; i++) medio.append(boton(`Ir al grupo ${i + 1} de ${paginas}: ${nombre}`, () => ir(i * caben)));
    ver();
  };
  let x0 = null, s0 = 0, movio = false;
  r.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { x0 = e.clientX; s0 = r.scrollLeft; movio = false; } });
  addEventListener('pointermove', e => {
    if (x0 === null) return;
    if (!movio && Math.abs(e.clientX - x0) > 6) { movio = true; r.classList.add('arrastra'); }
    if (movio) r.scrollLeft = s0 - (e.clientX - x0);
  });
  const soltar = e => {
    if (x0 === null) return;
    const d = x0 - e.clientX; x0 = null;
    if (!movio) return;
    const k = r.scrollLeft / paso(); ir(r.scrollLeft >= tope() - 8 ? fichas.length : d > 0 ? Math.ceil(k - .15) : Math.floor(k + .15));
    setTimeout(() => { r.classList.remove('arrastra'); movio = false; }, quieto() ? 0 : 450);
  };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  r.addEventListener('dragstart', e => e.preventDefault());
  r.addEventListener('click', e => { if (movio) { e.preventDefault(); e.stopPropagation(); } }, true);
  r.addEventListener('scroll', ver, { passive: true }); addEventListener('resize', medir); medir();
  if (!('solo' in r.dataset) || quieto()) continue;

  /* Avance automático: espera mientras alguien lo usa, si no está a la vista o si se pulsa la pausa */
  let detenido = false, encima = false, visible = false, desde = Date.now();
  const dibujo = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${p}"/></svg>`;
  const pausa = boton('', () => { detenido = !detenido; desde = Date.now() - 3000; rotular(); });
  const rotular = () => { pausa.innerHTML = dibujo(detenido ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'); pausa.setAttribute('aria-label', detenido ? `Reanudar el avance automático: ${nombre}` : `Pausar el avance automático: ${nombre}`); };
  rotular(); pausa.className = 'pausa'; barra.append(pausa);
  const tocar = () => { desde = Date.now() + 4000; };
  for (const e of [r, barra]) {
    e.addEventListener('pointerenter', x => { if (x.pointerType === 'mouse') encima = true; });
    e.addEventListener('pointerleave', () => { encima = false; desde = Date.now() - 2000; });
    for (const t of ['pointerdown', 'touchmove', 'wheel', 'keydown']) e.addEventListener(t, tocar, { passive: true });
  }
  new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; desde = Date.now(); }, { threshold: .4 }).observe(r);
  setInterval(() => {
    const teclado = [r, barra].some(e => e.querySelector(':focus-visible') || e.matches(':focus-visible'));
    if (detenido || encima || teclado || !visible || document.hidden || x0 !== null || barra.hidden) { if (teclado || document.hidden) desde = Date.now(); return; }
    if (Date.now() - desde < 4000) return;
    desde = Date.now(); ir(r.scrollLeft >= tope() - 8 ? 0 : primera() + 1);
  }, 250);
}

/* Las tarjetas entran al llegar a ellas. Las que ya se ven al cargar no se tocan. */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const fila = new Map(), ver = new IntersectionObserver(l => {
    fila.clear();
    for (const { target, isIntersecting, boundingClientRect: r } of l) if (isIntersecting) for (const t of target.closest('.riel')?.querySelectorAll('.espera') ?? [target]) {
      const y = Math.round(r.top), k = fila.get(y) ?? 0; fila.set(y, k + 1);
      t.style.setProperty('--turno', `${Math.min(k, 5) * 70}ms`); t.classList.replace('espera', 'entra'); ver.unobserve(t);
      t.addEventListener('animationend', () => { t.classList.remove('entra'); t.style.removeProperty('--turno'); }, { once: true });
    }
  }, { rootMargin: '0px 200px' });
  for (const t of document.querySelectorAll('.tarjeta,.fiesta,.estados li,.planes article,.pasos li,blockquote'))
    if (t.getBoundingClientRect().top > innerHeight) { t.classList.add('espera'); ver.observe(t); }
}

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
