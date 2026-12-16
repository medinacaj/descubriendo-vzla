import assert from "node:assert/strict";

// La portada de PulsoVE incluye además su directorio y los atributos del editor.
// Transformar únicamente los bloques conocidos, sin regenerar las fichas del sitio.
export function atlasFirst(html, base = "/descubriendovenezuela/") {
  const replaceOnce = (pattern, replacement) => {
    assert.equal([...html.matchAll(pattern)].length, 1, String(pattern));
    html = html.replace(pattern, replacement);
  };
  replaceOnce(/<nav class="cinematic-hero__categories"[^>]*>[\s\S]*?<\/nav>/g, "");
  replaceOnce(/<nav class="experience-shortcuts"[^>]*>[\s\S]*?<\/nav>/g, "");
  replaceOnce(/<nav aria-label="Principal">[\s\S]*?<\/nav>/g, (nav) =>
    nav.replace('<a href="' + base + 'atlas/">Atlas</a>', ""),
  );
  replaceOnce(/fetchpriority="high"/g, 'loading="lazy" decoding="async"');
  replaceOnce(/<\/head>/g, '<link rel="stylesheet" href="' + base +
    'atlas/inicio.css"><script src="' + base + 'atlas/inicio.js" defer></script></head>');
  replaceOnce(/<main id="contenido">/g, (main) => main +
    '<section class="atlas-home" aria-label="Atlas de viaje">' +
    '<a class="skip" href="#destacados">Saltar a destinos destacados</a>' +
    '<div class="atlas-fallback"><a href="' + base + 'atlas/">Atlas de viaje ↗</a>' +
    '<a href="' + base + 'mapa/">Ver el mapa por estados</a></div></section>');
  replaceOnce(/<section class="cinematic-hero"/g, '<section class="cinematic-hero" id="destacados"');
  return html;
}
