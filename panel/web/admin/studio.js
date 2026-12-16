(async () => {
  // También admite la plantilla anterior durante una actualización escalonada.
  if (!window.VemUI) await import("./editor.js?v=261215");
  const $ = (s) => document.querySelector(s),
    app = $("#app"),
    demo = !!window.seed,
    esc = (s) =>
      String(s ?? "").replace(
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
    csrf = $("meta[name=csrf]")?.content;
  let partner = false,
    items,
    owner = true,
    db,
    d,
    tab,
    mode = "Catálogo",
    q = "",
    region = "",
    kind = "",
    page = 0,
    changed = false,
    busy = false,
    history = [],
    timer;
  const statuses = { draft: "Borrador", trash: "Papelera", live: "Publicado" },
    types = [
      "Hospedaje",
      "Naturaleza",
      "Cultura",
      "Localidades",
      "Gastronomía",
      "Negocios y servicios",
      "Experiencias",
      "Operadores",
      "Transporte",
      "Eventos",
      "Rutas",
      "Comercio",
      "Entretenimiento",
      "Turismo especializado",
      "Turismo empresarial",
      "Servicios",
      "Noticias",
    ],
    fields = {
      title: "Nombre",
      kind: "Categoría",
      region: "Estado o territorio",
      town: "Localidad",
      municipality: "Municipio",
      subtype: "Tipo específico",
      summary: "Resumen",
      description: "Descripción completa",
      address: "Dirección",
      phone: "WhatsApp internacional",
      email: "Correo de contacto",
      website: "Sitio web HTTPS",
      services: "Servicios y comodidades",
      policies: "Políticas, mascotas y accesibilidad",
      checkin: "Entrada",
      checkout: "Salida",
      rates: "Tarifas y temporada",
      hours: "Horarios y servicios",
      access: "Acceso y permisos",
      lat: "Latitud",
      lon: "Longitud",
      tags: "Etiquetas",
      reviewed: "Fecha de revisión",
      evidence: "Alcance de la comprobación",
      seo: "Título SEO",
      meta: "Descripción SEO",
      nearby: "Lugares relacionados (identificadores separados por coma)",
      cuisine: "Tipo de cocina",
      menu: "Menú",
      schedule: "Fechas e itinerario",
      duration: "Duración",
      difficulty: "Dificultad",
      transport: "Transporte",
      video: "Video HTTPS",
      operator: "Operador",
      name: "Nombre",
      capacity: "Huéspedes",
      price: "Tarifa por noche",
      amenities: "Comodidades",
      album: "Álbum",
      credit: "Autor y licencia",
      alt: "Descripción accesible",
      label: "Fuente",
      url: "Enlace HTTPS",
      currency: "Moneda",
    };
  function toast(s) {
    $("#msg")?.remove();
    let n = document.createElement("div");
    n.id = "msg";
    n.role = "status";
    n.textContent = s;
    document.body.append(n);
    clearTimeout(timer);
    timer = setTimeout(() => n.remove(), 5200);
  }
  async function api(v, body) {
    let res = await fetch("?v=" + v, { method: body ? "POST" : "GET", body });
    if (!res.ok) throw Error((await res.text()).slice(0, 160));
    if (!(res.headers.get("content-type") || "").includes("json"))
      throw Error("Sesión vencida. Vuelve a iniciar sesión.");
    return res.json();
  }
  function local(op, key, value) {
    return new Promise((ok, no) => {
      let tx = db.transaction("data", op === "put" ? "readwrite" : "readonly"),
        s = tx.objectStore("data"),
        r = op === "put" ? s.put(value, key) : s[op](key);
      tx.oncomplete = () => ok(r.result);
      tx.onabort = () => no(Error("No se pudo guardar en este navegador"));
    });
  }
  if (demo) {
    items = structuredClone(window.seed);
    db = await new Promise((ok, no) => {
      let r = indexedDB.open("vem-studio-1", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("data");
      r.onsuccess = () => ok(r.result);
      r.onerror = no;
    });
    for (let r of await local("getAll")) items[r[0].id] = r[0];
  } else {
    let r = await api("records");
    items = r.items;
    owner = r.owner;
    partner = !!r.partner;
  }
  let all = () => Object.values(items),
    unique = (k) => [...new Set(all().map((i) => i[k]))].sort(),
    norm = (s) =>
      String(s)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase(),
    pic = (i) => (i.gallery[0] ? photo(i, i.gallery[0]) : orig(i)),
    orig = (i) => (demo ? window.pics[i.id] : i.original),
    photo = (i, p) =>
      p.data ? p.data : "?v=proof&slug=" + i.id + "&key=" + p.key;
  const btn = (a, t, c = "", x = "") =>
      '<button type="button" class="' +
      c +
      '" data-a="' +
      a +
      '" data-x="' +
      esc(x) +
      '">' +
      esc(t) +
      "</button>",
    opts = (values, v) =>
      values
        .map(
          (i) =>
            "<option " +
            (v === i ? "selected" : "") +
            ">" +
            esc(i) +
            "</option>",
        )
        .join(""),
    nav = [
      "Catálogo",
      "Hospedajes",
      "Sin fotografía",
      "Destacados",
      "Borradores",
      "Papelera",
      "Multimedia",
      "Territorios",
    ];
  const { shell, icon, clean } = window.VemUI;
  const needsPhoto = (i) => !pic(i) || (i.mapOnly && !i.gallery.length);
  const status = (i) => statuses[i._status] || "Original";
  let asCards = false,
    order = "az",
    state = "",
    position = 0;
  const shortcuts = {
    "#hospedajes": "Hospedajes",
    "#sin-foto": "Sin fotografía",
    "#borradores": "Borradores",
  };

  function frame(content) {
    app.innerHTML =
      "<main>" +
      (demo
        ? '<div class="note">Prueba local · Los cambios solo quedan en este navegador.</div>'
        : "") +
      content +
      "</main>";
    const demoLinks = demo
      ? '<div class="nav-group"><small>Gestión editorial</small>' +
        nav.map((n) => btn("shortcut", n, n === mode ? "on" : "", n)).join("") +
        "</div>"
      : "";
    const exports =
      '<div class="nav-group"><small>Exportar catálogo</small>' +
      btn("export", "Descargar JSON") +
      btn("csv", "Descargar CSV") +
      "</div>";
    shell(
      $("main"),
      "studio",
      demo ? "demo" : partner ? "partner" : owner ? "admin" : "editor",
      app.hasAttribute("data-inbox"),
      partner ? "" : demoLinks + exports,
    );
    for (const button of app.querySelectorAll(
      ".tabs button,.rail [data-a=shortcut]",
    )) {
      button.setAttribute(
        "aria-pressed",
        String(button.classList.contains("on")),
      );
    }
  }
  function list() {
    d = null;
    changed = false;
    const active = all().filter((i) => i._status !== "trash");
    const counts = [
      ["Catálogo", active.length, "book"],
      [
        "Hospedajes",
        active.filter((i) => i.kind === "Hospedaje").length,
        "hotel",
      ],
      ["Sin fotografía", active.filter(needsPhoto).length, "photo"],
      [
        "Borradores",
        active.filter((i) => i._status === "draft").length,
        "write",
      ],
    ];
    frame(
      '<header class="bar"><div><div class="eyebrow">Gestión editorial</div><h1>' +
        (partner ? "Mi ficha" : "Catálogo y galerías") +
        "</h1></div>" +
        (partner ? "" : btn("new", "＋ Nueva ficha", "primary")) +
        "</header>" +
        (partner
          ? ""
          : '<div class="metrics">' +
            counts
              .map(
                ([n, c, ic]) =>
                  '<button class="metric" type="button" data-a="nav" data-x="' +
                  n +
                  '" aria-pressed="' +
                  (n === mode) +
                  '">' +
                  icon(ic) +
                  n +
                  "<b>" +
                  c +
                  "</b></button>",
              )
              .join("") +
            "</div>") +
        '<section class="panel catalog">' +
        (partner
          ? ""
          : '<div class="tabs line views" role="group" aria-label="Vistas del catálogo">' +
            nav
              .filter(
                (n) =>
                  !["Hospedajes", "Borradores", "Sin fotografía"].includes(n),
              )
              .map((n) =>
                btn(
                  "nav",
                  n === "Catálogo" ? "Todas las fichas" : n,
                  n === mode ? "on" : "",
                  n,
                ),
              )
              .join("") +
            "</div>") +
        (!partner &&
        ["Hospedajes", "Borradores", "Sin fotografía"].includes(mode)
          ? '<div class="line selection"><h2>' +
            mode +
            "</h2>" +
            btn("nav", "Ver todo", "text-btn", "Catálogo") +
            "</div>"
          : "") +
        '<div class="filters"' +
        (partner ? " hidden" : "") +
        '><label class="search">' +
        icon("search") +
        '<input aria-label="Buscar" type="search" placeholder="Nombre, localidad o servicio" value="' +
        esc(q) +
        '"></label>' +
        '<select aria-label="Territorio" id="region"><option value="">Todos los territorios</option>' +
        opts(unique("region").filter(Boolean), region) +
        "</select>" +
        '<select aria-label="Categoría" id="kind" ' +
        (mode === "Hospedajes" ? "hidden" : "") +
        '><option value="">Todas las categorías</option>' +
        opts(unique("kind").filter(Boolean), kind) +
        "</select>" +
        '<select id="status" aria-label="Estado editorial" ' +
        (["Borradores", "Papelera"].includes(mode) ? "hidden" : "") +
        '><option value="">Todos los estados</option>' +
        opts(["Original", "Borrador", "Publicado"], state) +
        "</select></div>" +
        '<div id="rows"></div></section>',
    );
    rows();
  }
  function rows() {
    const term = clean(q);
    const r = all().filter(
      (i) =>
        (mode === "Papelera") === (i._status === "trash") &&
        (!region || i.region === region) &&
        (!kind || i.kind === kind) &&
        (!state || status(i) === state) &&
        clean(
          [
            i.title,
            i.region,
            i.town,
            i.municipality,
            i.tags,
            i.services,
            ...(i.stayTypes || []).map((key) => stayLabels[key]),
            i.kind,
            i.id,
          ].join(" "),
        ).includes(term) &&
        ({
          "Sin fotografía": needsPhoto(i),
          Hospedajes: i.kind === "Hospedaje",
          Borradores: i._status === "draft",
          Destacados: !!i.featured,
          Multimedia: !needsPhoto(i),
        }[mode] ??
          true),
    );
    const territory = mode === "Territorios",
      media = mode === "Multimedia";
    const total = Math.max(1, Math.ceil(r.length / 18));
    page = Math.min(page, total - 1);
    r.sort(
      (a, b) =>
        (order === "za" ? -1 : 1) *
        ((order === "region" && a.region.localeCompare(b.region, "es")) ||
          a.title.localeCompare(b.title, "es")),
    );
    const sl = r.slice(page * 18, page * 18 + 18);
    const pager =
      territory || total === 1
        ? ""
        : '<div class="line pager">' +
          (page ? btn("prev", "Anterior") : "") +
          "<small>Página " +
          (page + 1) +
          " de " +
          total +
          "</small>" +
          (page + 1 < total ? btn("next", "Siguiente") : "") +
          "</div>";
    const toggle = (style, name, ic) =>
      '<button type="button" data-a="style" data-x="' +
      style +
      '" aria-label="' +
      name +
      '" title="' +
      name +
      '" aria-pressed="' +
      (asCards === (style === "grid")) +
      '">' +
      icon(ic) +
      "</button>";
    const controls =
      territory || partner
        ? ""
        : '<div class="line view-tools"><select id="order" aria-label="Ordenar fichas"><option value="az">Nombre A–Z</option><option value="za">Nombre Z–A</option><option value="region">Territorio</option></select>' +
          (media
            ? ""
            : toggle("list", "Ver en lista", "list") +
              toggle("grid", "Ver en tarjetas", "home")) +
          "</div>";
    const info =
      '<div class="bar result-info"><div class="line"><small role="status">' +
      r.length +
      (r.length === 1 ? " ficha" : " fichas") +
      "</small>" +
      (q || kind || region || state
        ? btn("clear", "Limpiar filtros", "text-btn")
        : "") +
      "</div>" +
      controls +
      "</div>";
    const card = asCards || media;
    const tile = (i) => {
      const hasPhoto = !needsPhoto(i),
        photoCount = (i.original && !i.mapOnly ? 1 : 0) + i.gallery.length;
      const image = hasPhoto
        ? '<img loading="lazy" alt="" src="' + esc(pic(i)) + '">'
        : '<div class="empty">' +
          icon(i.mapOnly ? "map" : "photo") +
          (i.mapOnly ? "Solo mapa" : "Sin foto") +
          "</div>";
      const tag =
        '<span class="badge ' +
        esc(i._status || "base") +
        '">' +
        esc(status(i)) +
        "</span>";
      return (
        '<article class="' +
        (card ? "card place" : "item") +
        '">' +
        image +
        '<div class="place-name"><b>' +
        (i.featured ? "★ " : "") +
        esc(i.title) +
        "</b><small>" +
        esc([i.town, i.region].filter(Boolean).join(" · ")) +
        '</small></div><span class="type">' +
        esc(
          media ? photoCount + (photoCount === 1 ? " foto" : " fotos") : i.kind,
        ) +
        "</span>" +
        tag +
        btn("edit", media ? "Ver galería" : "Editar →", "", i.id) +
        "</article>"
      );
    };
    let result = "";
    if (!r.length)
      result =
        '<div class="blank">' +
        icon("search") +
        "<p>No hay fichas con estos filtros.</p>" +
        (q || region || kind || state
          ? btn("clear", "Quitar filtros")
          : btn("nav", "Volver al catálogo", "", "Catálogo")) +
        "</div>";
    else if (territory) {
      const regions = new Map();
      for (const i of r) {
        if (!regions.has(i.region)) regions.set(i.region, []);
        regions.get(i.region).push(i);
      }
      result =
        '<div class="gallery">' +
        Array.from(regions)
          .sort(([a], [b]) => a.localeCompare(b, "es"))
          .map(([s, items]) => {
            const photos = items.filter((i) => !needsPhoto(i)).length;
            return (
              '<button type="button" class="card territory" data-a="region" data-x="' +
              esc(s) +
              '"><b>' +
              esc(s) +
              "</b><small>" +
              items.length +
              " en catálogo · " +
              photos +
              ' con foto</small><progress aria-label="Fichas con foto" max="' +
              items.length +
              '" value="' +
              photos +
              '"></progress></button>'
            );
          })
          .join("") +
        "</div>";
    } else
      result = card
        ? '<div class="gallery">' + sl.map(tile).join("") + "</div>"
        : '<div class="headers" aria-hidden="true"><span></span><span>Nombre y ubicación</span><span>Categoría</span><span>Estado</span><span></span></div>' +
          sl.map(tile).join("");
    $("#rows").innerHTML = info + result + pager;
    if ($("#order")) $("#order").value = order;
  }
  function field(k, obj = d, path = "") {
    let v = esc(obj[k]),
      multi = "summary description services policies evidence rates menu meta"
        .split(" ")
        .includes(k),
      attr = ' data-field="' + path + k + '"';
    return (
      '<label class="' +
      (multi ? "wide" : "") +
      '">' +
      (k === "subtype" && d.kind === "Hospedaje"
        ? "Detalle del tipo (opcional)"
        : fields[k]) +
      (["title", "kind", "region"].includes(k)
        ? ' <span class="required">(obligatorio)</span>'
        : "") +
      (k === "kind"
        ? "<select" + attr + ">" + opts(types, obj[k]) + "</select>"
        : multi
          ? "<textarea" + attr + ">" + v + "</textarea>"
          : "<input" +
            attr +
            ' type="' +
            (k === "reviewed" ? "date" : "text") +
            '" value="' +
            v +
            '">') +
      "</label>"
    );
  }
  let grid = (keys) =>
    '<div class="grid">' +
    keys
      .split(" ")
      .map((k) => (k === "stayTypes" ? stayFields() : field(k)))
      .join("") +
    "</div>";
  function group(k, keys) {
    return d[k]
      .map(
        (o, i) =>
          '<div class="card" ' +
          (k === "gallery" ? 'draggable="true" data-pos="' + i + '"' : "") +
          ">" +
          (k === "gallery"
            ? '<img src="' +
              esc(photo(d, o)) +
              '" alt=""><p>' +
              (i ? "Foto " + (i + 1) : "★ Portada") +
              "</p>"
            : "") +
          '<div class="grid">' +
          keys
            .split(" ")
            .map((key) => field(key, o, k + "." + i + "."))
            .join("") +
          '</div><p class="line">' +
          (i ? btn("up", "↑", "", k + "." + i) : "") +
          (i < d[k].length - 1 ? btn("down", "↓", "", k + "." + i) : "") +
          (i && k === "gallery" ? btn("cover", "Portada", "", i) : "") +
          btn("remove", "Quitar", "warn", k + "." + i) +
          "</p></div>",
      )
      .join("");
  }
  // Multinomial Naive Bayes, with a uniform class prior and Laplace smoothing.
  function suggestCategory() {
    const terms = (x) =>
      norm([x.title, x.summary, x.description].join(" ")).match(/[a-z]{4,}/g) ||
      [];
    const classes = new Map(),
      vocab = new Set();
    for (const item of all()) {
      if (
        item.id === d.id ||
        item._status === "trash" ||
        item._status === "draft"
      )
        continue;
      if (!classes.has(item.kind))
        classes.set(item.kind, { freq: new Map(), total: 0, count: 0 });
      const c = classes.get(item.kind);
      c.count++;
      for (const word of terms(item)) {
        vocab.add(word);
        c.total++;
        c.freq.set(word, (c.freq.get(word) || 0) + 1);
      }
    }
    const features = terms(d).filter((w) => vocab.has(w));
    if (features.length < 3 || classes.size < 2)
      return toast("Añade más texto para comparar con el catálogo.");
    const ranked = Array.from(classes, ([name, c]) => [
      name,
      features.reduce(
        (score, w) =>
          score + Math.log(((c.freq.get(w) || 0) + 1) / (c.total + vocab.size)),
        0,
      ),
    ]).sort((a, b) => b[1] - a[1]);
    $("#advice").textContent =
      "Sugerencia según las fichas del catálogo: " +
      ranked[0][0] +
      ". Revisa la categoría antes de elegirla.";
  }
  const stayLabels = {
    posada: "Posada",
    hotel: "Hotel",
    campo: "Finca o estancia",
    otro: "Otro",
  };
  function stayFields() {
    // Solo sugerir una clasificación al editar las fichas antiguas.
    if (!d.stayTypes) {
      const title = d.title || "";
      d.stayTypes = !d.id
        ? []
        : [
            /^(posada\b|Los Ranchos de Chano$)/i.test(title)
              ? "posada"
              : /^(finca|estancia)\b/i.test(title)
                ? "campo"
                : /^(hotel|resort)\b/i.test(title)
                  ? "hotel"
                  : "otro",
          ];
    }
    return `<fieldset class="wide"><legend>Tipo de hospedaje</legend>
      <p>Marca una o varias opciones. Para publicar, elige al menos una.</p>
      <div class="line">${Object.entries(stayLabels)
        .map(
          ([value, label]) =>
            `<label><input type="checkbox" name="stay-type" value="${value}" ${d.stayTypes.includes(value) ? "checked" : ""}>${label}</label>`,
        )
        .join("")}</div>
    </fieldset>`;
  }
  function edit() {
    let hotel = d.kind === "Hospedaje",
      tabs = [
        "Ficha",
        "Ubicación",
        "Galería",
        ...(hotel ? ["Habitaciones"] : []),
        "Servicios",
        "Fuentes",
        "SEO",
        "Vista previa",
        "Historial",
      ];
    let content = "";
    switch (tab) {
      case "Ficha":
        content =
          grid(
            "title kind " +
              (hotel ? "stayTypes " : "") +
              "subtype region town municipality summary description tags",
          ) +
          '<p><label><input type="checkbox" data-field="featured" ' +
          (d.featured ? "checked" : "") +
          "> Destacar en la portada</label></p>" +
          (partner
            ? ""
            : btn("suggest", "Sugerir categoría") +
              '<p id="advice" aria-live="polite"></p>');
        break;
      case "Ubicación":
        content = grid("address phone lat lon website email nearby");
        break;
      case "Galería":
        content =
          '<div class="drop"><label for="photos">Arrastra varias imágenes o selecciona archivos</label><input type="file" multiple accept="image/jpeg,image/png,image/webp" id="photos"><small>Hasta 100 fotos nuevas por ficha · JPG, PNG o WebP · 12 MB por archivo</small></div><p>La primera foto será la portada. Usa las flechas o arrastra para ordenar. Indica la autoría y los derechos de cada imagen antes de guardar.</p><div class="gallery">' +
          group("gallery", "album credit alt") +
          "</div>" +
          grid("video") +
          (d.original
            ? '<div class="card"><b>Imagen documental conservada</b><br><img class="documentary" src="' +
              esc(orig(d)) +
              '" alt=""><p>' +
              esc(d.credit) +
              "</p></div>"
            : "");
        break;
      case "Habitaciones":
        content =
          grid("currency") +
          "<p>Usa el mismo nombre de álbum en la habitación y sus fotos.</p>" +
          group("rooms", "name capacity price amenities album") +
          btn("room", "＋ Añadir habitación");
        break;
      case "Servicios":
        content = grid(
          (hotel
            ? "checkin checkout policies "
            : d.kind === "Gastronomía"
              ? "cuisine menu "
              : "operator transport schedule duration difficulty ") +
            "services hours access rates",
        );
        break;
      case "Fuentes":
        content =
          grid("reviewed evidence") +
          group("sources", "label url") +
          btn("source", "＋ Añadir fuente");
        break;
      case "SEO":
        content =
          grid("seo meta") +
          "<p>Identificador permanente · " +
          esc(d.id || "Se genera al guardar") +
          "</p>";
        break;
      case "Historial":
        content =
          history
            .map(
              (h, i) =>
                '<div class="line revision">' +
                btn("restore", "Cargar v" + h.rev, "", i) +
                " " +
                esc(h.stamp) +
                " · " +
                esc(statuses[h.mode]) +
                "</div>",
            )
            .join("") || "Sin ediciones guardadas.";
        break;
      case "Vista previa":
        content =
          '<div class="preview"><span class="eyebrow">' +
          esc(
            [
              d.kind,
              ...(hotel ? d.stayTypes || [] : []).map((k) => stayLabels[k]),
              d.region,
            ].join(" · "),
          ) +
          "</span><h1>" +
          esc(d.title) +
          "</h1><p>" +
          esc(d.summary) +
          "</p>" +
          (pic(d) ? '<img src="' + esc(pic(d)) + '" alt="">' : "") +
          "<p>" +
          esc(d.description) +
          '</p><div class="gallery">' +
          d.gallery
            .map(
              (x) =>
                '<div class="card"><img src="' +
                esc(photo(d, x)) +
                '" alt=""><small>' +
                esc(x.album + " · " + x.credit) +
                "</small></div>",
            )
            .join("") +
          "</div>" +
          d.rooms
            .map(
              (x) =>
                "<p>" +
                esc(
                  [
                    x.name,
                    x.capacity + " personas",
                    x.price,
                    d.currency,
                    x.amenities,
                  ].join(" · "),
                ) +
                "</p>",
            )
            .join("") +
          ["services", "access", "hours", "rates", "policies", "evidence"]
            .map((k) =>
              d[k]
                ? "<p><b>" + fields[k] + "</b><br>" + esc(d[k]) + "</p>"
                : "",
            )
            .join("") +
          "</div>";
    }
    frame(
      '<div class="bar">' +
        btn("back", "← Volver") +
        '<span class="badge">' +
        esc(d.id ? status(d) : "Nueva ficha") +
        '</span></div><h1 class="edit-title">' +
        esc(d.title || "Nueva ficha") +
        '</h1><div class="line tabs" role="group" aria-label="Secciones de la ficha">' +
        tabs.map((n) => btn("tab", n, n === tab ? "on" : "", n)).join("") +
        '</div><section class="panel"><h2>' +
        tab +
        "</h2>" +
        (tab === "Ficha"
          ? '<p class="sub">Para publicar, añade la descripción completa y al menos una fuente con enlace HTTPS.</p>'
          : "") +
        content +
        '</section><div class="line foot">' +
        btn("draft", "Guardar borrador") +
        (owner
          ? btn("live", demo ? "Publicar en prueba" : "Publicar", "primary") +
            (d.id && d._status !== "trash"
              ? btn("trash", "A papelera", "warn")
              : "")
          : "") +
        '<small id="dirty" role="status">' +
        (changed ? "Sin guardar" : "") +
        "</small></div>",
    );
  }
  async function photos(files) {
    if (busy) return;
    busy = true;
    try {
      if (files.length + d.gallery.length > 100)
        throw Error("Máximo 100 imágenes");
      for (let f of files) {
        if (
          f.size > 12e6 ||
          !["image/jpeg", "image/png", "image/webp"].includes(f.type)
        )
          throw Error("Archivo incompatible: " + f.name);
        let im = await createImageBitmap(f);
        let c = document.createElement("canvas"),
          scale = Math.min(1, 1800 / Math.max(im.width, im.height));
        c.width = Math.max(1, Math.round(im.width * scale));
        c.height = Math.max(1, Math.round(im.height * scale));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        im.close();
        let data = c.toDataURL("image/webp", 0.84);
        if (!data.startsWith("data:image/webp;") || data.length > 3900000)
          throw Error("No se pudo convertir " + f.name);
        d.gallery.push({ data, album: "General", credit: "", alt: "" });
        changed = true;
      }
    } catch (e) {
      toast(e.message);
    } finally {
      busy = false;
      edit();
    }
  }
  function mark() {
    changed = true;
    $("#dirty").textContent = "Sin guardar";
  }
  function guide(section, field, message) {
    tab = section;
    edit();
    const target =
      field === "stayTypes"
        ? $('[name="stay-type"]')
        : field
          ? $('[data-field="' + field + '"]')
          : $('[data-a="source"]');
    if (target) {
      if (field) target.setAttribute("aria-invalid", "true");
      target.scrollIntoView({ block: "center" });
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
    toast(message);
  }
  async function save(status) {
    const missing = ["title", "kind", "region"].find((k) => !d[k]?.trim());
    if (missing)
      return guide(
        "Ficha",
        missing,
        "Completa el campo «" + fields[missing] + "».",
      );
    if (status === "live" && d.kind === "Hospedaje" && !d.stayTypes?.length)
      return guide(
        "Ficha",
        "stayTypes",
        "Selecciona al menos un tipo de hospedaje.",
      );
    if (status === "live" && !d.description?.trim())
      return guide(
        "Ficha",
        "description",
        "Añade la descripción completa antes de publicar.",
      );
    if (status === "live" && !d.sources.length)
      return guide(
        "Fuentes",
        null,
        "Añade al menos una fuente con enlace HTTPS.",
      );
    if (
      d.sources.some((x) => !x.url.startsWith("https://")) ||
      ["website", "video"].some((k) => d[k] && !d[k].startsWith("https://"))
    )
      throw Error("Usa enlaces HTTPS.");
    if (
      d.rooms.some(
        (x) =>
          !x.name ||
          !/^\d+$/.test(x.capacity) ||
          +x.capacity < 1 ||
          (x.price && !/^\d{1,7}([.,]\d{1,2})?$/.test(x.price.trim())),
      )
    )
      throw Error(
        "Revisa el nombre, la capacidad y la tarifa. Usa hasta 7 cifras y 2 decimales, sin separador de miles.",
      );
    for (const room of d.rooms)
      room.price = (room.price || "").trim().replace(",", ".");
    const incomplete = d.gallery.findIndex(
      (x) => !x.alt.trim() || !x.credit.trim(),
    );
    if (incomplete !== -1)
      return guide(
        "Galería",
        "gallery." +
          incomplete +
          (d.gallery[incomplete].credit.trim() ? ".alt" : ".credit"),
        "Completa los créditos y la descripción de la foto " +
          (incomplete + 1) +
          ".",
      );
    if (status === "trash" && !confirm("¿Mover esta ficha a la papelera?"))
      return;
    if (!d.id) {
      let slug = norm(d.title)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 120);
      if (!slug || slug in items) throw Error("Nombre duplicado o inválido");
      d.id = slug;
    }
    if (
      all().some(
        (x) =>
          x.id !== d.id &&
          norm(x.title.trim()) === norm(d.title.trim()) &&
          x.region === d.region,
      )
    )
      throw Error("Existe una ficha con ese nombre en el territorio.");
    let rev = (d._rev || 0) + 1;
    if (demo) {
      let old = (await local("get", d.id)) || [];
      if ((old[0]?._rev || 0) !== rev - 1)
        throw Error("Recarga para ver la última edición.");
      await local(
        "put",
        d.id,
        [
          {
            ...d,
            _rev: rev,
            _status: status,
            _stamp: new Date().toLocaleString("es"),
          },
          ...old,
        ].slice(0, 12),
      );
    } else {
      let send = (action, obj) => {
        let form = new FormData();
        for (let [k, v] of Object.entries({ csrf, action, ...obj }))
          form.append(k, v);
        return api("write&slug=" + d.id, form);
      };
      for (let p of d.gallery)
        if (p.data) {
          let photo = new Blob(
            [
              Uint8Array.from(atob(p.data.split(",")[1]), (c) =>
                c.charCodeAt(0),
              ),
            ],
            { type: "image/webp" },
          );
          let r = await send("upload", { photo });
          p.key = r.key;
          delete p.data;
        }
      let r = await send("commit", {
        mode: status,
        rev: rev - 1,
        data: JSON.stringify(d),
      });
      rev = r.rev;
    }
    d._rev = rev;
    d._status = status;
    items[d.id] = structuredClone(d);
    list();
    toast(statuses[status] + " · Versión " + rev);
  }
  function download(csv) {
    let keys = ["id", ...Object.keys(fields).slice(0, 24)],
      data = csv
        ? "\ufeff" +
          [keys, ...all().map((x) => keys.map((k) => x[k] || ""))]
            .map((r) =>
              r
                .map(
                  (v) =>
                    '"' +
                    String(v)
                      .replace(/^[\s]*[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n")
        : JSON.stringify(items);
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data], { type: csv ? "text/csv" : "application/json" }),
    );
    a.download = "venezuela." + (csv ? "csv" : "json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  app.oninput = (e) => {
    let el = e.target;
    if (el.type === "search") {
      q = el.value;
      page = 0;
      rows();
    }
    if (el.name === "stay-type") {
      d.stayTypes = [...app.querySelectorAll('[name="stay-type"]:checked')].map(
        (box) => box.value,
      );
      app.querySelector('[name="stay-type"]').removeAttribute("aria-invalid");
      mark();
      return;
    }
    if (el.dataset.field) {
      el.removeAttribute("aria-invalid");
      let keys = el.dataset.field.split("."),
        last = keys.pop(),
        obj = keys.reduce((o, k) => o[k], d);
      obj[last] = el.type === "checkbox" ? el.checked : el.value;
      mark();
      if (last === "kind") edit();
    }
  };
  app.onchange = (e) => {
    let el = e.target;
    if (el.id === "photos") photos([...el.files]);
    if (el.id === "order") {
      order = el.value;
      page = 0;
      rows();
      $("#order").focus();
      return;
    }
    if (["status", "region", "kind"].includes(el.id)) {
      state = $("#status").value;
      region = $("#region").value;
      kind = $("#kind").value;
      page = 0;
      rows();
    }
  };
  app.ondragstart = (e) => {
    let p = e.target.closest("[data-pos]");
    if (p) e.dataTransfer.setData("text/plain", p.dataset.pos);
  };
  app.ondragover = (e) => e.preventDefault();
  app.ondrop = (e) => {
    e.preventDefault();
    if (tab !== "Galería" || !d || busy) return;
    if (e.dataTransfer.files.length) return photos([...e.dataTransfer.files]);
    let i = e.dataTransfer.getData("text/plain"),
      j = e.target.closest("[data-pos]")?.dataset.pos;
    if (/^\d+$/.test(i) && d.gallery[i] && j != null) {
      d.gallery.splice(+j, 0, d.gallery.splice(+i, 1)[0]);
      changed = true;
      edit();
    }
  };
  window.onbeforeunload = (e) => {
    if (changed) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  app.onclick = async (e) => {
    let b = e.target.closest("[data-a]");
    if (
      !b &&
      e.target.closest('[data-screen-link="studio"]') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.shiftKey
    ) {
      e.preventDefault();
      b = { dataset: { a: "nav", x: "Catálogo" } };
    }
    if (!b || busy) return;
    let { a, x } = b.dataset;
    if (a === "shortcut") a = "nav";
    try {
      if (a === "style") {
        asCards = x === "grid";
        rows();
        $('[data-a="style"][aria-pressed="true"]').focus({
          preventScroll: true,
        });
        return;
      }
      if (a === "clear") {
        state = q = kind = region = "";
        page = 0;
        list();
        $('[type="search"]').focus();
        return;
      }
      if (["nav", "back", "region"].includes(a)) {
        if (changed && !confirm("¿Descartar cambios sin guardar?")) return;
        if (a !== "back") {
          state = q = kind = region = "";
          mode = a === "region" ? "Catálogo" : x;
          if (a === "region") region = x;
          page = 0;
        }
        list();
        if (a === "back") window.scrollTo(0, position);
        else window.scrollTo(0, 0);
        return;
      }
      if (a === "suggest") return suggestCategory();
      if (a === "export" || a === "csv") return download(a === "csv");
      if (a === "prev" || a === "next") {
        page += a === "prev" ? -1 : 1;
        rows();
        $(".catalog").scrollIntoView({ block: "start" });
        return;
      }
      if (a === "edit" || a === "new") {
        if (a === "new" && partner) return;
        position = window.scrollY;
        busy = true;
        history =
          a === "new"
            ? []
            : demo
              ? ((await local("get", x)) || []).map((r) => ({
                  rev: r._rev,
                  stamp: r._stamp,
                  mode: r._status,
                  body: JSON.stringify(r),
                }))
              : await api("previous&slug=" + x);
        d =
          a === "new"
            ? {
                title: "",
                kind: mode === "Hospedajes" ? "Hospedaje" : "Naturaleza",
                region,
                rooms: [],
                gallery: [],
                sources: [],
                currency: "USD",
              }
            : structuredClone(items[x]);
        tab = a !== "new" && mode === "Multimedia" ? "Galería" : "Ficha";
        window.scrollTo(0, 0);
      } else if (a === "tab") tab = x;
      else if (["draft", "trash", "live"].includes(a)) {
        busy = true;
        app.inert = true;
        return await save(a);
      } else {
        changed = true;
        let [k, i] = x.split(".");
        i = +i;
        if (a === "source") d.sources.push({ label: "", url: "" });
        if (a === "room")
          d.rooms.push({
            name: "",
            capacity: "2",
            price: "",
            amenities: "",
            album: "",
          });
        if (a === "remove") d[k].splice(i, 1);
        if (a === "cover") d.gallery.unshift(d.gallery.splice(+x, 1)[0]);
        if (a === "up" || a === "down")
          d[k].splice(i + (a === "up" ? -1 : 1), 0, d[k].splice(i, 1)[0]);
        if (a === "restore") {
          d = {
            ...JSON.parse(history[x].body),
            _rev: d._rev,
            _status: d._status,
          };
          tab = "Ficha";
        }
      }
      edit();
      if (a === "tab") {
        const selected = $(".tabs .on");
        selected.focus({ preventScroll: true });
        if (selected.getBoundingClientRect().top < 0)
          selected.scrollIntoView({ block: "center" });
      }
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
      app.inert = false;
    }
  };
  function openShortcut() {
    if (partner || busy) return;
    if (location.hash === "#nueva") {
      if (d && changed && !confirm("¿Descartar cambios sin guardar?")) return;
      list();
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      $('[data-a="new"]').click();
    } else if (
      Object.hasOwn(shortcuts, location.hash) ||
      location.hash === "#catalogo"
    ) {
      const target = shortcuts[location.hash] || "Catálogo";
      if (d && changed && !confirm("¿Descartar cambios sin guardar?")) return;
      q = kind = region = state = "";
      page = 0;
      mode = target;
      list();
      window.scrollTo(0, 0);
    }
  }
  window.addEventListener("hashchange", openShortcut);
  if (
    !partner &&
    (Object.hasOwn(shortcuts, location.hash) || location.hash === "#nueva")
  )
    openShortcut();
  else list();
})().catch((e) => {
  document.getElementById("app").textContent =
    "No se pudo abrir el catálogo. " + e.message;
});
