import assert from "node:assert/strict";

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (letter) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        letter
      ],
  );
const ideas = [
  [
    "En pareja",
    "Margarita",
    "pampatar",
    "playa-el-agua",
    "posada-casa-el-pozo",
  ],
  [
    "En familia",
    "Caracas",
    "museo-de-los-ninos-caracas",
    "museo-de-bellas-artes-de-caracas",
    "plaza-bolivar-de-caracas",
  ],
  [
    "Aventura",
    "Andes de Mérida",
    "merida-ciudad",
    "laguna-de-mucubaji",
    "parque-nacional-sierra-nevada",
  ],
  [
    "Gastronomía",
    "Miranda",
    "mercado-municipal-de-chacao",
    "la-cuadra-gastronomica",
    "centro-historico-de-el-hatillo",
  ],
];
const fiestas = [
  [
    "Carnaval",
    "El Callao",
    "el-carnaval-de-el-callao-representacion-festiva-de-una-memoria-e-identidad-cultural-01198",
  ],
  [
    "Corpus Christi",
    "Diablos Danzantes",
    "diablos-danzantes-de-venezuela-00639",
  ],
  [
    "23 y 24 de junio",
    "San Juan Bautista",
    "ciclo-festivo-alrededor-de-la-veneracion-y-culto-de-san-juan-bautista-01682",
  ],
  [
    "29 de junio",
    "Parranda de San Pedro",
    "la-parranda-de-san-pedro-de-guarenas-y-guatire-00907",
  ],
];

function plans(catalog, base) {
  const index = new Map(catalog.map((p) => [p.id, p]));
  const link = (id) => {
    const p = index.get(id);
    assert(p, "Destino no encontrado " + id);
    return `<a href="${base}lugares/${id}/">${escape(p.name)}</a>`;
  };
  const stays = catalog
    .filter((p) => p.category === "Hospedaje")
    .sort(
      (a, b) =>
        a.region.localeCompare(b.region, "es") ||
        a.name.localeCompare(b.name, "es"),
    );
  const regions = Array.from(new Set(stays.map((p) => p.region)));
  const first = regions
    .map((r) => stays.find((p) => p.region === r))
    .slice(0, 6);
  return `<section class="section journey" aria-labelledby="ideas-title">
 <div class="section-head"><div><span class="eyebrow">IDEAS PARA TU VIAJE</span><h2 id="ideas-title">Escapadas para compartir</h2></div>
 <a class="text-link" href="${base}explorar/?guardados=1&amp;plan=1">Organizar mis días ↗</a></div>
 <div class="ideas">${ideas
   .map(
     ([
       topic,
       region,
       ...ids
     ]) => `<details name="ideas"><summary><span>${topic}</span><strong>${region}</strong></summary>
 <ol>${ids.map((id) => `<li>${link(id)}</li>`).join("")}</ol>
 <button hidden type="button" data-journey="${ids.join(",")}">Guardar las tres paradas</button></details>`,
   )
   .join("")}</div>
 <p id="journey-note" role="status">Elige una escapada para ver sus tres paradas. Puedes cambiar el orden en Mi viaje.</p></section>
 <section class="section lodging" id="hospedajes" aria-labelledby="stay-title">
 <div class="section-head"><div><span class="eyebrow">DÓNDE DORMIR</span><h2 id="stay-title">Posadas y hoteles</h2></div>
 <label hidden>Filtrar por territorio <select id="stay-region"><option value="">Todos los territorios</option>${regions.map((r) => `<option>${escape(r)}</option>`).join("")}</select></label></div>
 <ul class="stays">${stays.map((p) => `<li data-region="${escape(p.region)}"${first.includes(p) ? ' data-initial=""' : ""}><span>${escape([p.locality, p.region].filter((s, i, a) => s && a.indexOf(s) === i).join(" · "))}</span>${link(p.id)}</li>`).join("")}</ul>
 <div class="stay-foot"><button id="stay-all" type="button" hidden>Ver los ${stays.length} alojamientos</button><a href="${base}posadas/">Guía de posadas ↗</a></div></section>`;
}
const agenda = `<section class="section festivities" id="agenda" aria-labelledby="agenda-title">
 <div class="section-head"><div><span class="eyebrow">CALENDARIO CULTURAL</span><h2 id="agenda-title">Fiestas de Venezuela</h2></div></div>
 <div class="fiestas">${fiestas.map(([date, label, slug]) => `<a rel="noopener noreferrer" target="_blank" href="https://ich.unesco.org/es/RL/${slug}"><span>${date}</span>${label} ↗</a>`).join("")}</div>
 <p>Fechas tradicionales recogidas por la UNESCO. Confirma la programación de cada año antes de viajar.</p></section>`;

// Acepta tanto las secciones de Pages como las personalizadas por el editor de PulsoVE.
export function atlasFirst(html, catalog, base = "/descubriendovenezuela/") {
  const once = (pattern) => {
    const matches = Array.from(html.matchAll(pattern));
    assert.equal(matches.length, 1, String(pattern));
    return matches[0][0];
  };
  const picks = once(
    /<section class="section page-width editor-picks"[^>]*>[\s\S]*?<\/section>/g,
  )
    .replace(" aria-labelledby", ' id="destacados" aria-labelledby')
    .replace("Ver destinos fotografiados ↗", "Ver más fotos ↗");
  const creators = once(
    /<section class="editorial-creators section [^>]+>[\s\S]*?<\/section>/g,
  );
  const news = once(
    /<section class="editorial-news section [^>]+>[\s\S]*?<\/section>/g,
  );
  const business =
    html.match(/<aside class="vem-business">[\s\S]*?<\/aside>/)?.[0] || "";
  const oldHeader = once(/<header>[\s\S]*?<\/header>/g);
  const nav = (slug) =>
    Array.from(
      oldHeader.matchAll(/<a href="[^"]+"[^>]*>[^<]+<\/a>/g),
      (m) => m[0],
    ).find((a) => a.startsWith('<a href="' + base + slug + "/")) || "";
  assert(nav("explorar") && nav("posadas"));
  const header =
    oldHeader.slice(0, oldHeader.indexOf("<nav")) +
    `<nav aria-label="Principal">${nav("explorar")}${nav("posadas")}${nav("directorio")}<a href="#creadores">Creadores</a><a href="#agenda">Agenda</a></nav>
 <a class="travel-link" href="${base}explorar/?guardados=1&amp;plan=1"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21 3.7 13C-2.2 6.8 6 0 12 6.6 18 0 26.2 6.8 20.3 13Z"/></svg>Mi viaje <b>0</b></a></header>`;
  const intro = `<section class="atlas-home" aria-label="Atlas de viaje">
 <h1 class="sr-title">Atlas de viaje de Venezuela</h1>
 <a class="skip" href="#destacados">Saltar a destinos destacados</a>
 <div class="atlas-fallback"><a href="${base}atlas/">Atlas de viaje ↗</a><a href="${base}mapa/">Ver el mapa por estados</a></div></section>`;
  let prefix = html
    .slice(0, html.indexOf("<header>"))
    .replace("<body>", '<body class="home-guide">')
    .replace(/<link rel="stylesheet" href="[^"]*cinematic-hero\.css">/g, "");
  if (!prefix.includes("atlas/inicio.css"))
    prefix = prefix.replace(
      "</head>",
      `<link rel="stylesheet" href="${base}atlas/inicio.css"><script src="${base}atlas/inicio.js" defer></script></head>`,
    );
  const footer = html
    .slice(html.indexOf("<footer>"))
    .replace(
      "<div>",
      `<div><a href="${base}estados/">Explora por estado</a><a href="${base}atlas/">Atlas de viaje</a>${business ? '<a href="mailto:contacto@pulsove.site">Contacto</a>' : ""}`,
    )
    .replace(/<a href="\/admin\/\?v=anunciar">Anuncia tu negocio<\/a>/, "");
  const bottom =
    business ||
    `<aside class="vem-business"><div><b>¿Conoces un lugar que falta?</b> Comparte los datos de una posada, comercio o experiencia local.</div><a href="${base}contribuir/">Proponer un lugar ↗</a></aside>`;
  const output =
    prefix +
    header +
    '<main id="contenido">' +
    intro +
    picks +
    plans(catalog, base) +
    '<div class="editorial-highlights">' +
    creators +
    agenda +
    news +
    "</div>" +
    bottom +
    "</main>" +
    footer;
  assert(
    !/cinematic-hero|territory-map-promo|experience-shortcuts/.test(output),
  );
  return output;
}
