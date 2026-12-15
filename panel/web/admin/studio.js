(async () => {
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
  function frame(content) {
    app.innerHTML =
      "<aside><b>Venezuela <i>•</i><br>en el Mapa</b><small>GESTIÓN EDITORIAL</small>" +
      nav.map((n) => btn("nav", n, n === mode ? "on" : "", n)).join("") +
      "<small>HERRAMIENTAS</small>" +
      btn("export", "Exportar JSON") +
      btn("csv", "Exportar CSV") +
      (demo
        ? ""
        : partner
          ? '<a href="/admin/?v=desk">Mis consultas</a>'
          : '<a href="/admin/">Campañas y equipo ↗</a><a href="/directorio/">Directorio ↗</a>') +
      "</aside><main>" +
      (demo
        ? '<div class="note">Prueba local · Los cambios quedan en este navegador. No se publican en el sitio.</div>'
        : "") +
      content +
      "</main>";
  }
  function list() {
    d = null;
    changed = false;
    let active = all().filter((i) => i._status !== "trash");
    frame(
      '<div class="bar"><div><div class="eyebrow">Venezuela / Contenido</div><h1>' +
        mode +
        "</h1></div>" +
        (partner ? "" : btn("new", "＋ Nueva ficha", "primary")) +
        '</div><div class="metrics">' +
        [
          ["Catálogo", active.length],
          ["Hospedajes", active.filter((i) => i.kind === "Hospedaje").length],
          [
            "Sin fotografía",
            active.filter((i) => !pic(i) || (i.mapOnly && !i.gallery.length))
              .length,
          ],
          ["Borradores", active.filter((i) => i._status === "draft").length],
        ]
          .map(
            ([n, count]) =>
              '<button class="metric" data-a="nav" data-x="' +
              n +
              '">' +
              n +
              "<b>" +
              count +
              "</b></button>",
          )
          .join("") +
        '</div><section class="panel"><div class="line"><input aria-label="Buscar" type="search" placeholder="Buscar nombre, localidad o servicio" value="' +
        esc(q) +
        '"><select aria-label="Territorio" id="region"><option value="">Todos los territorios</option>' +
        opts(unique("region"), region) +
        '</select><select aria-label="Categoría" id="kind"><option value="">Todas las categorías</option>' +
        opts(unique("kind"), kind) +
        '</select></div><div id="rows"></div></section>',
    );
    rows();
  }
  function rows() {
    let r = all()
      .filter(
        (i) =>
          (mode === "Papelera") === (i._status === "trash") &&
          (!region || i.region === region) &&
          (!kind || i.kind === kind) &&
          norm(
            [i.title, i.region, i.town, i.tags, i.services, i.kind, i.id].join(
              " ",
            ),
          ).includes(norm(q)) &&
          ({
            "Sin fotografía": !pic(i) || (i.mapOnly && !i.gallery.length),
            Hospedajes: i.kind === "Hospedaje",
            Borradores: i._status === "draft",
            Destacados: i.featured,
            Multimedia: !(!pic(i) || (i.mapOnly && !i.gallery.length)),
          }[mode] ??
            true),
      )
      .sort((a, b) => a.title.localeCompare(b.title, "es"));
    let sl = r.slice(page * 18, page * 18 + 18),
      p =
        '<div class="bar"><small>' +
        r.length +
        " fichas · Página " +
        (page + 1) +
        " de " +
        Math.max(1, Math.ceil(r.length / 18)) +
        "</small><div>" +
        (page ? btn("prev", "Anterior") : "") +
        (r.length > (page + 1) * 18 ? btn("next", "Siguiente") : "") +
        "</div></div>";
    $("#rows").innerHTML =
      "<br>" +
      p +
      (mode === "Territorios"
        ? '<div class="gallery">' +
          unique("region")
            .filter((s) => r.some((i) => i.region === s))
            .map((s) =>
              btn(
                "region",
                s + " · " + r.filter((i) => i.region === s).length,
                "card",
                s,
              ),
            )
            .join("") +
          "</div>"
        : mode === "Multimedia"
          ? '<div class="gallery">' +
            sl
              .map(
                (i) =>
                  '<div class="card"><img src="' +
                  esc(pic(i)) +
                  '" alt=""><b>' +
                  esc(i.title) +
                  "</b><p>" +
                  ((i.original ? 1 : 0) + i.gallery.length) +
                  " imágenes</p>" +
                  btn("edit", "Ver galería", "", i.id) +
                  "</div>",
              )
              .join("") +
            "</div>"
          : sl
              .map(
                (i) =>
                  '<div class="item">' +
                  (pic(i)
                    ? '<img alt="' +
                      (i.mapOnly && !i.gallery.length ? "Mapa" : "") +
                      '" src="' +
                      esc(pic(i)) +
                      '">'
                    : '<div class="empty">Sin foto</div>') +
                  "<div><b>" +
                  esc(i.title) +
                  "</b><small>" +
                  (i.mapOnly && !i.gallery.length ? "Solo mapa · " : "") +
                  esc([i.town, i.region].filter(Boolean).join(" · ")) +
                  "</small></div><span>" +
                  esc(i.kind) +
                  '</span><span><span class="badge ' +
                  (i._status || "") +
                  '">' +
                  (statuses[i._status] || "Original") +
                  "</span></span>" +
                  btn("edit", "Editar →", "", i.id) +
                  "</div>",
              )
              .join("")) +
      (!r.length ? "<p>No hay fichas con estos filtros.</p>" : "") +
      (r.length > 9 ? p : "");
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
      fields[k] +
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
      .map((k) => field(k))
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
            "title kind subtype region town municipality summary description tags",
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
          '<div class="drop"><b>Arrastra varias imágenes o selecciona archivos</b><input type="file" multiple accept="image/jpeg,image/png,image/webp" id="photos"><small>Hasta 100 fotos nuevas por ficha · JPG, PNG o WebP · 12 MB por archivo</small></div><p>La primera foto será la portada. Usa las flechas o arrastra para ordenar. Indica la autoría y los derechos de cada imagen antes de guardar.</p><div class="gallery">' +
          group("gallery", "album credit alt") +
          "</div>" +
          grid("video") +
          (d.original
            ? '<div class="card"><b>Imagen documental conservada</b><br><img style="max-width:320px" src="' +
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
                '<div class="item" style="display:flex">' +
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
          esc(d.kind + " · " + d.region) +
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
      btn("back", "← Volver") +
        "<h1>" +
        esc(d.title || "Nueva ficha") +
        '</h1><div class="line tabs">' +
        tabs.map((n) => btn("tab", n, n === tab ? "on" : "", n)).join("") +
        '</div><section class="panel"><h2>' +
        tab +
        "</h2>" +
        content +
        '</section><div class="line foot">' +
        btn("draft", "Guardar borrador") +
        (owner
          ? btn("live", demo ? "Publicar en prueba" : "Publicar", "primary") +
            (d.id && d._status !== "trash"
              ? btn("trash", "A papelera", "warn")
              : "")
          : "") +
        '<small id="dirty">' +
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
  async function save(status) {
    if (!d.title?.trim() || !d.kind || !d.region?.trim())
      throw Error("Completa nombre, categoría y territorio.");
    if (status === "live" && (!d.description?.trim() || !d.sources.length))
      throw Error("Faltan descripción o fuentes.");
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
      throw Error("Revisa el nombre, la capacidad y la tarifa. Usa hasta 7 cifras y 2 decimales, sin separador de miles.");
    for (const room of d.rooms)
      room.price = (room.price || "").trim().replace(",", ".");
    if (d.gallery.some((x) => !x.alt.trim() || !x.credit.trim()))
      throw Error("Completa créditos y descripción de las fotos.");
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
    if (el.dataset.field) {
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
    if (el.id === "region" || el.id === "kind") {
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
    if (!b || busy) return;
    let { a, x } = b.dataset;
    try {
      if (["nav", "back", "region"].includes(a)) {
        if (changed && !confirm("¿Descartar cambios sin guardar?")) return;
        if (a !== "back") {
          q = kind = region = "";
          mode = a === "region" ? "Catálogo" : x;
          if (a === "region") region = x;
          page = 0;
        }
        list();
        return;
      }
      if (a === "suggest") return suggestCategory();
      if (a === "export" || a === "csv") return download(a === "csv");
      if (a === "prev" || a === "next") {
        page += a === "prev" ? -1 : 1;
        rows();
        window.scrollTo(0, 0);
        return;
      }
      if (a === "edit" || a === "new") {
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
        tab = mode === "Multimedia" ? "Galería" : "Ficha";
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
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
      app.inert = false;
    }
  };
  list();
})().catch((e) => {
  document.getElementById("app").textContent =
    "No se pudo abrir el catálogo. " + e.message;
});
