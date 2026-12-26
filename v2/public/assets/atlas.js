/* Mapa de portada. Conserva el diseño y el motor del atlas original (scripts/atlas/viaje.js) y añade
   catálogo en vivo desde la base, enlaces compartibles, capas bajo demanda y ubicación por territorio. */
"use strict";
(async () => {
const root = document.querySelector(".atlas");
if (!root) return;
const $ = (id) => document.getElementById(id),
  BASE = root.dataset.base,
  ASSETS = BASE + "/assets/atlas/";
const load = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return r.json();
};
let data, rows, gazetteer;
try {
  [data, rows, gazetteer] = await Promise.all([
    load(root.dataset.geo),
    load(BASE + "/datos.json"),
    load(root.dataset.localidades).catch(() => ({})),
  ]);
} catch {
  root.classList.add("sin-mapa");
  return;
}
const T = data.territories,
  bySlug = Object.fromEntries(Object.keys(T).map((k) => [T[k].slug, k])),
  names = JSON.parse(root.dataset.categorias),
  plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const catalog = rows.map((p) => ({
  id: p.i,
  name: p.n,
  state: bySlug[p.e],
  region: T[bySlug[p.e]].name,
  locality: p.l || "",
  category: names[p.c],
  description: p.d,
  tags: (p.x || "").split("|").filter(Boolean),
  // [longitud, latitud, nombre] del pueblo de referencia, nunca del sitio exacto.
  spot: gazetteer[p.e + "|" + plain(p.l || (p.c === "localidades" ? p.n : ""))],
  photo: p.f && { src: p.f, alt: p.t || "", author: p.a, sourceUrl: p.o, license: p.k, licenseUrl: p.u },
}));
const feasts = JSON.parse(root.dataset.fiestas).map((f) => ({
  id: "fiesta-" + f.i,
  feast: f.i,
  name: f.n,
  state: bySlug[f.e],
  region: T[bySlug[f.e]].name,
  locality: f.l,
  category: "Fiestas",
  description: f.d + ". " + (f.z ? "Faltan " + f.z + (f.z === 1 ? " día." : " días.") : "Es ahora."),
  tags: [],
  art: BASE + "/assets/arte/fiesta-" + f.i + ".svg",
  date: f.q,
  short: f.q.replace(/^(\d+) de (...).*/, "$1 $2"),
  source: [f.o, f.a],
}));
const byId = new Map([...catalog, ...feasts].map((p) => [p.id, p])),
  keys = Object.keys(T).sort((a, b) => T[a].name.localeCompare(T[b].name, "es"));
const live = (p) => location.origin + BASE + "/lugares/" + p.id + "/";
const paths = {
  search: "M16 16l5 5 M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-6c1-1 2-2 4-2h3m-3-3 3 3-3 3",
  info: "M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M12 11v6m0-10v.3",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20",
  fold: "m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17",
  pin: "M12 22C9 19 4 13 4 9a8 8 0 0 1 16 0c0 4-5 10-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  near: "M21 3 3 10.5l7.5 3L13.5 21Z",
  cross:
    "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  layers: "m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  down: "m5 9 7 7 7-7",
  up: "m5 15 7-7 7 7",
  x: "M5 5l14 14M19 5 5 19",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  right: "m9 5 7 7-7 7",
  left: "m15 5-7 7 7 7",
  camera:
    "M2 8Q2 6 4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z",
  beach: "M2 13c0-8 9-13 16-8l-3 3-4 1-3 3ZM5 20h15M11 9l5 11M5 11q1-7 9-7",
  hills: "M1 20 10 3l5 9 3-5 5 13ZM7 10l3 2 3-3m2 3 2 4",
  leaf: "M20 3C16 6 8 2 4 10c-4 11 10 14 14 6 2-4 2-9 2-13ZM3 22l11-12",
  culture: "M2 8 12 2l10 6ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20",
  bed: "M2 5v15m20 0v-6H2m8 0V8h8q4 0 4 4v2M8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  fork: "M3 3v6q0 4 4 4t4-4V3M7 3v18m13 0V3q-5 2-5 11h5",
  shop: "M3 10 5 3h14l2 7M4 12v9h16v-9M3 10q2 5 6 0 3 5 6 0 4 5 6 0M10 21v-6h4v6",
  town: "M2 21h20M4 21V4h10v17m0-12h6v12M8 8h2m-2 4h2m-2 4h2",
  river:
    "M2 7q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 17q2-3 5 0t5 0 5 0 5 0",
  plane:
    "M21 16 14 10V4c0-3-4-3-4 0v6l-7 6v2l7-2v3l-2 2v1l4-1 4 1v-1l-2-2v-3l7 2Z",
  download: "M3 16v5h18v-5M12 2v13m-5-5 5 5 5-5",
  link: "M10 6H4v14h14v-6M13 3h8v8m0-8L10 14",
  check: "m4 12 5 5L20 6",
  play: "M7 4v16l13-8Z",
  pause: "M8 5v14M16 5v14",
  party: "m3 21 5-13 8 8ZM13 3q3 2 1 5m3 4q3-2 5 1M18 5v.1M21 8v.1M9 3v.1",
  calendar: "M4 6h16v15H4ZM4 11h16M8 3v5m8-5v5",
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
const txt = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const nplaces = (n) => n + (n === 1 ? " lugar" : " lugares"),
  noun = (n) => (feastMode() ? n + (n === 1 ? " fiesta" : " fiestas") : nplaces(n)),
  feastMode = () => themes[mode][2] === "fiestas",
  pic = (p, size = 480) => p.art || p.photo.src.replace("-480.webp", "-" + size + ".webp");
const link = (url, label, cl = "") =>
  '<a class="' +
  cl +
  '" href="' +
  txt(url) +
  '" target="_blank" rel="noopener noreferrer">' +
  label +
  "</a>";
const themes = [
  ["Todo", "compass", "", "#b34219"],
  ["Fiestas", "party", "fiestas", "#a5360f"],
  ["Playas", "beach", "playas", "#007d94"],
  ["Montañas", "hills", "montanas", "#38736f"],
  ["Parques", "leaf", "parques", "#388140"],
  ["Cultura", "culture", "Cultura", "#894f95"],
  ["Hospedaje", "bed", "Hospedaje", "#bb4b1b"],
  ["Gastronomía", "fork", "Gastronomía", "#b43445"],
  ["Comercios", "shop", "Negocios y servicios", "#396499"],
  ["Localidades", "town", "Localidades", "#7c6449"],
  ["Naturaleza", "leaf", "Naturaleza", "#2c7954"],
];
const ic = (k) =>
  ({
    Naturaleza: "leaf",
    Cultura: "culture",
    Hospedaje: "bed",
    "Negocios y servicios": "shop",
    Localidades: "town",
    Gastronomía: "fork",
    Fiestas: "party",
  })[k];
let mode = 0,
  area = "",
  town = "",
  onlyPhotos = false,
  at = 0,
  matched = [],
  pool = [],
  groups = {},
  needle = "",
  flat = true,
  background = "relief";
const modal = $("modal"),
  mobile = matchMedia("(max-width:850px)"),
  reduced = matchMedia("(prefers-reduced-motion:reduce)");
const fields = ["photosOnMap", "borders", "cities", "water", "airports"];
const switches = [
  "Postales por territorio",
  "Límites territoriales",
  "Ciudades de referencia",
  "Ríos y embalses",
  "Aeropuertos de referencia",
];
const opts = {
  photosOnMap: true,
  borders: true,
  cities: true,
  water: true,
  airports: false,
};
let toastTimer, noticeTimer, tour = null;
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 2700);
}
function notify(s) {
  $("mapNote").hidden = false;
  $("mapNote").textContent = s;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("mapNote").hidden = true), 2800);
}
function credit(p) {
  let f = p.photo;
  if (p.art)
    return '<div class="credit">Ilustración. Fuente de la fecha: ' + link(p.source[0], txt(p.source[1])) + "</div>";
  if (!f) return "";
  return (
    '<div class="credit">Foto de ' +
    (f.sourceUrl ? link(f.sourceUrl, txt(f.author)) : txt(f.author)) +
    " · " +
    (f.licenseUrl ? link(f.licenseUrl, txt(f.license)) : txt(f.license)) +
    "</div>"
  );
}
function item(p, act = "show", note = "") {
  return (
    '<button class="item" data-' +
    act +
    '="' +
    p.id +
    '">' +
    (p.photo || p.art
      ? '<img loading="lazy" class="thumb" src="' + pic(p) + '" alt="">'
      : '<i class="thumb">' + icon(ic(p.category)) + "</i>") +
    "<span>" +
    txt(p.name) +
    "<small>" +
    txt(note || p.region + " · " + (p.date || p.category)) +
    "</small></span>" +
    icon("right") +
    "</button>"
  );
}
function updateFilters(focus = "", move = false) {
  const tag = themes[mode][2],
    words = norm(needle).split(/\s+/).filter(Boolean);
  if (!area) town = "";
  pool = (feastMode() ? feasts : catalog).filter(
    (p) =>
      (!tag || p.feast || p.category === tag || p.tags.includes(tag)) &&
      (!onlyPhotos || p.photo || p.art) &&
      words.every((w) => p.search.includes(w)),
  );
  groups = Object.fromEntries(
    keys.map((k) => [k, pool.filter((p) => p.state === k)]),
  );
  if (town && !groups[area].some((p) => p.spot?.[2] === town)) town = "";
  matched = town
    ? groups[area].filter((p) => p.spot?.[2] === town)
    : area
      ? groups[area]
      : pool;
  at = Math.max(
    0,
    matched.findIndex((p) => p.id === focus),
  );
  $("photos").hidden = feastMode();
  $("zoneName").textContent = area ? T[area].name : "Toda Venezuela";
  $("choose").classList.toggle("selected", !!area);
  $("photos").setAttribute("aria-pressed", onlyPhotos);
  $("clear").hidden = !(area || mode || needle || onlyPhotos);
  $("themes")
    .querySelectorAll("button")
    .forEach((b, i) => {
      b.setAttribute("aria-pressed", mode === i);
    });
  $("title").textContent = area
    ? town || T[area].name
    : needle
      ? "Resultados"
      : mode
        ? themes[mode][0]
        : "Explora Venezuela";
  $("kicker").textContent =
    [town && T[area].name, area && mode && themes[mode][0]]
      .filter(Boolean)
      .join(" · ") || "Descubriendo Venezuela";
  const regions = new Set(matched.map((p) => p.region));
  $("count").textContent =
    noun(matched.length) +
    (area || !regions.size
      ? ""
      : " en " +
        regions.size +
        (regions.size === 1 ? " territorio" : " territorios"));
  $("seeResults").innerHTML = noun(matched.length) + icon("down");
  renderDetail();
  buildSummary();
  buildZones();
  remember();
  if (move && flat) fitArea(area);
  else redraw();
}
// Qué hay en el territorio elegido, y su fiesta. Cada cifra es también un filtro.
function buildSummary() {
  const box = $("resumen");
  box.hidden = !area;
  if (!area) return;
  const all = catalog.filter((p) => p.state === area);
  box.innerHTML =
    themes
      .map(([name, i, tag, tint], j) => {
        const n = all.filter((p) => p.category === tag).length;
        return n
          ? '<button data-only="' + (mode === j ? 0 : j) + '" aria-pressed="' + (mode === j) + '" style="--tint:' + tint + '" title="' + name + '" aria-label="' + name + ", " + nplaces(n) + '">' + icon(i) + n + "</button>"
          : "";
      })
      .join("") +
    feasts
      .filter((f) => f.state === area)
      .map(
        (f) =>
          '<button data-only="' + themes.findIndex((x) => x[2] === "fiestas") + '" aria-pressed="' + feastMode() + '" style="--tint:#a5360f">' + icon("party") + txt(f.name + " · " + f.short) + "</button>",
      )
      .join("") +
    (town ? '<button data-town="">' + icon("x") + "Salir de " + txt(town) + "</button>" : "");
}
// El contorno corresponde a toda la entidad y nunca suplanta la foto del destino.
function silhouette(k) {
  const rings = T[k].rings,
    points = rings.flat(),
    xs = points.map((a) => a[0]),
    ys = points.map((a) => -a[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  const path = rings
    .map((r) => "M" + r.map(([a, b]) => a + "," + -b).join("L") + "Z")
    .join("");
  const box = [x, y, Math.max(...xs) - x, Math.max(...ys) - y].join(" ");
  return (
    '<div class="emptyCover"><svg class="contour" aria-hidden="true" viewBox="' +
    box +
    '"><path d="' +
    path +
    '" fill-rule="evenodd" vector-effect="non-scaling-stroke"/></svg></div>'
  );
}
function renderDetail() {
  $("scroll").scrollTop = 0;
  if (wide()) $("results").scrollTop = 0;
  const p = matched[at];
  $("other").replaceChildren();
  document.querySelector(".more").hidden = matched.length < 2;
  if (!p) {
    $("detail").innerHTML =
      '<div class="empty"><h2>Sin coincidencias</h2><p>Prueba otra categoría o vuelve a explorar todos los territorios.</p><button id="reset">Ver todo el país</button></div>';
    return;
  }
  let summary = p.description.split(/(?<=[.!?])\s+/)[0];
  if (summary.length > 204)
    summary = summary.slice(0, 200).replace(/\s+\S*$/, "") + "…";
  $("detail").innerHTML =
    '<article><div class="cover">' +
    (p.photo || p.art
      ? '<img alt="' + txt(p.photo?.alt || "") + '" src="' + pic(p, 800) + '">'
      : silhouette(p.state)) +
    '<div class="coverTools"><span class="tag">' +
    icon(ic(p.category)) +
    txt(p.art ? p.date : p.category) +
    "</span>" +
    (p.photo
      ? '<button class="square" data-photo="' +
        p.id +
        '" aria-label="Ampliar foto">' +
        icon("expand") +
        "</button>"
      : "") +
    '</div><div class="coverName">' +
    (p.photo || p.art
      ? ""
      : '<span class="missing">' +
        icon("camera") +
        " Sin fotografía propia</span>") +
    "<h2>" +
    txt(p.name) +
    '</h2><div class="sub">' +
    icon("pin") +
    txt(
      [p.locality, p.region]
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .join(" · "),
    ) +
    "</div></div></div>" +
    credit(p) +
    "<p>" +
    txt(summary) +
    '</p><div class="btns"><a class="btn" href="' +
    (p.art ? BASE + "/calendario/#" + p.feast : live(p)) +
    '">' + (p.art ? "Ver en el calendario " : "Ver ficha ") +
    icon("arrow") +
    "</a>" +
    (matched.length > 1
      ? "<span>" +
        (at + 1) +
        " / " +
        matched.length +
        '</span><button class="square" data-shift="-1" aria-label="Destino anterior">' +
        icon("left") +
        '</button><button class="square" data-shift="1" aria-label="Destino siguiente">' +
        icon("right") +
        "</button>"
      : "") +
    "</div>" +
    extras(p) +
    "</article>";
  const tail = matched.slice(at + 1).concat(matched.slice(0, at));
  $("other").innerHTML = tail
    .slice(0, 6)
    .map((a) => item(a))
    .join("");
  $("moreTitle").textContent = area
    ? "En este territorio"
    : "Más para descubrir";
}
function setFocus(p) {
  if (!flat) setGlobe(false);
  if (!matched.includes(p)) {
    clearFields();
    updateFilters(p.id, true);
  } else {
    at = matched.indexOf(p);
    renderDetail();
    if ((!area && view.z > 1.4) || (area && view.z >= 5.9)) fitArea(p.state);
    else redraw();
  }
}
function clearFields() {
  mode = 0;
  town = "";
  area = needle = $("query").value = "";
  onlyPhotos = false;
  $("themes").scrollLeft = 0;
}
function reset() {
  closeTools();
  clearFields();
  if (!flat) setGlobe(false);
  updateFilters("", true);
}
function choose(k) {
  closeTools();
  if (!flat) setGlobe(false);
  area = k;
  town = "";
  updateFilters("", true);
}
function buildZones() {
  $("zones").innerHTML = ["", ...keys]
    .map(
      (k) =>
        '<button data-zone="' +
        k +
        '" aria-pressed="' +
        (area === k) +
        '">' +
        txt(k ? T[k].name : "Toda Venezuela") +
        "<small>" +
        noun(k ? groups[k].length : pool.length) +
        "</small></button>",
    )
    .join("");
}
function buildLayers() {
  $("filters").innerHTML =
    "<h3>Estilo del mapa</h3>" +
    [
      ["relief", "Relieve", "hills"],
      ["natural", "Vista natural", "leaf"],
    ]
      .map(
        ([k, l, i]) =>
          '<button data-style="' +
          k +
          '" aria-pressed="' +
          (background === k) +
          '">' +
          icon(i) +
          l +
          (background === k ? icon("check") : "") +
          "</button>",
      )
      .join("") +
    "<hr>" +
    fields
      .map(
        (k, i) =>
          '<button role="switch" data-layer="' +
          k +
          '" aria-checked="' +
          opts[k] +
          '">' +
          icon(["camera", "fold", "town", "river", "plane"][i]) +
          switches[i] +
          '<i class="slider"></i></button>',
      )
      .join("") +
    "<p>Cada cifra indica los lugares de un territorio. Toca los dobles aros para separar los territorios agrupados. Al acercarte aparecen más nombres de ciudades. Cuatro aeropuertos sirven de referencia geográfica.</p>";
}
function closeTools() {
  for (let id of ["filters", "zones", "suggest"]) $(id).hidden = true;
  for (let id of ["choose", "layers"])
    $(id).setAttribute("aria-expanded", "false");
}
function tool(btn, id) {
  let show = $(id).hidden;
  closeTools();
  if (show) {
    $(id).hidden = false;
    $(btn).setAttribute("aria-expanded", "true");
    $(id).scrollTop = 0;
  }
}
function suggestions() {
  const q = norm(needle);
  if (!q) {
    $("suggest").hidden = true;
    return;
  }
  const areas = keys
    .filter((k) => norm(T[k].name).includes(q) && groups[k].length)
    .slice(0, 3);
  const best = matched
    .slice()
    .sort(
      (a, b) =>
        Number(norm(b.name).includes(q)) - Number(norm(a.name).includes(q)),
    )
    .slice(0, 5);
  $("suggest").innerHTML =
    areas
      .map(
        (k) =>
          '<button data-scope="' +
          k +
          '">' +
          icon("fold") +
          txt(T[k].name) +
          "<small>" +
          nplaces(groups[k].length) +
          "</small></button>",
      )
      .join("") +
    best
      .map(
        (p) =>
          '<button data-suggestion="' +
          p.id +
          '">' +
          icon("pin") +
          txt(p.name) +
          "<small>" +
          txt(p.region) +
          "</small></button>",
      )
      .join("") +
    (!best.length ? "<p>Sin resultados con estos filtros.</p>" : "");
  $("suggest").hidden = false;
}
function panel(title, content, type) {
  modal.dataset.type = type;
  modal.classList.toggle("lightbox", type === "photo");
  $("heading").textContent = title;
  $("body").innerHTML = content;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function photo(p) {
  panel(
    p.name,
    '<img class="large" src="' +
      pic(p, 800) +
      '" alt="' +
      txt(p.photo.alt) +
      '">' +
      credit(p) +
      "<p>" +
      txt(p.photo.alt) +
      '</p><p class="btns"><a class="btn" href="' +
      live(p) +
      '">Ver ficha</a></p>',
    "photo",
  );
}
function about() {
  panel(
    "Acerca del mapa",
    "<p>Toca una postal o una cifra para filtrar la guía. Las postales y las cifras del país representan territorios completos. Dentro de un estado señalan el pueblo de referencia, no la ubicación exacta de cada lugar. El doble aro agrupa territorios vecinos: tócalo para separarlos.</p>" +
      '<p class="note">Es un mapa de referencia, sin datos en directo, y no delimita fronteras oficiales. Verifica el acceso y los servicios antes de viajar.</p><h3>Origen de los datos</h3><ul><li>' +
      link("https://www.naturalearthdata.com/", "Natural Earth") +
      ": límites, ríos, embalses, ciudades y cuatro aeropuertos.</li><li>" +
      link("https://github.com/matplotlib/basemap", "Basemap") +
      ": relieve sombreado y Blue Marble de la NASA, con recortes y color adaptados.</li><li>" +
      link(ASSETS + "LICENCIAS.txt", "Licencias de Basemap y DM Sans") +
      ".</li><li>" +
      link("https://www.geonames.org/", "GeoNames") +
      ", CC BY 4.0: coordenadas de los pueblos.</li></ul>",
    "info",
  );
}
function expand() {
  const on = root.classList.toggle("wide");
  document.documentElement.classList.toggle("atlas-abierto", on);
  $("expand").innerHTML = icon(on ? "shrink" : "expand");
  $("expand").title = on ? "Cerrar mapa ampliado" : "Ampliar el mapa";
  $("expand").setAttribute("aria-label", $("expand").title);
  document.querySelector(".cabeza").inert = $("themes").inert = on;
  stopTour();
  measure();
}
function showList(on) {
  root.classList.toggle("list-closed", !on);
  $("fold").setAttribute("aria-expanded", on);
  if (width) measure();
  $("fold").title = on ? "Ocultar fichas" : "Mostrar fichas";
  $("fold").setAttribute("aria-label", $("fold").title);
}
// Clima, compartir y accesos al territorio de la ficha visible.
function extras(p) {
  const town = p.locality || p.spot?.[2] || p.region,
    slug = T[p.state].slug;
  const stays = catalog.some(
    (q) => q.state === p.state && q.category === "Hospedaje",
  );
  return (
    '<div class="links">' +
    link(
      "https://www.google.com/search?q=" +
        encodeURIComponent(
          "tiempo en " +
            [...new Set([town, p.region, "Venezuela"])].join(", "),
        ),
      "Clima en " + txt(town) + " ↗",
    ) +
    (p.art ? "" : '<button data-share="' + p.id + '">Compartir</button>') +
    '</div><div class="areaLinks"><a href="' +
    BASE +
    "/regiones/" +
    slug +
    '/">Todo sobre ' +
    txt(p.region) +
    "</a>" +
    (stays && p.category !== "Hospedaje"
      ? '<a href="' +
        BASE +
        "/hospedajes/?estado=" +
        slug +
        '">Hospedajes en ' +
        txt(p.region) +
        "</a>"
      : "") +
    "</div>"
  );
}
async function share(p, button) {
  try {
    if (navigator.share)
      return await navigator.share({ title: p.name, url: live(p) });
    await navigator.clipboard.writeText(live(p));
    button.textContent = "Enlace copiado";
  } catch (e) {
    if (e.name !== "AbortError") toast("No se pudo copiar. Abre la ficha y copia su dirección.");
  }
}
// La posición se compara en este navegador con los contornos y las localidades. No se envía ni se guarda.
function nearby() {
  if (!navigator.geolocation) return toast("Tu navegador no ofrece ubicación.");
  notify("Buscando tu ubicación…");
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      $("mapNote").hidden = true;
      const cos = Math.cos((c.latitude * Math.PI) / 180);
      const km = (p) =>
        111.2 * Math.hypot(p.spot[1] - c.latitude, (p.spot[0] - c.longitude) * cos);
      const close = catalog
        .filter((p) => p.spot && km(p) <= 120)
        .sort((a, b) => km(a) - km(b))
        .slice(0, 12);
      const k = territoryAt(c.longitude, c.latitude);
      if (!k && !close.length) {
        toast("Estás fuera de los territorios del mapa. Elige un estado para empezar.");
        return;
      }
      clearFields();
      choose(k);
      if (close.length)
        panel(
          k ? "Cerca de ti, en " + T[k].name : "Cerca de ti",
          "<p>Distancia aproximada en línea recta hasta la localidad de referencia. El lugar puede estar más lejos.</p>" +
            close
              .map((p) =>
                item(p, "show", p.spot[2] + " · " + Math.max(1, Math.round(km(p))) + " km"),
              )
              .join(""),
          "near",
        );
    },
    () => {
      $("mapNote").hidden = true;
      toast("No pudimos obtener tu ubicación. Elige un estado en el mapa.");
    },
    { timeout: 12000, maximumAge: 300000 },
  );
}
// La dirección refleja el filtro para poder compartirlo o volver con el botón atrás.
function remember() {
  const q = new URLSearchParams(location.search);
  q.delete("estado");
  q.delete("ver");
  if (area) q.set("estado", T[area].slug);
  if (mode) q.set("ver", norm(themes[mode][0]).replace(/\s+/g, "-"));
  history.replaceState(history.state, "", location.pathname + (q.size ? "?" + q : "") + location.hash);
}
function recall() {
  const q = new URLSearchParams(location.search);
  area = keys.find((k) => T[k].slug === q.get("estado")) || "";
  mode = Math.max(0, themes.findIndex(([n]) => norm(n) === q.get("ver")));
}
function start() {
  for (let p of byId.values())
    p.search = norm(
      [p.name, p.locality, p.region, p.category, ...p.tags]
        .filter(Boolean)
        .join(" "),
    );
  document
    .querySelectorAll(".atlas i[data-icon]")
    .forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
  $("layers").setAttribute("aria-label", "Capas del mapa");
  $("themes").innerHTML = themes
    .map(
      ([name, i, , tint], j) =>
        '<button data-mode="' +
        j +
        '" style="--tint:' +
        tint +
        '">' +
        icon(i) +
        name +
        "</button>",
    )
    .join("");
  $("themes").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    mode = +b.dataset.mode;
    closeTools();
    stopTour();
    if (feastMode()) {
      area = town = needle = $("query").value = "";
      onlyPhotos = false;
    }
    updateFilters("", feastMode());
    b.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  $("layers").onclick = () => {
    if (!flat) setGlobe(false);
    buildLayers();
    tool("layers", "filters");
  };
  $("choose").onclick = () => tool("choose", "zones");
  $("photos").onclick = () => {
    onlyPhotos = !onlyPhotos;
    updateFilters();
  };
  $("query").oninput = (e) => {
    needle = e.target.value;
    area = "";
    if (!flat) setGlobe(false);
    updateFilters("", true);
    suggestions();
  };
  $("query").onfocus = () => {
    closeTools();
    suggestions();
  };
  $("query").form.onsubmit = (e) => {
    e.preventDefault();
    closeTools();
    $("query").blur();
    if (mobile.matches && !wide()) $("results").scrollIntoView();
  };
  $("tour").onclick = () => (tour ? stopTour() : startTour());
  $("query").onkeydown = (e) => {
    if (e.key === "ArrowDown") {
      $("suggest").querySelector("button")?.focus();
      e.preventDefault();
    }
  };
  $("clear").onclick = reset;
  $("expand").onclick = expand;
  $("credits").onclick = about;
  $("near").hidden = !navigator.geolocation || !isSecureContext;
  $("near").onclick = nearby;
  $("fold").onclick = () => showList(root.classList.contains("list-closed"));
  for (const id of ["pins", "suggest", "surprise", "zones"])
    $(id).addEventListener("click", () => showList(true));
  $("seeResults").onclick = () => {
    $("results").scrollIntoView({ block: "start" });
  };
  $("toMap").onclick = () => $("chart").scrollIntoView({ block: "center" });
  $("all").onclick = () =>
    panel(
      "Lista · " + noun(matched.length),
      matched.map((p) => item(p, "show")).join(""),
      "all",
    );
  $("surprise").onclick = () => {
    if (!matched.length) {
      toast("Sin coincidencias. Cambia los filtros para explorar.");
      return;
    }
    stopTour();
    const candidates = matched.filter((p) => p !== matched[at]);
    const options = candidates.some((p) => p.photo)
      ? candidates.filter((p) => p.photo)
      : candidates;
    if (!options.length) return;
    const p = options[Math.floor(Math.random() * options.length)];
    setFocus(p);
    if (mobile.matches && !wide()) $("results").scrollIntoView();
  };
  $("close").onclick = () => modal.close();
  modal.addEventListener("click", (e) => {
    if (
      e.target === modal &&
      !(
        e.clientX >= modal.getBoundingClientRect().left &&
        e.clientX <= modal.getBoundingClientRect().right &&
        e.clientY >= modal.getBoundingClientRect().top &&
        e.clientY <= modal.getBoundingClientRect().bottom
      )
    )
      modal.close();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".popup,.topTools,.lookup")) closeTools();
  });
  document.addEventListener("keydown", (e) => {
    if (modal.open) return;
    if (e.key === "Escape") {
      if (!$("filters").hidden || !$("zones").hidden || !$("suggest").hidden) {
        closeTools();
        return;
      }
      if (tour) return stopTour();
      if (root.classList.contains("wide")) expand();
    }
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && e.target !== $("query")) {
      e.preventDefault();
      $("query").focus();
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b?.closest(".atlas")) return;
    const a = b.dataset;
    if (tour && !b.closest("#parada,#tour")) stopTour();
    if (a.parada) stepTour(a.parada);
    if (a.only) {
      mode = Number(a.only);
      if (feastMode()) town = "";
      updateFilters();
    }
    if (a.town !== undefined) pickTown(a.town);
    if (a.photo) photo(byId.get(a.photo));
    if (a.share) share(byId.get(a.share), b);
    if (a.show) {
      modal.close();
      setFocus(byId.get(a.show));
      if (mobile.matches && !wide()) $("results").scrollIntoView();
    }
    if (a.shift) {
      const i = (at + Number(a.shift) + matched.length) % matched.length;
      setFocus(matched[i]);
      document
        .querySelector('[data-shift="' + a.shift + '"]')
        ?.focus({ preventScroll: true });
    }
    if (a.zone !== undefined) choose(a.zone);
    if (a.scope) {
      $("query").value = needle = "";
      choose(a.scope);
    }
    if (a.suggestion) {
      let p = byId.get(a.suggestion);
      closeTools();
      needle = $("query").value = "";
      area = p.state;
      updateFilters(p.id, true);
      if (p.spot) focusSpot(p.spot);
      if (mobile.matches && !wide()) $("results").scrollIntoView();
    }
    if (a.style) {
      background = a.style;
      if (background === "natural")
        texture("natural", (im) => (styles.natural = im));
      buildLayers();
      redraw();
      $("filters")
        .querySelector('[data-style="' + background + '"]')
        .focus();
    }
    if (a.layer) {
      opts[a.layer] = !opts[a.layer];
      b.setAttribute("aria-checked", opts[a.layer]);
      redraw();
    }
    if (b.id === "reset") reset();
  });
  initMap();
  initGlobe();
  recall();
  updateFilters("", !!area);
  document.fonts.ready.then(redraw);
}

// Proyección equirectangular. Los símbolos son contadores territoriales,
// nunca destinos geolocalizados. Los desplazamientos se unen al área con una línea.
const canvas = $("map"),
  ctx = canvas.getContext("2d"),
  pins = $("pins");
const home = { lon: -66.57, lat: 6.52, z: 1 },
  view = { ...home },
  clip = (x, l, h) => Math.min(h, Math.max(l, x));
let width = 0,
  height = 0,
  ratio = 1,
  s = 1,
  base = 1,
  ox = 0,
  oy = 0,
  hover = "",
  running = 0,
  frame = 0,
  hot = [],
  areas = [],
  stamp = 0;
const anchors = {
  Y: [-61.25, 8.93],
  F: [-63.86, 6.18],
  Z: [-65.9, 3.32],
  V: [-72.57, 10.48],
  S: [-71.96, 7.95],
  C: [-69.57, 6.89],
  L: [-71.22, 8.52],
  T: [-70.58, 9.42],
  I: [-69.81, 11.19],
  U: [-68.76, 10.33],
  G: [-68, 10.12],
  D: [-67.32, 9.94],
  X: [-66.97, 10.59],
  M: [-66.16, 10.26],
  B: [-64.49, 8.92],
  R: [-63.32, 10.47],
  N: [-62.97, 9.44],
  O: [-64, 11.04],
  W: [-66.68, 11.91],
  J: [-66.4, 8.78],
  H: [-68.34, 9.23],
  A: [-66.92, 10.49],
  E: [-69.93, 8.08],
  K: [-69.88, 10.12],
  P: [-69.36, 9.03],
};
const styles = {},
  pathsVE = {},
  counts = {},
  focusOrder = [
    "I",
    "F",
    "O",
    "Z",
    "V",
    "L",
    "A",
    "Y",
    "C",
    "J",
    "R",
    "K",
    "B",
    "N",
    "W",
    "E",
    "P",
    "S",
    "T",
    "U",
    "M",
    "D",
    "G",
    "H",
    "X",
  ];
function toPath(rings, closed = true) {
  const path = new Path2D();
  for (const r of rings) {
    path.moveTo(...r[0]);
    for (let i = 1; i < r.length; i++) path.lineTo(...r[i]);
    if (closed) path.closePath();
  }
  return path;
}
const nation = new Path2D(),
  lakes = toPath(data.lakes.map((x) => x[1])),
  urban = toPath(data.urban.map((x) => x[1]));
const rivers = toPath(
    data.water.map((x) => x[1]),
    false,
  ),
  orinoco = toPath(
    data.water.filter((x) => x[0] === "Orinoco").map((x) => x[1]),
    false,
  );
for (const k of keys) {
  pathsVE[k] = toPath(T[k].rings);
  nation.addPath(pathsVE[k]);
}
const point = (lon, lat) => [ox + lon * s, oy - lat * s];
const geoPoint = (x, y) => [(x - ox) / s, (oy - y) / s];
const asked = new Set();
function texture(name, callback) {
  if (asked.has(name)) return;
  asked.add(name);
  const im = new Image();
  im.onload = () => {
    callback(im);
    redraw();
  };
  im.onerror = () => {
    asked.delete(name);
    notify("No se pudo cargar esta capa. Revisa tu conexión.");
  };
  im.src = ASSETS + name + ".webp";
}
function colorize(im) {
  const layer = document.createElement("canvas");
  layer.width = im.width;
  layer.height = im.height;
  const draw = layer.getContext("2d");
  draw.drawImage(im, 0, 0);
  const full = draw.getImageData(0, 0, im.width, im.height),
    z = full.data;
  for (let i = 0; i < z.length; i += 4) {
    const r = z[i],
      g = z[i + 1],
      b = z[i + 2],
      lum = 0.4 * r + 0.48 * g + 0.12 * b;
    const sea = b - g > 4 && b - r > 6;
    const shade = clip((lum - 140) / 90, -1, 1.22);
    const ridge = clip((r - g + 36) / 52, 0, 1);
    const depth = clip((g - 115) / 115, 0, 1);
    if (sea) {
      z[i] = 61 + 66*depth;
      z[i+1] = 168 + 52*depth;
      z[i+2] = 197 + 39*depth;
    } else {
      z[i] = 115 + 76*shade + 48*ridge;
      z[i+1] = 183 + 50*shade + 10*ridge;
      z[i+2] = 154 + 47*shade - 8*ridge;
    }
  }
  draw.putImageData(full, 0, 0);
  return layer;
}
// La barra de búsqueda ocupa la parte alta del mapa en pantallas anchas.
const drop = () => (width < 530 ? 4 : 20);
// En pantalla completa la ficha flota sobre el mapa: el encuadre usa solo la parte libre.
const wide = () => root.classList.contains("wide"),
  side = () => (wide() && !mobile.matches && !root.classList.contains("list-closed") ? 416 : 0),
  low = () => (wide() && mobile.matches ? Math.round(height * 0.42) : 0),
  midX = () => (width - side()) / 2,
  midY = () => (height - low() - (tour ? 110 : 0)) / 2;
function baseScale() {
  return Math.min(
    (width - side() - (width < 500 ? 25 : 55)) / 14.25,
    (height - low() - (height < 470 ? 69 : 104)) / 12.2,
  );
}
function measure() {
  const box = canvas.getBoundingClientRect();
  width = Math.round(box.width);
  height = Math.round(box.height);
  ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  base = baseScale();
  redraw();
}
function redraw() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (!width || !height || !groups.F) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (flat) drawMap();
    else drawGlobe();
  });
}
function placeView() {
  s = base * view.z;
  const hw = width / (2 * s),
    hh = height / (2 * s);
  view.lon = hw > 22 ? home.lon : clip(view.lon, -89 + hw, -44 - hw);
  view.lat = hh > 18 ? home.lat : clip(view.lat, -12 + hh, 25 - hh);
  ox = midX() - view.lon * s;
  oy = midY() + view.lat * s + drop();
}
function drawMap() {
  placeView();
  ctx.fillStyle = "#bfe7ec";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, -s);
  ctx.lineJoin = "round";
  const layer = styles[background] || styles.relief;
  function terrain(alpha) {
    if (!layer) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.scale(1, -1);
    ctx.drawImage(layer, -89, -25, 45, 37);
    ctx.restore();
  }
  terrain(0.74);
  ctx.fillStyle = background === "natural" ? "#e7f3ed33" : "#e9f9f951";
  ctx.fillRect(-89, -12, 45, 37);
  ctx.save();
  ctx.clip(nation, "evenodd");
  terrain(1);
  if (!layer) {
    ctx.fillStyle = "#98caae";
    ctx.fillRect(-80, -5, 30, 25);
  }
  if (background === "natural") {
    ctx.fillStyle = "#fcfae816";
    ctx.fillRect(-80, -5, 30, 25);
  }
  if (area) {
    ctx.fillStyle = "#eef9f540";
    ctx.fill(nation, "evenodd");
  }
  ctx.restore();
  if (opts.water) {
    ctx.fillStyle = background==="natural"?"#41869e":"#62bcd4";
    ctx.fill(lakes);
    ctx.strokeStyle = "#1681a99c";
    ctx.lineWidth = 0.85 / s;
    ctx.stroke(rivers);
    ctx.strokeStyle = "#0c749bcc";
    ctx.lineWidth = 1.7 / s;
    ctx.stroke(orinoco);
  }
  if (opts.cities) {
    ctx.fillStyle = "#fff3d09f";
    ctx.fill(urban);
  }
  ctx.save();
  ctx.strokeStyle = "#fffef3ee";
  ctx.lineWidth = 1.05 / s;
  for (const k of keys) {
    if (!groups[k].length) {
      ctx.fillStyle = "#fffef564";
      ctx.fill(pathsVE[k], "evenodd");
    }
    if (opts.borders) ctx.stroke(pathsVE[k]);
  }
  ctx.restore();
  const chosen = area || matched[at]?.state;
  for (const k of new Set([chosen, hover])) {
    if (!k) continue;
    ctx.fillStyle = k === chosen ? "#ffbc544d" : "#fff6bf25";
    ctx.fill(pathsVE[k], "evenodd");
    ctx.strokeStyle = k === chosen ? "#db571b" : "#fffde4";
    ctx.lineWidth = (k === chosen ? 2.1 : 1.6) / s;
    ctx.stroke(pathsVE[k]);
  }
  ctx.restore();
  hot = [];
  areas = [];
  const tiny = width < 530;
  areas.push(
    tiny ? [0, 0, 268, 51] : [0, 0, width, 66],
    [width - side() - 64, 0, width, 70],
    [width - side() - 62, height - low() - 190, width, height],
    [0, height - low(), width, height],
    ...(side() ? [[width - side(), 0, width, height]] : []),
    [0, height - low() - (tiny ? 77 : 91), tiny ? width : 360, height],
  );
  const spot = !area && view.z >= 5.9 && matched[at]?.spot;
  if (spot) {
    const [x, y] = point(...spot);
    if (x >= 0 && y >= 0 && x < width && y < height) {
      ctx.save();
      ctx.strokeStyle = "#ab3a0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      paintText("Localidad · " + spot[2], x, y - 21, 13, "#9c3510", true);
      areas.push([x - 12, y - 12, x + 12, y + 12]);
    }
  }
  drawPins(chosen);
  for (const [lo, la, t, sz] of [
    [-70, 12.65, "M A R   C A R I B E", 13],
    [-72.08, 5.47, "C O L O M B I A", 13],
    [-61.1, 2.65, "B R A S I L", 13],
    [-57.4, 5, "G U Y A N A", 12],
    [-60, 11.73, "A T L Á N T I C O", 11],
    [-71.6, 9.87, "Lago de Maracaibo", 11],
  ]) {
    const [x, y] = point(lo, la);
    paintText(t, x, y, sz - (tiny ? 3 : 0), "#264966", false);
  }
  if (opts.airports)
    for (let [lo, la, i, name] of data.airports) {
      const [x, y] = point(lo, la);
      if (x < 0 || y < 0 || x > width || y > height) continue;
      ctx.fillStyle = "#b43512";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      if (paintText(i, x + 4, y - 16, 12, "#852d0e", true)) {
        hot.push({ x, y: y - 16, t: name + " · " + i });
      }
    }
  if (opts.cities)
    for (const [lo, la, name, rank] of data.cities) {
      const [x, y] = point(lo, la);
      if (x < 0 || y < 0 || x > width || y > height) continue;
      ctx.fillStyle = "#123656b9";
      ctx.beginPath();
      ctx.arc(x, y, rank < 6 ? 2.2 : 1.4, 0, Math.PI * 2);
      ctx.fill();
      if (
        used.has(norm(name)) ||
        (view.z < 1.5 && rank > 6) ||
        (view.z < 2 && rank > 8)
      )
        continue;
      if (paintText(name, x, y - 11, view.z > 2 ? 12 : 11, "#143751", false))
        hot.push({ x, y: y - 11, t: name });
    }
  if (opts.water && view.z > 1.2)
    for (const [name, line] of data.water) {
      if (!name || line.length < 20) continue;
      const [x, y] = point(...line[line.length >> 1]);
      paintText("Río " + name, x, y, 12, "#005e84", false);
    }
  const km = (111.2 * Math.cos((view.lat * Math.PI) / 180)) / s;
  const dist =
    [1, 2, 5, 10, 20, 50, 100, 200, 300, 500]
      .filter((n) => n / km < 96)
      .pop() || 1;
  $("scale").textContent = dist + " km";
  $("scale").style.width = dist / km + "px";
}
const overlaps = (r, a = areas) =>
  a.some((b) => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]);
function paintText(t, x, y, sz, color, bold) {
  ctx.font = (bold ? "700 " : "400 ") + sz + "px DM, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const w = ctx.measureText(t).width / 2 + 3;
  const r = [x - w, y - sz * 0.63, x + w, y + sz * 0.63];
  if (
    r[0] < 3 ||
    r[1] < 4 ||
    r[2] > width - 3 ||
    r[3] > height - 26 ||
    overlaps(r)
  )
    return false;
  areas.push(r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = flat ? "#fffdf1e0" : "#072a3eae";
  ctx.strokeText(t, x, y);
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  return true;
}
let stacks = {},
  used = new Set();
const townPins = [];
// Pueblos del territorio elegido. Las fichas sin pueblo indicado siguen contadas en el territorio.
function drawTowns() {
  used = new Set();
  const spots = new Map();
  if (area && !feastMode() && s > 45)
    for (const p of groups[area])
      if (p.spot) spots.set(p.spot[2], [...(spots.get(p.spot[2]) || []), p]);
  const list = [...spots].sort((a, b) => (b[0] === town) - (a[0] === town) || b[1].length - a[1].length);
  let i = 0;
  const labels = [];
  for (const [name, places] of list) {
    const [x, y] = point(...places[0].spot),
      sel = name === town;
    const src = (sel && matched[at]?.photo && matched[at]) || places.find((p) => p.photo);
    const r = src ? (sel ? 27 : 21) : sel ? 17 : 14;
    if (x < r || y < r || x > width - r || y > height - 25 - r) continue;
    const pos = free(x, y, r + 5, 80);
    if (!pos) continue;
    areas.push([pos[0] - r - 5, pos[1] - r - 5, pos[0] + r + 5, pos[1] + r + 5]);
    lead(x, y, pos, r);
    const b = townPins[i] || (townPins[i] = pins.appendChild(document.createElement("button")));
    i++;
    b.type = "button";
    b.hidden = false;
    b.dataset.town = sel ? "" : name;
    const ident = (src?.id || "_") + ":" + places.length;
    if (b.dataset.ident !== ident) {
      b.dataset.ident = ident;
      b.innerHTML = (src ? '<img src="' + pic(src) + '" alt="">' : "") + "<b>" + places.length + "</b>";
    }
    b.className = "marker town" + (src ? " photo" : "") + (sel ? " chosen" : "");
    b.style.cssText = "left:" + pos[0] + "px;top:" + pos[1] + "px;width:" + r * 2 + "px;height:" + r * 2 + "px";
    b.setAttribute("aria-label", name + " · " + nplaces(places.length));
    b.setAttribute("aria-pressed", String(sel));
    used.add(norm(name));
    labels.push([name, ...pos, r, sel]);
  }
  for (const b of townPins.slice(i)) b.hidden = true;
  for (const [name, x, y, r, sel] of labels)
    paintText(name, x, y + r + 13, sel ? 14 : 12, sel ? "#953310" : "#102b45", true) ||
      paintText(name, x, y - r - 13, sel ? 14 : 12, sel ? "#953310" : "#102b45", true);
  return i > 0;
}
function pickTown(name) {
  town = name;
  updateFilters();
  const p = town && matched[0];
  if (p) setView({ lon: p.spot[0], lat: p.spot[1], z: clip(view.z, (54 / base) * 1.6, 12) }, true, 700);
  else fitArea(area);
}
// Busca el hueco libre más cercano para que las postales no se tapen.
function free(px, py, margin, reach) {
  for (let l = 0; l < reach; l += 5)
    for (let j = 0; j < (l ? 20 : 1); j++) {
      const alpha = (j / 10 - 0.5) * Math.PI,
        a = px + l * Math.cos(alpha),
        v = py + l * Math.sin(alpha),
        r = [a - margin, v - margin, a + margin, v + margin];
      if (r[0] < 3 || r[1] < 3 || r[2] > width - 3 || r[3] > height - 25 || overlaps(r)) continue;
      return [a, v];
    }
}
function lead(x, y, [a, v], radius) {
  if (Math.hypot(a - x, v - y) <= radius + 2) return;
  ctx.save();
  ctx.strokeStyle = "#254b5ca6";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(a, v);
  ctx.stroke();
  ctx.fillStyle = "#1c4761";
  ctx.beginPath();
  ctx.arc(x, y, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawPins(chosen) {
  const compact = width < 530 || height < 430,
    mid = width < 740 || height < 560,
    active = matched[at],
    labels = [];
  let order = focusOrder.slice();
  if (chosen) order = [chosen, ...order.filter((k) => k !== chosen)];
  stacks = {};
  const hidden = new Set();
  const blocks =
    s < 21
      ? ["AXMDG", "KUPHE", "LTS", "ORNB"]
      : ["AXMDG", "KUPH", "LTS", "ORN"];
  const withTowns = drawTowns();
  if (s < 32 && !feastMode())
    for (const block of blocks) {
      const members = [...block].filter(
        (k) => groups[k].length && k !== chosen,
      );
      if (members.length < 2) continue;
      const center = [0, 1].map(
        (i) => members.reduce((a, k) => a + anchors[k][i], 0) / members.length,
      );
      stacks[members[0]] = {
        center,
        members,
        items: members.flatMap((k) => groups[k]),
      };
      for (const k of members.slice(1)) hidden.add(k);
    }
  $("legend").textContent = feastMode()
    ? "Próxima fecha por territorio"
    : withTowns
    ? "Cifras por pueblo"
    : Object.keys(stacks).length
    ? "Doble aro · Acercar"
    : "Cifras por territorio";
  order.sort(
    (a, b) =>
      Number(b === chosen) * 3 -
      Number(a === chosen) * 3 +
      Number(!!stacks[b]) -
      Number(!!stacks[a]),
  );
  for (const k of order) {
    const b = counts[k],
      stack = stacks[k],
      rest = withTowns && k === area,
      places = stack?.items || (rest ? groups[k].filter((p) => !used.has(norm(p.spot?.[2] || ""))) : groups[k]);
    if (!places.length || hidden.has(k)) {
      b.hidden = true;
      continue;
    }
    let [x, y] = point(...(stack?.center || anchors[k]));
    const sel = chosen === k,
      src = sel && !rest && (active?.photo || active?.art) ? active : places.find((p) => p.photo || p.art);
    if (x < 0 || y < 0 || x > width || y > height) {
      b.hidden = true;
      continue;
    }
    const photo =
      !stack &&
      !rest &&
      (opts.photosOnMap || src?.art) &&
      src &&
      (sel ||
        src.art ||
        view.z > 1.75 ||
        focusOrder.indexOf(k) < (compact ? 4 : mid ? 6 : 8));
    const radius = stack
      ? s < 21
        ? 13
        : 14
      : photo
        ? sel
          ? compact
            ? 20
            : mid
              ? 27
              : 33
          : compact
            ? 15
            : mid
              ? 20
              : 23
        : compact
          ? 12
          : mid
            ? 13
            : 15;
    const margin = radius + (photo ? 6 : stack ? 5 : 2);
    let pos;
    const px = clip(x, margin + 5, width - margin - 5),
      py = clip(y, margin + 6, height - margin - 27);
    for (let l = 0; l < (sel ? 155 : compact ? 92 : 98) && !pos; l += 5)
      for (let j = 0; j < (l ? 20 : 1); j++) {
        const alpha = (j / 10 - 0.5) * Math.PI;
        let a = px + l * Math.cos(alpha),
          v = py + l * Math.sin(alpha);
        let r = [a - margin, v - margin, a + margin, v + margin];
        if (
          r[0] < 3 ||
          r[1] < 3 ||
          r[2] > width - 3 ||
          r[3] > height - 25 ||
          overlaps(r)
        )
          continue;
        pos = [a, v];
        areas.push(r);
        break;
      }
    if (!pos) {
      b.hidden = true;
      continue;
    }
    let [a, v] = pos;
    if (!stack && Math.hypot(a - x, v - y) > radius + 2) {
      ctx.save();
      ctx.strokeStyle = "#254b5ca6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(a, v);
      ctx.stroke();
      ctx.fillStyle = "#1c4761";
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    b.hidden = false;
    const ident = (photo ? src.id : "_") + ":" + places.length;
    if (b.dataset.ident !== ident) {
      b.dataset.ident = ident;
      b.innerHTML =
        (photo ? '<img src="' + pic(src) + '" alt="">' : "") +
        "<b>" +
        (places[0].art ? places[0].short : places.length) +
        "</b>";
    }
    b.className =
      "marker" +
      (photo ? " photo" : "") +
      (photo && src.art ? " feast" : "") +
      (sel ? " chosen" : "") +
      (stack ? " cluster" : "");
    b.style.cssText =
      "left:" +
      a +
      "px;top:" +
      v +
      "px;width:" +
      radius * 2 +
      "px;height:" +
      radius * 2 +
      "px";
    const label = stack
      ? "Acercar " + stack.members.map((i) => T[i].name).join(", ")
      : rest
        ? T[k].name + ", sin pueblo indicado"
        : T[k].name;
    b.setAttribute("aria-label", label + " · " + (places[0].art ? places[0].name + ", " + places[0].date : nplaces(places.length)));
    if (stack) b.removeAttribute("aria-pressed");
    else b.setAttribute("aria-pressed", String(area === k));
    if (!stack && (sel || photo || view.z > 1.5 || !compact))
      labels.push([rest ? "Otros lugares" : places[0].art ? places[0].name : T[k].name, a, v, radius, sel, photo]);
  }
  for (let [name, x, y, r, sel, photo] of labels) {
    const size = compact ? 11 : sel ? 15 : photo ? 13 : 12,
      color = sel ? "#953310" : "#102b45";
    const n =
      name === "Dependencias Federales" && view.z < 1.7
        ? "Dep. Federales"
        : name;
    if (
      paintText(n, x, y + r + (photo ? 17 : 12), size, color, true) ||
      paintText(n, x, y - r - (photo ? 18 : 13), size, color, true)
    )
      continue;
    if (sel || photo) {
      const dx = r + 11 + ctx.measureText(n).width / 2;
      for (const offset of [0, -r, r])
        if (
          paintText(n, x + dx, y + offset, size, color, true) ||
          paintText(n, x - dx, y + offset, size, color, true)
        )
          break;
    }
  }
}
function setView(to, animate = true, ms = 620) {
  cancelAnimationFrame(running);
  if (reduced.matches || !animate) {
    Object.assign(view, to);
    redraw();
    return;
  }
  const from = { ...view },
    start = performance.now();
  // Los trayectos largos se elevan a mitad de camino para no perder la referencia del país.
  const far = Math.hypot((to.lon - from.lon) || 0, (to.lat - from.lat) || 0) * base * Math.min(from.z, to.z),
    dip = clip(far / 1800, 0, 0.45);
  function step(now) {
    const q = clip((now - start) / ms, 0, 1),
      t = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
    for (const k in to) view[k] = from[k] + (to[k] - from[k]) * t;
    if (to.z) view.z = Math.max(1, from.z * Math.pow(to.z / from.z, t) * (1 - dip * Math.sin(Math.PI * t)));
    redraw();
    if (q < 1) running = requestAnimationFrame(step);
  }
  running = requestAnimationFrame(step);
}
function fitArea(k, share = 0.74, ms) {
  if (!k) return setView(home, true, ms);
  const p = T[k].rings.flat(),
    xs = p.map((v) => v[0]),
    ys = p.map((v) => v[1]);
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.max(...ys),
    b = Math.min(...ys);
  const z = clip(
    (share * Math.min((width - side()) / (r - l), (height - low()) / (t - b))) / base,
    1.45,
    9,
  );
  setView({ lon: (l + r) / 2, lat: (t + b) / 2, z }, true, ms);
}
function focusSpot([lon, lat, name]) {
  setView({ lon, lat, z: 8 });
  notify("Referencia de localidad · " + name);
}

// Recorrido: una parada por territorio con foto, o por fiesta. Se detiene al tocar el mapa.
function startTour() {
  if (!flat) setGlobe(false);
  closeTools();
  area = town = "";
  updateFilters();
  let stops = feastMode()
    ? matched.slice()
    : focusOrder.map((k) => groups[k].find((p) => p.photo)).filter(Boolean);
  if (!stops.length) return toast("No hay fotos para recorrer con estos filtros.");
  // Cada parada es la más cercana a la anterior, salvo en las fiestas, que van por fecha.
  if (!feastMode())
    for (let i = 1; i < stops.length; i++) {
      const [x, y] = anchors[stops[i - 1].state],
        d = (p) => Math.hypot(anchors[p.state][0] - x, anchors[p.state][1] - y);
      stops = [...stops.slice(0, i), ...stops.slice(i).sort((a, b) => d(a) - d(b))];
    }
  tour = { stops, i: 0, paused: false };
  $("tour").setAttribute("aria-pressed", "true");
  $("tour").innerHTML = icon("x") + "<span>Terminar</span>";
  showStop();
}
function showStop() {
  clearTimeout(tour.timer);
  const p = tour.stops[tour.i];
  at = Math.max(0, matched.indexOf(p));
  renderDetail();
  fitArea(p.state, 0.42, 1700);
  $("parada").hidden = false;
  $("parada").innerHTML =
    '<img src="' + pic(p, 800) + '" alt=""><div><small>' + txt(p.art ? p.date : p.region) + "</small><strong>" + txt(p.name) + "</strong><span>" +
    (p.photo ? "Foto: " + txt(p.photo.author) + " · " + txt(p.photo.license) : txt(p.region)) +
    '</span></div><div class="mandos"><button class="square" data-parada="-1" aria-label="Parada anterior">' + icon("left") +
    '</button><button class="square" data-parada="pausa" aria-label="' + (tour.paused ? "Continuar" : "Pausar") + '">' + icon(tour.paused ? "play" : "pause") +
    '</button><button class="square" data-parada="1" aria-label="Parada siguiente">' + icon("right") + "</button></div>" +
    '<i class="avance' + (tour.paused ? " quieto" : "") + '"></i><em>' + (tour.i + 1) + " / " + tour.stops.length + "</em>";
  if (!tour.paused) tour.timer = setTimeout(() => stepTour("1", true), 6500);
}
function stepTour(what, auto) {
  if (!tour) return;
  if (auto && document.hidden) {
    tour.timer = setTimeout(() => stepTour("1", true), 2000);
    return;
  }
  if (what === "pausa") tour.paused = !tour.paused;
  else tour.i = (tour.i + Number(what) + tour.stops.length) % tour.stops.length;
  if (auto && tour.i === 0) return stopTour(true);
  showStop();
  if (!auto) $("parada").querySelector('[data-parada="' + what + '"]').focus({ preventScroll: true });
}
function stopTour(back) {
  if (!tour) return;
  clearTimeout(tour.timer);
  tour = null;
  $("parada").hidden = true;
  $("tour").setAttribute("aria-pressed", "false");
  $("tour").innerHTML = icon("play") + "<span>Recorrido</span>";
  if (back === true) fitArea("");
}
// Vista previa del territorio al pasar el ratón sobre su postal.
function preview(b, k) {
  const places = groups[k],
    box = $("preview");
  if (stacks[k] || tour || k === area || !places?.length) return;
  const src = places.find((p) => p.photo || p.art);
  const kinds = themes.filter(([, , tag]) => /^[A-Z]/.test(tag));
  box.innerHTML =
    (src ? '<img src="' + pic(src) + '" alt="">' : "") +
    "<div><strong>" + txt(T[k].name) + "</strong><span>" +
    txt(src?.art ? src.name + " · " + src.date : (src ? src.name + " y " + (places.length - 1) + " más" : nplaces(places.length))) +
    "</span>" +
    (src?.art
      ? ""
      : "<p>" + kinds.map(([, i, tag, tint]) => {
            const n = places.filter((p) => p.category === tag).length;
            return n ? '<i style="--tint:' + tint + '">' + icon(i) + n + "</i>" : "";
          }).join("") + "</p>") +
    "</div>";
  box.hidden = false;
  const x = parseFloat(b.style.left),
    y = parseFloat(b.style.top),
    r = b.offsetWidth / 2 + 12;
  const w = box.offsetWidth, h = box.offsetHeight;
  box.style.left = (x + r + w < width - side() - 8 ? x + r : Math.max(8, x - r - w)) + "px";
  box.style.top = clip(y - h / 2, 70, height - h - 34) + "px";
}
function zoom(f, x = midX(), y = midY()) {
  if (!flat) {
    zoomGlobe(f);
    return;
  }
  cancelAnimationFrame(running);
  let z = clip(view.z * f, 1, 12);
  if (z <= 1) return setView(home, false);
  const delta = (1 / view.z - 1 / z) / base;
  setView(
    {
      lon: view.lon + (x - midX()) * delta,
      lat: view.lat - (y - midY() - drop()) * delta,
      z,
    },
    false,
  );
}
const which = (x, y) => territoryAt(...geoPoint(x, y));
function territoryAt(u, v) {
  ctx.save();
  ctx.resetTransform();
  const k = keys.find((k) => ctx.isPointInPath(pathsVE[k], u, v, "evenodd"));
  ctx.restore();
  return k || "";
}
function showHint(text = "") {
  $("readout").textContent = text;
}
function initMap() {
  texture("relieve", (im) => {
    styles.relief = colorize(im);
  });
  keys.forEach((k) => {
    const b = document.createElement("button");
    b.hidden = true;
    b.dataset.key = k;
    b.className = "marker";
    b.onclick = () => {
      showHint();
      stopTour();
      $("preview").hidden = true;
      const group = stacks[k];
      if (group) {
        setView({
          lon: group.center[0],
          lat: group.center[1],
          z: Math.max(2, 54 / base),
        });
        canvas.focus({ preventScroll: true });
      } else choose(k);
    };
    b.onfocus = () => showHint(b.getAttribute("aria-label"));
    b.onblur = () => showHint();
    b.onpointerenter = (e) => {
      if (e.pointerType !== "mouse") return;
      if (stacks[k]) showHint(b.getAttribute("aria-label"));
      else preview(b, k);
    };
    b.onpointerleave = () => {
      showHint();
      $("preview").hidden = true;
    };
    counts[k] = b;
    pins.append(b);
  });
  let pointers = new Map(),
    last = null,
    dragged = false;
  const local = (e) => {
    let r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function gesture() {
    let [a, b] = [...pointers.values()];
    if (!a) return null;
    return b
      ? [
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.hypot(a[0] - b[0], a[1] - b[1]),
        ]
      : [...a, 0];
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    stopTour();
    cancelAnimationFrame(running);
    if (!pointers.size) dragged = false;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    last = gesture();
    if (pointers.size > 1) dragged = true;
    showHint();
  };
  canvas.onpointermove = (e) => {
    const [x, y] = local(e);
    if (!pointers.has(e.pointerId)) {
      if (!flat || e.pointerType === "touch") return;
      const k = which(x, y);
      let h = hot.find((p) => Math.abs(p.x - x) < 28 && Math.abs(p.y - y) < 9);
      if (k !== hover) {
        hover = k;
        redraw();
      }
      showHint(
        h?.t || (k ? T[k].name + " · " + nplaces(groups[k].length) : ""),
      );
      return;
    }
    pointers.set(e.pointerId, [x, y]);
    const now = gesture(),
      dx = now[0] - last[0],
      dy = now[1] - last[1];
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    hover = "";
    if (now[2] && last[2]) zoom(now[2] / last[2], now[0], now[1]);
    if (flat) {
      view.lon -= dx / s;
      view.lat += dy / s;
    } else rotateGlobe(dx, dy);
    last = now;
    redraw();
  };
  canvas.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    last = gesture();
    let [x, y] = local(e);
    if (!dragged && !last) {
      if (!flat) goFromGlobe(x, y);
      else {
        let k = which(x, y);
        hover = "";
        if (k) choose(k);
        else if (area) choose("");
      }
    }
    redraw();
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    last = gesture();
    dragged = true;
    redraw();
  };
  canvas.onpointerleave = () => {
    if (hover) {
      hover = "";
      redraw();
    }
    showHint();
  };
  $("chart").addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest(".popup") || e.ctrlKey) return;
      // Sin ampliar, la rueda desplaza la página.
      if (!root.classList.contains("wide")) return;
      e.preventDefault();
      zoom(Math.exp(-clip(e.deltaY, -110, 110) * 0.0022), ...local(e));
    },
    { passive: false },
  );
  canvas.onkeydown = (e) => {
    if (
      ![
        "+",
        "=",
        "-",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Home",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === "Home") return $("center").click();
    if (e.key.length === 1) return zoom(e.key === "-" ? 0.67 : 1.5);
    let x = (e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0) * 46,
      y = (e.key === "ArrowDown" ? -1 : e.key === "ArrowUp" ? 1 : 0) * 46;
    if (flat) {
      cancelAnimationFrame(running);
      view.lon -= x / s;
      view.lat += y / s;
    } else rotateGlobe(x, y);
    redraw();
  };
  $("plus").onclick = () => zoom(1.45);
  $("minus").onclick = () => zoom(1 / 1.45);
  $("center").onclick = () => {
    if (flat) setView(home);
    else originGlobe();
  };
  measure();
  new ResizeObserver(measure).observe($("chart"));
}

// Globo ortográfico con textura equirectangular. La selección del país devuelve al mapa regional.
const globe = { lon: -66.5, lat: 6.5, z: 1 },
  pi = Math.PI,
  rad = pi / 180;
let source,
  gw,
  gh,
  radius,
  gx,
  gy,
  renderTimer,
  interacting = false;
const disc = document.createElement("canvas"),
  brush = disc.getContext("2d");
function initGlobe() {
  $("flat").onclick = () => setGlobe(false);
  $("round").onclick = () => setGlobe(true);
  $("openCountry").onclick = () => {
    setGlobe(false);
    fitArea(area);
  };
}
function originGlobe() {
  Object.assign(globe, { lon: -66.5, lat: 6.5, z: 1 });
  redraw();
}
function setGlobe(on) {
  closeTools();
  showHint();
  stopTour();
  hover = "";
  flat = !on;
  resetMotion();
  $("pins").hidden = on;
  $("layers").hidden = on;
  $("scale").hidden = on;
  $("openCountry").hidden = !on;
  $("round").setAttribute("aria-pressed", on);
  $("flat").setAttribute("aria-pressed", !on);
  $("legend").textContent = on
    ? "Blue Marble · Imagen de archivo"
    : "Cifras por territorio";
  if (on) {
    texture("globo", (im) => {
      gw = im.width;
      gh = im.height;
      disc.width = gw;
      disc.height = gh;
      brush.drawImage(im, 0, 0);
      source = brush.getImageData(0, 0, gw, gh).data;
    });
    originGlobe();
  }
  redraw();
}
function resetMotion() {
  clearTimeout(renderTimer);
  interacting = false;
}
function motion() {
  resetMotion();
  interacting = true;
  renderTimer = setTimeout(() => {
    interacting = false;
    redraw();
  }, 155);
  redraw();
}
function zoomGlobe(f) {
  globe.z = clip(globe.z * f, 0.75, 5);
  motion();
}
function rotateGlobe(x, y) {
  globe.lon -= x / radius / rad;
  globe.lat = clip(globe.lat + y / radius / rad, -85, 85);
  motion();
}
function globeXY(lon, lat) {
  const phi = lat * rad,
    dl = (lon - globe.lon) * rad,
    theta = globe.lat * rad,
    a = Math.cos(phi),
    b = Math.sin(phi),
    c = Math.cos(theta),
    d = Math.sin(theta);
  return [
    gx + radius * a * Math.sin(dl),
    gy - radius * (c * b - d * a * Math.cos(dl)),
    d * b + c * a * Math.cos(dl),
  ];
}
function goFromGlobe(x, y) {
  let p = globeXY(-66.5, 6.5);
  if (
    p[2] > 0 &&
    Math.hypot(x - p[0], y - p[1]) < Math.max(radius * 0.16, 40)
  ) {
    setGlobe(false);
    fitArea(area);
  } else originGlobe();
}
function drawGlobe() {
  gx = midX();
  gy = midY();
  radius = Math.min(width * 0.44, height * 0.413) * globe.z;
  const sky = ctx.createRadialGradient(
    gx,
    gy,
    0,
    gx,
    gy,
    Math.max(width, height) * 0.78,
  );
  sky.addColorStop(0, "#e8fff8");
  sky.addColorStop(1, "#b8e2ec");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (!source) return;
  let edge = ctx.createRadialGradient(
    gx,
    gy,
    radius * 0.94,
    gx,
    gy,
    radius * 1.15,
  );
  edge.addColorStop(0, "#1899c3");
  edge.addColorStop(0.29, "#60ecff96");
  edge.addColorStop(0.45, "#45caff36");
  edge.addColorStop(1, "#3378aa00");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, width, height);
  const x0 = Math.max(gx - radius, 0),
    y0 = Math.max(gy - radius, 0),
    w = width - 2 * x0,
    h = height - 2 * y0;
  const res = Math.min(ratio, (interacting ? 335 : 1080) / Math.max(w, h));
  const nx = (disc.width = Math.ceil(w * res)),
    ny = (disc.height = Math.ceil(h * res));
  const row = brush.createImageData(nx, ny),
    dst = row.data,
    sl = Math.sin(globe.lat * rad),
    cl = Math.cos(globe.lat * rad),
    l = globe.lon / 360;
  for (let j = 0, q = 0; j < ny; j++) {
    const y = (gy - y0 - ((j + 0.5) * h) / ny) / radius;
    for (let i = 0; i < nx; i++, q += 4) {
      const x = (x0 + ((i + 0.5) * w) / nx - gx) / radius,
        z2 = 1 - x * x - y * y;
      if (z2 < 0) continue;
      const z = Math.sqrt(z2),
        v = (0.5 - Math.asin(clip(y * cl + z * sl, -1, 1)) / pi) * gh,
        u = (0.5 + l + Math.atan2(x, z * cl - y * sl) / (2 * pi)) * gw;
      const idx =
        4 *
        (clip(Math.floor(v), 0, gh - 1) * gw +
          (((Math.floor(u) % gw) + gw) % gw));
      const sun = 0.54 + 0.8 * Math.max(0, 0.92 * z - 0.32 * x + 0.18 * y),
        rim = Math.pow(1 - z, 3);
      dst[q] = source[idx] * sun + 6 + rim * 75;
      dst[q + 1] = source[idx + 1] * sun + 18 + rim * 155;
      dst[q + 2] = source[idx + 2] * sun + 27 + rim * 205;
      dst[q + 3] = 255;
    }
  }
  brush.putImageData(row, 0, 0);
  ctx.drawImage(disc, x0, y0, w, h);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffbb69";
  ctx.fillStyle = "#ff883545";
  for (const k of keys)
    for (const r of T[k].rings) {
      ctx.beginPath();
      let first = true,
        out = false;
      for (let j = 0; j < r.length; j += interacting ? 5 : 1) {
        const [x, y, z] = globeXY(...r[j]);
        if (z < 0) {
          out = true;
          break;
        }
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      }
      if (!out) {
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  const [x, y, z] = globeXY(-66.5, 6.5);
  if (z > 0) {
    ctx.beginPath();
    ctx.fillStyle = "#ff7b32";
    ctx.arc(x, y, 5, 0, pi * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff8ee";
    ctx.stroke();
    areas = [];
    paintText("Venezuela", x, y - 28, 16, "#fff7e9", true);
  }
}
start();
})();
