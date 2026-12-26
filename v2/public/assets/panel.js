'use strict';
for (const b of document.querySelectorAll('[data-confirmar]')) b.addEventListener('click', e => {
  if (b.dataset.lista) return;
  e.preventDefault(); const t = b.textContent; b.dataset.lista = 1; b.textContent = b.dataset.confirmar;
  setTimeout(() => { delete b.dataset.lista; b.textContent = t; }, 5000);
});
for (const b of document.querySelectorAll('[data-copiar-de]')) b.onclick = async () => {
  const c = document.getElementById(b.dataset.copiarDe);
  try { await navigator.clipboard.writeText(c.value); b.textContent = 'Copiado'; } catch { c.select(); }
};
const cat = document.getElementById('c-categoria'), tipos = document.getElementById('tipos');
if (cat && tipos) { const v = () => { tipos.hidden = cat.value !== 'Hospedaje'; }; cat.addEventListener('change', v); v(); }
const foto = document.getElementById('c-foto'), datos = document.getElementById('datos-foto');
if (foto && datos) { const v = () => { datos.hidden = !foto.files.length; }; foto.addEventListener('change', v); v(); }
const f = document.querySelector('[data-cambios]');
if (f) { let sucio = false; f.addEventListener('input', () => { sucio = true; }); f.addEventListener('submit', () => { sucio = false; }); addEventListener('beforeunload', e => { if (sucio) e.preventDefault(); }); }
document.querySelector('.falla')?.focus();
document.querySelector('.panel nav [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
