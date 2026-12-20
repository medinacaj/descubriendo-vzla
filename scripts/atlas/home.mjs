import { staySection, stayNav } from "./stays.mjs";
import assert from "node:assert/strict";

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (letter) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        letter
      ],
  );
// Motivos gráficos originales, sin atribuir fotografías a las celebraciones.
const motifs = {
  carnaval: `<g transform="translate(212 94) rotate(-10)">
   <path fill="#125469" d="M-15 9Q-98-19-74-68Q-15-56-15 9"/><path fill="#e64745" d="M-9 4Q-56-47-11-83Q27-53-9 4"/><path fill="#078b85" d="M0 1Q-2-56 59-69Q66-28 0 1"/><path fill="#ffbc3e" d="M13-2Q51-49 89-32Q71 11 13-2"/>
   <path stroke="#ffedba" stroke-width="3" fill="none" d="M0 14L-62-52M-8 8L-12-64M0 6L48-54M7 9L65-25"/>
   <path fill="#643656" stroke="#ffd771" stroke-width="5" d="M-78-9Q-26-32 0-8Q26-32 78-9L62 20Q51 42 18 31L0 46L-18 31Q-51 42-62 20Z"/>
   <path fill="#fff7d7" d="M-56 3Q-25-3-15 18Q-43 24-56 3M56 3Q25-3 15 18Q43 24 56 3"/><path fill="#ec5946" d="M0-17L12 0L0 18L-12 0Z"/></g>`,
  corpus: `<g transform="translate(212 85)">
    <path fill="#1c3a52" d="M-28-3Q-107-30-61-75Q-72-35-19-43L19-43Q72-35 61-75Q107-30 28-3"/>
    <path fill="#cb3d2c" stroke="#762637" stroke-width="4" d="M-61-28Q0-63 61-28L53 22L27 56H-27L-53 22Z"/>
    <path fill="#ffb62a" d="M-61-27L-11-10L0-40L11-10L61-27L44-3L0 19L-44-3Z"/>
    <g fill="#fffbea"><circle cx="-27" r="15"/><circle cx="27" r="15"/><path d="M-36 19L-21 27L-25 43ZM36 19L21 27L25 43Z"/></g>
    <g fill="#163653"><circle cx="-24" r="8"/><circle cx="24" r="8"/><path d="M-17 35Q0 24 17 35Q0 50-17 35"/></g>
    <path fill="#29afa3" d="M0-14L13 20H-13Z"/></g>`,
  juan: `<g transform="translate(202 89) rotate(-12)">
    <path fill="#bd5532" d="M-56-31H56L41 53Q0 76-41 53Z"/>
    <path fill="#702f34" d="M-12-31H56L41 53Q16 66-12 62Z"/>
    <path stroke="#ffd67c" stroke-width="4" fill="none" d="M-53-31L-30 51L-24-20L-1 61L11-20L27 52L50-29"/>
    <path stroke="#183d52" stroke-width="10" fill="none" d="M-49 14Q0 31 49 14M-43 46Q0 65 43 46"/>
    <ellipse cy="-31" rx="58" ry="18" fill="#ffe6af" stroke="#754038" stroke-width="6"/>
    <path stroke="#542e36" stroke-width="7" stroke-linecap="round" d="M-11-32L-74-85M16-32L87-65"/></g>`,
  pedro: `<g transform="translate(220 97) rotate(54)">
    <path fill="#743635" d="M-10-108H10V-14H-10Z"/><path fill="#382e3e" d="M-14-113H14V-79H-14Z"/>
    <path fill="#f1a330" stroke="#763839" stroke-width="6" d="M0-39C-41-48-30-8-41 4C-78 55 78 55 41 4C30-8 41-48 0-39Z"/>
    <circle r="16" cy="-7" fill="#352d3e" stroke="#ffe595" stroke-width="3"/><path stroke="#552b35" stroke-width="6" d="M-20 21H20"/><path stroke="#ffecbe" stroke-width="2" d="M-4-96V22M4-96V22"/></g>
    <g transform="translate(142 62) rotate(-13)"><path fill="#20394b" d="M-37 0L-43-44Q0-51 43-44L37 0Z"/><path stroke="#e64b36" stroke-width="10" d="M-38-10H38"/><ellipse rx="57" ry="9" fill="#172c3c"/></g>`,
};
const festivities = [
  [
    "carnaval",
    "Carnaval de El Callao",
    "El Callao · Bolívar",
    "Lunes y martes de Carnaval",
    "#ffd592",
    "#f39265",
    "el-carnaval-de-el-callao-representacion-festiva-de-una-memoria-e-identidad-cultural-01198",
  ],
  [
    "corpus",
    "Diablos Danzantes",
    "Corpus Christi · Venezuela",
    "Jueves de Corpus Christi",
    "#bce7e0",
    "#57b4a8",
    "diablos-danzantes-de-venezuela-00639",
  ],
  [
    "juan",
    "San Juan Bautista",
    "Costa central de Venezuela",
    "23 y 24 de junio",
    "#ffc8ac",
    "#e88972",
    "ciclo-festivo-alrededor-de-la-veneracion-y-culto-de-san-juan-bautista-01682",
  ],
  [
    "pedro",
    "Parranda de San Pedro",
    "Guarenas y Guatire · Miranda",
    "29 de junio",
    "#c0e1ef",
    "#7daece",
    "la-parranda-de-san-pedro-de-guarenas-y-guatire-00907",
  ],
];
function festivalCard([key, title, area, when, sky, mountain, slug]) {
  return `<a target="_blank" rel="noopener noreferrer" data-feast="${key}" href="https://ich.unesco.org/es/RL/${slug}">
 <svg aria-hidden="true" viewBox="0 0 360 160" width="360" height="160" preserveAspectRatio="xMidYMid slice">
 <path fill="${sky}" d="M0 0H360V160H0Z"/><circle cx="212" cy="94" r="80" fill="#fff7ce" opacity=".77"/>
 <path fill="${mountain}" d="M0 96Q65 52 147 107T295 85L360 59V160H0Z"/>
 <path fill="#15455c" opacity=".26" d="M0 115Q52 81 110 121T271 110T360 103V160H0Z"/>
 <g fill="none" stroke-width="5"><path stroke="#fff4cd" d="M48 94l12 6m232-38 10-11M114 82l-4-13M320 111l10 5"/><path stroke="#127979" d="M84 119l-3 12m216-45 12-5M333 16l-7 13"/><path stroke="#c73d30" d="M87 65l9 9m-71 46 8-9m272 14 5 13M117 23l5 11"/></g>
 ${motifs[key]}</svg>
 <span class="feast-date">${when}</span><span class="feast-area">${area}</span><strong>${title} <span aria-hidden="true"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 13 13 3M4 3h9v9"/></svg></span></strong>
 </a>`;
}
const agenda = `<section class="section festivities" id="agenda" aria-labelledby="agenda-title">
 <div class="section-head"><div><span class="eyebrow">Calendario</span><h2 id="agenda-title">Fiestas de Venezuela</h2></div></div>
 <div class="fiestas">${festivities.map(festivalCard).join("")}</div>
 <p>Fechas tradicionales de referencia. Consulta la programación local antes de viajar. Cada tarjeta abre la reseña de la UNESCO.</p></section>`;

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
    `<nav aria-label="Principal">${nav("explorar")}${stayNav}${nav("directorio")}<a href="#creadores">Creadores</a><a href="#agenda">Calendario</a></nav>
 <a class="ad-link" href="https://descubriendovenezuela.pulsove.site/admin/?v=anunciar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M3 9h5l11-5v15L8 14H3zM8 9v5m-3 0 2 6h3l-2-6m14-5v5"/></svg>Publica tu anuncio</a></header>`;
  const intro = `<section class="atlas-home" aria-label="Atlas de viaje">
 <h1 class="sr-title">Atlas de viaje de Venezuela</h1>
 <a class="skip" href="#hospedajes">Saltar a hospedajes</a>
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
      "</small></footer>",
      `<a class="site-author" href="https://www.linkedin.com/in/medinacaj/" target="_blank" rel="noopener noreferrer" aria-label="Creador del sitio @medinacaj en LinkedIn"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M2 8h4v14H2zm2-6a2.3 2.3 0 1 1 0 4.6A2.3 2.3 0 0 1 4 2zm5 6h4v2q1-2.4 4.1-2.4c4 0 5 2.4 5 6V22H18v-7.5c0-2-.5-3-2.2-3-1.9 0-2.6 1.2-2.6 3V22H9Z"/></svg>Creador del sitio <b>@medinacaj</b><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 13 13 3M4 3h9v9"/></svg></a></small></footer>`,
    )
    .replace(
      "<div>",
      `<div><a href="${base}estados/">Explora por estado</a><a href="#hospedajes">Hospedajes</a><a href="${base}atlas/">Atlas de viaje</a>${business ? '<a href="mailto:contacto@pulsove.site">Contacto</a>' : ""}`,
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
    staySection(catalog, base, escape, !!business) +
    picks +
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
