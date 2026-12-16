// El enlace antiguo sigue disponible en la colección de planes familiares.
document.querySelectorAll('header nav a[href$="/posadas/"]').forEach((a) => {
  a.href = a.href.slice(0, -"posadas/".length) + "#hospedajes";
  a.removeAttribute("data-vem");
  a.textContent = "Hospedajes";
});
fetch("/admin/?v=blocks")
  .then((r) => r.json())
  .then((detail) => {
    document.querySelectorAll("[data-vem]").forEach((el) => {
      let v = detail[el.dataset.vem];
      if (v) el.textContent = v;
    });
  })
  .catch(() => {});
(async () => {
  const $ = (s) => document.querySelector(s),
    out = $("#results.dv-results") || $(".dv-directory #results"),
    path = location.pathname,
    id = path.split("/")[2],
    esc = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      ),
    link = (url, label) =>
      /^https:\/\//.test(url)
        ? '<a rel="noopener noreferrer" href="' +
          esc(url) +
          '">' +
          esc(label) +
          "</a>"
        : "",
    image = (p) => "/admin/?v=picture&key=" + encodeURIComponent(p.key),
    cover = (i) => (i.gallery.length ? image(i.gallery[0]) : i.original),
    route = (i) => "/directorio/?ficha=" + encodeURIComponent(i.id),
    refs = (arr) =>
      (arr || []).map((x) => link(x.url, x.label || x.url)).join(" · ");
  function gallery(i, arr = i.gallery) {
    return (
      '<div class="dv-gallery">' +
      arr
        .map(
          (p) =>
            '<figure><a href="' +
            image(p) +
            '"><img loading="lazy" src="' +
            image(p) +
            '" alt="' +
            esc(p.alt) +
            '"></a><figcaption>' +
            esc(p.album + " · " + p.credit) +
            "</figcaption></figure>",
        )
        .join("") +
      "</div>"
    );
  }
  const stayLabels = {
    posada: "Posada",
    hotel: "Hotel",
    campo: "Finca o estancia",
    otro: "Otro",
  };
  function more(i) {
    let parts = {
      subtype: "Tipo",
      address: "Dirección",
      municipality: "Municipio",
      services: "Servicios",
      checkin: "Entrada",
      checkout: "Salida",
      policies: "Condiciones",
      cuisine: "Cocina",
      menu: "Menú",
      operator: "Operador",
      transport: "Transporte",
      schedule: "Itinerario",
      duration: "Duración",
      difficulty: "Dificultad",
      email: "Correo",
      tags: "Etiquetas",
    };
    let s = Object.entries(parts)
      .filter(([k]) => i[k])
      .map(([k, l]) => "<p><b>" + l + "</b> · " + esc(i[k]) + "</p>")
      .join("");
    if (i.kind === "Hospedaje" && i.stayTypes?.length)
      s =
        "<p><b>Tipo de hospedaje</b> · " +
        esc(i.stayTypes.map((k) => stayLabels[k]).join(" · ")) +
        "</p>" +
        s;
    if (i.phone)
      s +=
        "<p>" +
        link(
          "https://wa.me/" + i.phone.replace(/\D/g, ""),
          "Consultar por WhatsApp",
        ) +
        "</p>";
    if (i.website) s += "<p>" + link(i.website, "Sitio oficial") + "</p>";
    if (i.video) s += "<p>" + link(i.video, "Ver video") + "</p>";
    if (i.lat && i.lon)
      s +=
        "<p>" +
        link(
          "https://www.openstreetmap.org/?mlat=" + i.lat + "&mlon=" + i.lon,
          "Ver ubicación",
        ) +
        "</p>";
    if (i.nearby)
      s +=
        "<p>" +
        i.nearby
          .split(",")
          .map((k) => data[k.trim()])
          .filter((x) => x && !x.removed)
          .map((x) => '<a href="' + route(x) + '">' + esc(x.title) + "</a>")
          .join(" · ") +
        "</p>";
    if (i.rooms.length)
      s +=
        "<h2>Habitaciones</h2>" +
        i.rooms
          .map(
            (r) =>
              "<article><h3>" +
              esc(r.name) +
              "</h3><p>" +
              esc(r.capacity) +
              " huéspedes · " +
              (r.price
                ? esc(r.price + " " + (i.currency || "USD")) + " por noche"
                : "Consultar tarifa") +
              "</p><p>" +
              esc(r.amenities) +
              "</p>" +
              (r.album
                ? gallery(
                    i,
                    i.gallery.filter((p) => p.album === r.album),
                  )
                : "") +
              "</article>",
          )
          .join("") +
        "<small>Confirma tarifas y disponibilidad con el establecimiento.</small>";
    return s ? '<section class="dv-block">' + s + "</section>" : "";
  }
  function card(i) {
    return (
      '<article class="card"><small>' +
      esc(i.kind + " · " + i.region) +
      '</small><h2><a href="' +
      route(i) +
      '">' +
      esc(i.title) +
      "</a></h2>" +
      (cover(i)
        ? '<img alt="' +
          esc(i.gallery[0]?.alt || i.title) +
          '" loading="lazy" src="' +
          esc(cover(i)) +
          '"><small>' +
          esc(i.gallery[0]?.credit || i.credit) +
          " " +
          (!i.gallery.length ? refs(i.rights) : "") +
          "</small>"
        : "") +
      "<p>" +
      esc(i.summary) +
      '</p><a class="dv-link" href="' +
      route(i) +
      '">Ver ficha →</a></article>'
    );
  }
  function count(k, metric) {
    fetch("/admin/?v=count", {
      method: "POST",
      body: new URLSearchParams({ slug: k, metric }),
      keepalive: true,
    }).catch(() => {});
  }
  function community(i) {
    let node = document.createElement("div");
    node.className = "dv-block";
    let kinds = {
      opinion: "Compartir opinión",
      correccion: "Proponer corrección",
      reclamo: "Reclamar establecimiento",
    };
    if (i.kind === "Hospedaje") kinds.consulta = "Consultar fechas";
    node.innerHTML =
      "<h2>Participa</h2><p>" +
      Object.entries(kinds)
        .map(
          ([k, v]) =>
            '<a href="/admin/?v=opinar&amp;slug=' +
            i.id +
            "&amp;tipo=" +
            k +
            '">' +
            v +
            "</a>",
        )
        .join(" · ") +
      '</p><div id="reviews"></div>';
    if (i.kind === "Hospedaje")
      node.insertAdjacentHTML(
        "afterbegin",
        '<p><a href="/admin/?v=stay&amp;slug=' +
          i.id +
          '">Consultar disponibilidad y solicitar reserva →</a></p>',
      );
    (document.querySelector(".place-story") || out).append(node);
    count(i.id, "visit");
    document.addEventListener("click", (e) => {
      if (
        e.target.closest('a[href*="tipo=consulta"],a[href^="https://wa.me/"]')
      )
        count(i.id, "contact");
    });
    fetch("/admin/?v=reviews&slug=" + i.id)
      .then((r) => r.json())
      .then((v) => {
        if (v.length)
          $("#reviews").innerHTML =
            "<h3>Opiniones moderadas · visita sin verificar</h3>" +
            v
              .map(
                (r) =>
                  "<p>" +
                  esc(r.stars) +
                  "/5 · " +
                  esc(r.stamp) +
                  "<br>" +
                  esc(r.body) +
                  "</p>",
              )
              .join("");
      })
      .catch(() => {});
  }
  let full = out || path.startsWith("/lugares/");
  let res = await fetch("/admin/?v=" + (full ? "directory" : "changes"));
  if (!res.ok) throw Error();
  let data = await res.json(),
    items = Object.values(data).filter((i) => !i.removed);
  if (out) {
    let key = new URLSearchParams(location.search).get("ficha"),
      i = data[key];
    if (key) {
      if (!i || i.removed || !i.title) {
        out.textContent = "Ficha no disponible";
        return;
      }
      document.title = i.seo || i.title;
      out.innerHTML =
        '<p><a href="/directorio/">← Directorio</a></p><section class="preview"><div class="eyebrow">' +
        esc([i.region, i.town, i.kind].filter(Boolean).join(" · ")) +
        "</div><h1>" +
        esc(i.title) +
        "</h1><p>" +
        esc(i.summary) +
        "</p>" +
        gallery(i) +
        (i.original
          ? '<img class="dv-main" alt="' +
            esc(i.title) +
            '" src="' +
            esc(i.original) +
            '"><small>' +
            esc(i.credit) +
            " " +
            refs(i.rights) +
            "</small>"
          : "") +
        "<p>" +
        esc(i.description) +
        "</p>" +
        more(i) +
        "<h2>Antes de visitar</h2>" +
        [i.access, i.hours, i.rates, i.evidence, i.reviewed]
          .map((s) => "<p>" + esc(s) + "</p>")
          .join("") +
        refs(i.sources) +
        "</section>";
      community(i);
      return;
    }
    let opts = (k) =>
      [...new Set(items.map((i) => i[k]))]
        .sort()
        .map((s) => "<option>" + esc(s) + "</option>")
        .join("");
    out.innerHTML =
      '<h1>Explora Venezuela</h1><div class="line"><input aria-label="Buscar" type="search" placeholder="Lugar, localidad o servicio"><select id="zone" aria-label="Territorio"><option value="">Todos los territorios</option>' +
      opts("region") +
      '</select><select id="category" aria-label="Categoría"><option value="">Todas las categorías</option>' +
      opts("kind") +
      '</select></div><div class="line"><input type="number" min="1" id="pax" placeholder="Huéspedes" aria-label="Huéspedes"><input id="max" type="number" min="0" placeholder="Máximo USD por noche" aria-label="Máximo USD"><label><input type="checkbox" id="only"> Solo con foto</label><button id="clear">Limpiar</button></div><small>Los filtros de capacidad y precio requieren habitaciones documentadas. No verifican disponibilidad.</small><div id="found"></div>';
    let limit = 18,
      norm = (s) =>
        s
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
    const finder = document.createElement("details");
    finder.className = "dv-block";
    finder.innerHTML =
      '<summary>Planificar un viaje por intereses</summary><p>Elige un territorio en los filtros y escribe lo que te interesa. El plan propone hasta dos visitas por día según el texto de las fichas. Comprueba distancias, horarios y accesos antes de viajar.</p><div class="line"><input id="interests" maxlength="240" placeholder="Ej. playas, historia, pueblos y gastronomía" aria-label="Intereses"><label>Días <select id="length">' +
      [1, 2, 3, 4, 5, 6, 7].map((k) => "<option>" + k + "</option>").join("") +
      '</select></label><button type="button" id="buildPlan">Proponer plan</button></div><div id="proposal" aria-live="polite"></div>';
    $("#found").before(finder);
    const terms = (s) =>
      (norm(s).match(/[a-z]{3,}/g) || [])
        .filter(
          (w) =>
            ![
              "con",
              "para",
              "por",
              "las",
              "los",
              "del",
              "que",
              "una",
              "ver",
              "quiero",
            ].includes(w),
        )
        .map((w) => w.replace(/s$/, ""));
    // Weight distinctive words by inverse document frequency in this catalog.
    function vector(words) {
      let counts = new Map();
      for (let w of words) counts.set(w, (counts.get(w) || 0) + 1);
      return counts;
    }
    let df = new Map(),
      docs = items.map((i) => {
        let words = vector(
          terms(
            [
              i.title,
              i.title,
              i.summary,
              i.description,
              i.town,
              i.kind,
              i.kind,
              i.tags,
              i.services,
            ].join(" "),
          ),
        );
        for (let w of words.keys()) df.set(w, (df.get(w) || 0) + 1);
        return { i, words };
      });
    function weight(v) {
      let length = 0;
      for (let [w, f] of v) {
        let x =
          (1 + Math.log(f)) *
          (1 + Math.log((1 + items.length) / (1 + (df.get(w) || 0))));
        v.set(w, x);
        length += x * x;
      }
      for (let [w, x] of v) v.set(w, x / (Math.sqrt(length) || 1));
      return v;
    }
    docs.forEach((r) => weight(r.words));
    $("#buildPlan").onclick = () => {
      const target = $("#proposal"),
        zone = $("#zone").value,
        query = weight(vector(terms($("#interests").value)));
      if (!zone || !query.size) {
        target.textContent =
          "Selecciona un territorio y escribe tus intereses.";
        return;
      }
      let ranked = docs
        .filter(({ i }) => i.region === zone && i.kind !== "Hospedaje")
        .map(({ i, words }) => ({
          i,
          score: [...query].reduce(
            (a, [w, v]) => a + v * (words.get(w) || 0),
            0,
          ),
        }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score);
      if (!ranked.length) {
        target.textContent =
          "No hay coincidencias documentadas. Prueba otros intereses.";
        return;
      }
      let html = "<h3>" + esc(zone) + "</h3>";
      for (let day = 1; day <= +$("#length").value && ranked.length; day++) {
        const first = ranked.shift().i;
        const pair = first.town
          ? ranked.findIndex((r) => r.i.town === first.town)
          : -1;
        const visits = [first];
        if (pair >= 0) visits.push(ranked.splice(pair, 1)[0].i);
        html +=
          "<p><b>Día " +
          day +
          "</b> · " +
          visits
            .map((i) => '<a href="' + route(i) + '">' + esc(i.title) + "</a>")
            .join(" → ") +
          "</p>";
      }
      target.innerHTML =
        html + '<button id="savePlan">Descargar itinerario</button>';
      $("#savePlan").onclick = () => {
        let a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(
            [
              [
                zone,
                ...Array.from(
                  target.querySelectorAll("p"),
                  (p) =>
                    p.innerText +
                    "\n" +
                    Array.from(p.querySelectorAll("a"), (x) => x.href).join(
                      "\n",
                    ),
                ),
              ].join("\n\n"),
            ],
            { type: "text/plain;charset=utf-8" },
          ),
        );
        a.download = "itinerario.txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
    };
    function draw() {
      let sel = (k) => $("#" + k).value,
        n = sel("pax"),
        m = sel("max"),
        q = norm($("[type=search]").value);
      let r = items
        .filter(
          (i) =>
            (!sel("zone") || sel("zone") === i.region) &&
            (!sel("category") || sel("category") === i.kind) &&
            (!$("#only").checked ||
              (cover(i) && (!i.mapOnly || i.gallery.length))) &&
            q
              .split(/\s+/)
              .every((s) =>
                norm(
                  [
                    i.title,
                    i.summary,
                    i.region,
                    i.town,
                    i.kind,
                    i.services,
                    i.tags,
                  ].join(" "),
                ).includes(s),
              ) &&
            (!(m || n) ||
              i.rooms.some(
                (h) =>
                  (!n || +h.capacity >= +n) &&
                  (!m ||
                    ((i.currency || "USD").toUpperCase() === "USD" &&
                      h.price !== "" &&
                      Number(String(h.price).replace(",", ".")) <= +m)),
              )),
        )
        .sort(
          (a, b) =>
            Number(b.featured) - Number(a.featured) ||
            a.title.localeCompare(b.title, "es"),
        );
      $("#found").innerHTML =
        "<p>" +
        r.length +
        ' resultados</p><div class="gallery">' +
        r.slice(0, limit).map(card).join("") +
        "</div>" +
        (r.length > limit
          ? '<p><button id="more">Mostrar más</button></p>'
          : "");
      if ($("#more"))
        $("#more").onclick = () => {
          limit += 18;
          draw();
        };
    }
    out.oninput = (e) => {
      if (e.target.id === "zone" || finder.contains(e.target))
        $("#proposal").replaceChildren();
      limit = 18;
      draw();
    };
    $("#clear").onclick = () => location.assign("/directorio/");
    draw();
    return;
  }
  let changes = full ? await (await fetch("/admin/?v=changes")).json() : data;
  if (path.startsWith("/lugares/") && data[id] && !data[id].removed)
    community(data[id]);
  if (path.startsWith("/lugares/") && changes[id]) {
    let i = changes[id];
    if (i.removed) {
      $("main").textContent = "Ficha retirada del directorio.";
      return;
    }
    let set = (q, v) => {
      let e = $(q);
      if (e) e.textContent = v;
    };
    document.title = i.seo || i.title;
    let meta = $("meta[name=description]");
    if (meta) meta.content = i.meta || i.summary;
    set("h1", i.title);
    set(".place-intro__summary", i.summary);
    set(".place-story .description", i.description);
    set(".place-story h2", "Sobre " + i.title);
    set(".place-intro .eyebrow", i.kind + " · " + i.region);
    set(".place-intro__meta", [i.town, i.reviewed].filter(Boolean).join(" · "));
    set(".place-documentation p", i.evidence);
    let fields = {
      "Tipo de lugar": i.kind,
      Territorio: i.region,
      Localidad: i.town,
      "Última revisión documental": i.reviewed,
      "Acceso y permisos": i.access,
      "Horarios y servicios": i.hours,
      Tarifas: i.rates,
    };
    if (i.gallery.length)
      fields["Imagen del lugar"] = "Galería · " + i.gallery.length + " fotos";
    document.querySelectorAll("dt").forEach((e) => {
      if (Object.hasOwn(fields, e.textContent))
        e.nextElementSibling.textContent = fields[e.textContent];
    });
    if ($(".sources"))
      $(".sources").innerHTML = i.sources
        .map((s) => "<li>" + link(s.url, s.label || s.url) + "</li>")
        .join("");
    $(".place-facts__primary")?.remove();
    let c = $(".place-cover");
    if (c && i.gallery.length) {
      c.insertAdjacentHTML("beforebegin", gallery(i));
      if (!i.original) c.remove();
    }
    $(".place-info-grid")?.insertAdjacentHTML("beforebegin", more(i));
  }
  for (let el of document.querySelectorAll(".place-card")) {
    let key = el.querySelector("a.card-main")?.pathname.split("/")[2],
      i = changes[key];
    if (!i) continue;
    if (i.removed) {
      el.remove();
      continue;
    }
    Object.assign(el.dataset, {
      name: i.title,
      description: i.description,
      region: i.region,
      category: i.kind,
    });
    for (let [q, v] of [
      ["h3", i.title],
      [".card-description", i.summary],
      [
        ".location",
        [i.town, i.region, "Venezuela"].filter(Boolean).join(" · "),
      ],
      [".card-meta span", i.kind],
    ]) {
      let n = el.querySelector(q);
      if (n) n.textContent = v;
    }
    if (i.gallery.length) {
      let p = i.gallery[0],
        n = el.querySelector(".card-photo");
      if (n)
        n.innerHTML = '<img src="' + image(p) + '" alt="' + esc(p.alt) + '">';
      el.querySelector(".card-credit")?.remove();
      el.insertAdjacentHTML(
        "beforeend",
        "<small>" + esc(p.credit) + "</small>",
      );
    }
  }
  if (path === "/" || path === "/index.html") {
    // Usar los cambios públicos del catálogo también en la sección de hospedajes.
    const list = $("#stay-list");
    if (list) {
      const template = list.querySelector("li")?.cloneNode(true);
      const known = new Map(
        [...list.children].map((el) => [el.dataset.stayId, el]),
      );
      for (const [key, i] of Object.entries(changes)) {
        let row = known.get(key);
        if (i.removed || i.kind !== "Hospedaje") {
          row?.remove();
          continue;
        }
        if (!template || !i.title) continue;
        if (!row) {
          row = template.cloneNode(true);
          row.dataset.stayId = key;
          row.querySelector(".stay-save").remove();
          for (const a of row.querySelectorAll(".stay-info a"))
            a.href = route(i);
          list.append(row);
        }
        const explicit =
          i.stayTypes?.filter((k) => Object.hasOwn(stayLabels, k)) || [];
        // Las fichas anteriores mantienen el tipo original si no se ha editado.
        row.dataset.type = explicit.length
          ? explicit.join(" ")
          : known.get(key)?.dataset.type ||
            (/^posada\b/i.test(i.title)
              ? "posada"
              : /^(hotel|resort)\b/i.test(i.title)
                ? "hotel"
                : /^(estancia|finca)\b/i.test(i.title)
                  ? "campo"
                  : "otro");
        const visual = row.querySelector(".stay-visual");
        if (!i.gallery?.length && !visual.querySelector("img")) {
          const scene = row.dataset.type.split(" ")[0];
          visual
            .querySelector("use")
            .setAttribute(
              "href",
              "#scene-" + (scene === "otro" ? "posada" : scene),
            );
        }
        row.dataset.region = i.region || "";
        row.querySelector("h3 a").textContent = i.title;
        row
          .querySelector(".stay-view")
          .setAttribute("aria-label", "Ver hospedaje · " + i.title);
        row.querySelector(".stay-location span").textContent = [
          ...new Set([i.town, i.region].filter(Boolean)),
        ].join(" · ");
        if (i.gallery?.length) {
          const p = i.gallery[0],
            pic = document.createElement("img"),
            credit = document.createElement("small");
          pic.src = image(p);
          pic.alt = p.alt;
          pic.loading = "lazy";
          credit.textContent = p.credit;
          row.querySelector(".stay-visual").replaceChildren(pic, credit);
        }
      }
      $("#hospedajes").dispatchEvent(new Event("stays-updated"));
    }
    let top = items.filter((i) => i.featured && i.kind !== "Hospedaje");
    if (top.length)
      $(".editor-picks")?.insertAdjacentHTML(
        "afterend",
        '<section class="dv-block"><h2>Selección de la guía</h2><div class="dv-gallery">' +
          top.map(card).join("") +
          "</div></section>",
      );
  }
})().catch(() => {
  let e = document.querySelector(".dv-directory #results");
  if (e)
    e.textContent = "No se pudo cargar el directorio. Vuelve a intentarlo.";
});
