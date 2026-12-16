// Una sola colección para los alojamientos del catálogo y los enlaces del Atlas.
const lead = [
  "posada-la-ardilena",
  "hotel-humboldt",
  "estancia-altos-de-veracruz",
];
const types = [
  ["all", "Todos"],
  ["posada", "Posadas"],
  ["hotel", "Hoteles"],
  ["campo", "Fincas y estancias"],
];
const kind = (p) =>
  /^(Posada |Los Ranchos de Chano$)/.test(p.name)
    ? "posada"
    : /^(Finca |Estancia )/.test(p.name)
      ? "campo"
      : "hotel";
const icons = {
  bed: "M3 19V5m0 11h18v3m0-3v-5a2 2 0 0 0-2-2h-7v7M3 13h9M6 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0",
  search: "M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 6",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  heart: "M12 21 3.7 13C-2.2 6.8 6 0 12 6.6 18 0 26.2 6.8 20.3 13Z",
  up: "M6 18 18 6M6 6h12v12",
  arrow: "M3 12h17m-6-6 6 6-6 6",
};
const icon = (name) =>
  `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${icons[name]}"/></svg>`;
export const stayNav = `<a class="stay-nav" href="#hospedajes">${icon("bed")}Hospedajes</a>`;
export const ownerLink =
  "https://descubriendovenezuela.pulsove.site/admin/?v=anunciar&amp;espacio=hospedajes";

// Viñetas originales por tipo. No representan la arquitectura de un negocio concreto.
const vignettes = `<svg aria-hidden="true" focusable="false" width="0" height="0" class="stay-art"><defs>
<g id="palm"><path d="M6 103Q20 53 1 5" fill="none" stroke="#123f4c" stroke-width="6"/>
<path fill="#125459" d="M0 4Q-23-28-54 5Q-26-6-8 5Q-50 3-43 39Q-28 16-6 11Q-20 31-4 49L4 13Q20 18 34 37Q35 13 10 6Q37-5 53 14Q45-18 10 0Q33-25 48-17Q29-42 3-4Q-1-32-28-33Q-9-19 0 4Z"/></g>
<g id="pine"><path fill="#185056" d="M0 8V-46" stroke="#113747" stroke-width="4"/><path fill="currentColor" d="M0-76-13-44H-8L-20-21H-13L-27 0H27L13-21H20L8-44H13Z"/></g>
<symbol id="scene-posada" viewBox="0 0 420 185">
 <path fill="#ffdfa6" d="M0 0H420V185H0Z"/><circle cx="303" cy="77" r="49" fill="#fff5d9"/>
 <path fill="#f0a46c" d="M0 95Q44 55 93 75T181 74Q221 65 260 90T320 92Q360 62 420 72V132H0Z"/>
 <path fill="#4eaaa6" d="M0 106H420V185H0Z"/><path d="M236 116h83m-36 10h74m-123 20h40m76 8h98m-175-16h69" stroke="#fbecd0" stroke-width="3"/>
 <path fill="#227876" d="M0 79Q81 95 158 136L285 185H0Z"/><path fill="#ffe3a5" d="M68 82H204V140H68Z"/>
 <path d="M45 89 80 48H196L227 89Z" fill="#b14f35"/><path d="m63 83 31-35m-11 37 26-37m-7 37 20-37m-4 37 14-37" stroke="#e47745" stroke-width="4"/>
 <path d="M77 139v-27q12-27 26 0v27m10 0v-27q12-27 26 0v27m10 0v-27q12-27 26 0v27" fill="#1f5c61"/>
 <path d="M62 142h151M42 89h187" stroke="#173e4e" stroke-width="6"/>
 <use href="#palm" transform="translate(27 40) scale(1.15)"/><use href="#palm" transform="translate(386 34) scale(-1.4 1.4)"/>
 <path d="M0 131Q66 113 144 151T310 184Q372 137 420 152V185H0Z" fill="#124351"/>
</symbol>
<symbol id="scene-hotel" viewBox="0 0 420 185">
 <path fill="#c1e3e7" d="M0 0H420V185H0Z"/><circle fill="#fff4d9" cx="108" cy="75" r="45"/>
 <path fill="#73b4b1" d="M0 82 66 45 163 107 240 52 318 94 420 50V185H0Z"/>
 <path fill="#387885" d="M0 117 100 80 168 125 251 99 420 135V185H0Z"/>
 <path fill="#fef3d7" d="M50 172V90h117v82m-16 0V30h109v142m-4 0V65h101v107"/>
 <path fill="#d28350" d="M147 30h117v9H147zm-102 56h106v10H45zm216-24h102v9H261z"/>
 <path stroke="#20516a" stroke-width="10" stroke-dasharray="12 9" d="M165 53h90m-90 23h90m-90 23h90m-90 23h90m18-35h80m-80 23h80M63 114h75m-75 20h75m132 0h80"/>
 <path fill="#16445b" d="M184 140h42v38h-42zM0 148Q110 176 221 164T420 136V185H0Z"/>
 <use href="#palm" transform="translate(376 83) scale(-.85 .85)"/><use href="#palm" transform="translate(20 72) scale(.93)"/>
</symbol>
<symbol id="scene-campo" viewBox="0 0 420 185">
 <path fill="#dce9d8" d="M0 0H420V185H0Z"/><circle cx="136" cy="60" r="43" fill="#fff1bd"/>
 <path d="M0 81 57 42 107 78 157 55 179 64 238 24 330 88 420 33V185H0Z" fill="#88b7a6"/>
 <path d="M0 45 146 108 226 77 275 88 420 50V185H0Z" fill="#4b9082"/>
 <path d="M0 90Q84 70 214 122T420 100V185H0Z" fill="#b0c36c"/>
 <path d="M0 156Q133 146 205 122T420 80V185H0Z" fill="#729e60"/>
 <path d="M169 107h103v41H169Z" fill="#ffe5b1"/><path d="M157 112l37-46h56l40 46Z" fill="#a85432"/>
 <path d="M166 113l35-44 37 44Z" fill="#ffe5b1"/><path d="M157 114 200 63l45 51" stroke="#813f30" stroke-width="7" fill="none"/>
 <path fill="#204b4c" d="M191 148v-28h17v28m31-28h21v15h-21Z"/>
 <use href="#pine" transform="translate(100 133) scale(.8)" color="#236758"/><use href="#pine" transform="translate(65 148) scale(1.5)" color="#125455"/>
 <use href="#pine" transform="translate(328 140) scale(1.3)" color="#2a6a59"/><use href="#pine" transform="translate(376 135) scale(1.7)" color="#15504f"/>
 <path d="M0 139Q70 116 232 150Q344 103 420 111V185H0Z" fill="#357563"/><path d="M0 133Q121 168 199 164T420 139V185H0Z" fill="#174751"/>
</symbol></defs></svg>`;

export function staySection(catalog, base, escape, commercial = false) {
  const rank = (p) =>
    lead.indexOf(p.id) < 0 ? lead.length : lead.indexOf(p.id);
  const items = catalog
    .filter((p) => p.category === "Hospedaje")
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "es"));
  const regions = [...new Set(items.map((p) => p.region))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const action = commercial
    ? "/admin/?v=anunciar&amp;espacio=hospedajes"
    : ownerLink;
  const card = (p) => {
    const type = kind(p),
      town = [p.locality, p.region]
        .filter((s, i, a) => s && a.indexOf(s) === i)
        .join(" · ");
    const photo = p.photo;
    const href = base + "lugares/" + p.id + "/";
    const visual = photo
      ? `<img src="${base}${photo.src}" alt="${escape(photo.alt)}" width="420" height="185" loading="lazy" decoding="async">`
      : `<svg aria-hidden="true" viewBox="0 0 420 185" preserveAspectRatio="xMidYMid slice"><use href="#scene-${type}"/></svg>`;
    const rights = photo
      ? `<a href="${escape(photo.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(photo.author)}</a> · <a href="${escape(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escape(photo.license)}</a>`
      : "Ilustración";
    return `<li data-stay-id="${escape(p.id)}" data-region="${escape(p.region)}" data-type="${type}">
      <div class="stay-visual">${visual}<small>${rights}</small></div>
      <div class="stay-info"><span class="stay-location">${icon("pin")}<span>${escape(town)}</span></span>
      <h3><a href="${href}">${escape(p.name)}</a></h3>
      <a class="stay-view" aria-label="Ver hospedaje · ${escape(p.name)}" href="${href}">Ver hospedaje ${icon("arrow")}</a></div>
      <button type="button" class="stay-save" hidden>${icon("heart")}</button></li>`;
  };
  return `<section class="section lodging" id="hospedajes" aria-labelledby="stay-title" tabindex="-1">
  ${vignettes}
  <div class="stay-heading"><div><span class="eyebrow">DÓNDE QUEDARTE</span><h2 id="stay-title">Hospedajes</h2></div>
  <a class="stay-owner" href="${action}">Promociona tu hospedaje ${icon("up")}</a></div>
  <div id="stay-sponsors" hidden></div>
  <div class="stay-filters" hidden>
    <div class="stay-types" role="group" aria-label="Tipo de hospedaje">${types.map(([key, title]) => `<button type="button" data-type="${key}" aria-pressed="${key === "all"}">${title}</button>`).join("")}</div>
    <label class="stay-search">${icon("search")}<input type="search" id="stay-query" placeholder="Nombre o localidad" aria-label="Buscar hospedaje por nombre o localidad"></label>
    <label class="stay-select">${icon("pin")}<select id="stay-region" aria-label="Filtrar por territorio"><option value="">Todos los territorios</option>${regions.map((r) => `<option>${escape(r)}</option>`).join("")}</select></label>
  </div>
  <div class="stay-feedback"><span id="stay-count" role="status">${items.length} hospedajes en ${regions.length} territorios</span><button id="stay-reset" type="button" hidden>Limpiar filtros</button></div>
  <ul class="stays" id="stay-list">${items.map(card).join("")}</ul>
  <div class="stay-foot"><button id="stay-all" type="button" hidden aria-controls="stay-list">Ver los ${items.length} hospedajes</button>
  <a href="${base}posadas/">Posadas y planes en familia ↗</a></div></section>`;
}
