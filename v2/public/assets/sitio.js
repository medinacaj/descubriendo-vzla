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

/* Flechas de las filas que se desplazan */
for (const r of document.querySelectorAll('.riel')) {
  const mas = r.previousElementSibling?.querySelector('.mas');
  if (!mas) continue;
  const caja = document.createElement('div'), flecha = mas.querySelector('svg');
  caja.className = 'mover'; mas.replaceWith(caja); caja.append(mas);
  const botones = [['Anteriores', -1], ['Siguientes', 1]].map(([texto, d]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `${r.getAttribute('aria-label')}: ${texto.toLowerCase()}`); b.append(flecha.cloneNode(true));
    b.onclick = () => r.scrollBy({ left: d * r.clientWidth * .85, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    caja.append(b); return b;
  });
  const ver = () => { botones[0].disabled = r.scrollLeft < 8; botones[1].disabled = r.scrollLeft + r.clientWidth > r.scrollWidth - 8; };
  r.addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver); ver();
}

/* Las tarjetas entran al llegar a ellas. Las que ya se ven al cargar no se tocan. */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const fila = new Map(), ver = new IntersectionObserver(l => {
    fila.clear();
    for (const { target: t, isIntersecting, boundingClientRect: r } of l) if (isIntersecting) {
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
