// Interfaz común de las vistas privadas. Los permisos y los formularios siguen en PHP.
(() => {
  "use strict";
  const paths = {
    home: "M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z",
    map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
    book: "M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14",
    photo: "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8h.1",
    write:
      "M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M9 15l1-4L19 2l3 3-9 9z",
    layout: "M3 4h18v16H3zM3 9h18M9 9v11",
    talk: "M4 4h16a1 1 0 0 1 1 1v11H9l-6 5V5a1 1 0 0 1 1-1M7 9h10M7 12h6",
    calendar: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15l3 3 5-5",
    inbox: "M2 14 6 4h12l4 10v6H2zM2 14h6l1 3h6l1-3h6",
    users:
      "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a7 5 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6",
    campaign: "M3 9h6l11-5v15L9 14H3zM9 9v5M5 14l2 6h3l-2-6",
    clock: "M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9M12 7v5l3 2",
    out: "M10 4H4v16h6m5-13 5 5-5 5M9 12h11",
    external: "M13 4h7v7m0-7L9 15m0-10H4v15h15v-5",
    plus: "M5 12h14M12 5v14",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    right: "m9 6 6 6-6 6",
    menu: "M3 6h18M3 12h18M3 18h18",
    dollar: "M12 2v20m5-15q-1-2-5-2c-7 0-7 7 0 7s7 7 0 7q-4 0-6-3",
    pending: "M5 3h14M5 21h14M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4",
    hotel: "M3 19V5m18 14v-8H10v5M3 16h18M7 13a2 2 0 1 0 0-4 2 2 0 1 0 0 4",
    search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6",
    list: "M4 5h.5M4 12h.5M4 19h.5M9 5h11M9 12h11M9 19h11",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    check: "M4 13l5 5L20 6",
  };
  const icon = (id) =>
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
    paths[id] +
    '"/></svg>';
  const logo =
    '<span class="word"><span aria-hidden="true">V</span><b>Venezuela<small>EN EL MAPA</small></b></span>';
  const landscape =
    '<svg class="coast" viewBox="0 0 440 150" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><circle cx="321" cy="73" r="56" fill="#ffe1a6"/><circle cx="321" cy="73" r="43" fill="#ffac39"/><path d="M100 100 181 64l40 9 43-20 73 39L440 52v81H80Z" fill="#9ed8cf"/><path d="m75 118 90-44 52 21 73-16 60 18 90-24v67H64Z" fill="#44afa8"/><path d="m160 111 88-17 76 10 116-8v54H68Z" fill="#8bdfde"/><path d="M75 128q80-27 194-13-103 0-65 11t105 10q-186 6-234-8" fill="#fff7dd"/><path d="m440 60-39 16-46 32 43 13-80 29h122Z" fill="#127e74"/><path d="M440 94q-82 43-183 56h183Z" fill="#135c58"/><path d="M246 39q9-1 13 5 3-8 12-9m-41-7q5-1 9 4 3-5 8-6" fill="none" stroke="#17475a" stroke-width="2.5" stroke-linecap="round"/><path d="M0 150q56-3 105-29t63-14q40 14 94 43" fill="#ffc766"/><path d="M0 150q85-12 124-29 42-16 105 29" fill="#f78238"/></svg>';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const clean = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  let menuEvents;
  function shell(main, current, role, inbox, extra = "", logout = null) {
    const demo = role === "demo",
      owner = role === "admin",
      partner = role === "partner";
    const rail = node("aside", "rail");
    rail.id = "navigation";
    const group = (label, links) =>
      '<div class="nav-group"><small>' +
      label +
      "</small>" +
      links
        .filter(Boolean)
        .map(
          ([key, ic, name, url]) =>
            '<a href="' +
            url +
            '" data-screen-link="' +
            key +
            '">' +
            icon(ic) +
            name +
            "</a>",
        )
        .join("") +
      "</div>";
    rail.innerHTML =
      '<div class="brand">' +
      logo +
      '</div><nav aria-label="Administración">' +
      (demo
        ? ""
        : group("Espacio de trabajo", [
            !partner && ["inicio", "home", "Resumen", "/admin/"],
            [
              "studio",
              "book",
              partner ? "Mi ficha" : "Catálogo y galerías",
              "/admin/?v=studio",
            ],
            !partner && [
              "contenido",
              "write",
              "Publicaciones",
              "/admin/#contenido",
            ],
            owner && [
              "layout",
              "layout",
              "Portada y textos",
              "/admin/?v=layout",
            ],
          ])) +
      (owner || partner
        ? group("Atención", [
            [
              "desk",
              "talk",
              partner ? "Mis consultas" : "Consultas y gestores",
              "/admin/?v=desk",
            ],
            ["bookings", "calendar", "Reservas y pagos", "/admin/?v=bookings"],
            owner &&
              inbox && [
                "aportes",
                "inbox",
                "Aportes privados",
                "/admin/?v=aportes",
              ],
          ])
        : "") +
      (owner
        ? group("Administración", [
            ["comercio", "dollar", "Publicidad y pagos", "/admin/?v=comercio"],
            ["solicitudes", "campaign", "Solicitudes", "/admin/#solicitudes"],
            ["equipo", "users", "Equipo", "/admin/#equipo"],
            ["actividad", "clock", "Actividad", "/admin/#actividad"],
          ])
        : "") +
      extra +
      "</nav>" +
      '<div class="session"><small>' +
      ({
        partner: "Gestor de establecimiento",
        editor: "Edición",
        admin: "Mi cuenta",
        demo: "Demostración local",
      }[role] || "Edición") +
      "</small>" +
      (demo
        ? ""
        : '<a href="/" target="_blank" rel="noopener">' +
          icon("external") +
          "Ver la guía</a>") +
      "</div>";
    if (!logout && !demo) {
      const token =
        $("meta[name=csrf]")?.content || $("input[name=csrf]", main)?.value;
      if (token) {
        logout = node("form");
        logout.method = "post";
        logout.action = "/admin/";
        logout.innerHTML =
          '<input type="hidden" name="csrf"><input type="hidden" name="action" value="logout"><button type="submit">Salir</button>';
        $("input[name=csrf]", logout).value = token;
      }
    }
    if (logout) {
      logout.className = "signout";
      $("button", logout).insertAdjacentHTML("afterbegin", icon("out"));
      $(".session", rail).append(logout);
    }
    const top = node("header", "mobile");
    top.innerHTML =
      logo +
      '<button type="button" aria-expanded="false" aria-controls="navigation">' +
      icon("menu") +
      "Menú</button>";
    const toggle = $("button", top);
    function reveal(open) {
      rail.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (!open && rail.contains(document.activeElement)) toggle.focus();
    }
    toggle.onclick = () => reveal(!rail.classList.contains("open"));
    rail.addEventListener("click", (e) => {
      if (rail.classList.contains("open") && e.target.closest("a,button"))
        reveal(false);
    });
    const root = main.parentElement;
    menuEvents?.abort();
    menuEvents = new AbortController();
    root.addEventListener(
      "focusin",
      (e) => {
        if (
          rail.classList.contains("open") &&
          !rail.contains(e.target) &&
          e.target !== toggle
        )
          reveal(false);
      },
      { signal: menuEvents.signal },
    );
    root.onkeydown = (e) => {
      if (e.key === "Escape" && rail.classList.contains("open")) reveal(false);
    };
    const skip = node("a", "skip", "Ir al contenido");
    skip.href = "#principal";
    skip.onclick = (e) => {
      e.preventDefault();
      reveal(false);
      main.focus();
    };
    main.id = "principal";
    main.tabIndex = -1;
    main.before(skip, top, rail);
    function mark(screen) {
      for (const link of $$("[data-screen-link]", rail)) {
        if (link.dataset.screenLink === screen)
          link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    }
    mark(current);
    return mark;
  }
  window.VemUI = { shell, icon, landscape, clean };
  const sign = $(".signin");
  if (sign) {
    $("nav a", sign).innerHTML = logo;
    $("nav", sign).insertAdjacentHTML("beforeend", landscape);
    return;
  }
  const kind = $("#kind"),
    amounts = $("#amounts");
  if (kind && amounts) {
    const update = () => (amounts.hidden = kind.value !== "anuncio");
    kind.addEventListener("change", update);
    update();
  }
  const main = $("main[data-office]");
  if (!main) return;
  const { office: role, screen } = main.dataset;
  const owner = role === "admin";
  const head = $("h1", main);
  const title = head.textContent;
  const home = title === "Panel de la guía" && screen !== "editar";
  const menu = $(":scope > nav:has(a[href='/admin/?v=studio'])", main);
  const quit = $("button[value=logout]", main)?.form;
  const mark = shell(
    main,
    home ? "inicio" : screen === "editar" ? "contenido" : screen,
    role,
    main.hasAttribute("data-inbox"),
    "",
    quit,
  );
  $("nav:first-child", main)?.remove();
  if (menu) menu.remove();
  if (["bookings", "desk"].includes(screen)) $("nav", main)?.remove();
  const header = node("header", "page-head");
  head.before(header);
  const label = node("div", "eyebrow", "Venezuela en el Mapa");
  header.append(label, head);
  if (screen === "editar" && kind) {
    const showHeading = () =>
      (head.textContent =
        kind.value === "anuncio" ? "Campañas" : "Publicaciones");
    kind.addEventListener("change", showHeading);
    showHeading();
  }
  // Solo filtra los registros ya visibles para la cuenta en esta página.
  function filterRows(box, rows, placeholder, getStatus, empty) {
    if (!rows.length) {
      if (empty) box.append(node("p", "blank", empty));
      return;
    }
    const bar = node("div", "filters");
    const input = node("input");
    input.type = "search";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);
    const select = node("select");
    select.setAttribute("aria-label", "Filtrar por estado");
    const stats = rows.map((r) => getStatus?.(r) || "");
    const index = rows.map((r) => clean(r.textContent));
    select.add(new Option("Todos los estados", ""));
    for (const s of new Set(stats.filter(Boolean)))
      select.add(new Option(s, s));
    const count = node("small");
    count.setAttribute("role", "status");
    const clear = node("button", "text-btn", "Limpiar");
    clear.type = "button";
    bar.append(input);
    if (select.length > 1) bar.append(select);
    bar.append(count, clear);
    rows[0].before(bar);
    function update() {
      const term = clean(input.value);
      let n = 0;
      rows.forEach((r, i) => {
        r.hidden =
          !index[i].includes(term) ||
          (select.value && select.value !== stats[i]);
        if (!r.hidden) n++;
      });
      count.textContent = n ? n + " de " + rows.length : "Sin resultados";
      clear.hidden = !input.value && !select.value;
    }
    clear.onclick = () => {
      input.value = select.value = "";
      update();
      input.focus();
    };
    input.oninput = select.onchange = update;
    update();
  }
  if (home) {
    const metrics = $(":scope > .grid", main);
    const intro = metrics?.nextElementSibling;
    const publications = $(":scope > section:has(h2)", main);
    const leads = $("#solicitudes"),
      team = $("#equipo");
    const activity = team?.nextElementSibling;
    const saved = $(":scope > section:not(:has(h2))", main);
    if (saved) saved.setAttribute("role", "status");
    const summary = node("div", "summary");
    const banner = node("section", "banner");
    banner.innerHTML =
      landscape +
      '<div><h2>Explora el catálogo</h2><p>Revisa lugares, completa galerías y organiza los hospedajes.</p><div class="line"><a class="primary btn" href="/admin/?v=studio#nueva">' +
      icon("plus") +
      'Nueva ficha</a><a class="btn" href="/admin/?v=studio#catalogo">Abrir catálogo ' +
      icon("arrow") +
      "</a></div></div>";
    summary.append(banner);
    if (metrics) {
      metrics.className = "metrics";
      $$("section", metrics).forEach((m, i) => {
        m.className = "metric";
        if (i === 0) {
          const target = node("a");
          target.href = "#solicitudes";
          target.append(...m.childNodes);
          m.append(target);
        }
        m.insertAdjacentHTML(
          "afterbegin",
          icon(["inbox", "campaign", "dollar", "pending"][i]),
        );
      });
      intro.className = "annotation";
      summary.append(metrics, intro);
    }
    const cols = node("div", "work-grid");
    const quick = node("section", "quick");
    quick.innerHTML =
      "<h2>Accesos rápidos</h2>" +
      [
        ["hotel", "Hospedajes", "/admin/?v=studio#hospedajes"],
        ["photo", "Fichas sin foto", "/admin/?v=studio#sin-foto"],
        ["write", "Borradores de fichas", "/admin/?v=studio#borradores"],
        owner && ["campaign", "Crear campaña", "/admin/?v=editar&ad=1"],
      ]
        .filter(Boolean)
        .map(
          ([ic, name, url]) =>
            '<a href="' + url + '">' + icon(ic) + name + icon("right") + "</a>",
        )
        .join("");
    const latest = node("section", "recent");
    latest.innerHTML =
      '<div class="bar"><h2>Últimas publicaciones</h2><a href="#contenido">Ver todas</a></div>';
    const entries = $$("article", publications);
    for (const a of entries) {
      const tag = node("span", "badge", a.dataset.status);
      tag.dataset.status = a.dataset.status;
      const title = $("b", a);
      const info = title.nextSibling;
      if (info.nodeType === Node.TEXT_NODE)
        info.textContent = info.textContent.replace(
          " · " + a.dataset.status + " · ",
          " · ",
        );
      a.prepend(tag);
    }
    for (const a of entries.slice(0, 3)) latest.append(a.cloneNode(true));
    if (!entries.length) {
      latest.classList.add("empty-feed");
      latest.innerHTML =
        icon("write") +
        (owner ? "<h2>Contenido y campañas</h2>" : "<h2>Publicaciones</h2>") +
        '<p>Prepara una noticia, un evento o una actualización de una ficha. Puedes guardarla como borrador.</p><a class="btn" href="/admin/?v=editar">' +
        icon("write") +
        "Crear contenido</a>";
    }
    cols.append(latest, quick);
    summary.append(cols);
    if (activity) {
      const log = node("section", "log");
      log.innerHTML =
        '<div class="bar"><h2>Actividad reciente</h2><a href="#actividad">Ver historial</a></div>';
      for (const p of $$("p", activity).slice(0, 3))
        log.append(p.cloneNode(true));
      if (!$("p", log))
        log.append(node("p", "sub", "Todavía no hay movimientos."));
      summary.append(log);
      activity.id = "actividad";
      activity.className = "log";
      filterRows(
        activity,
        $$("p", activity),
        "Buscar en la actividad",
        null,
        "Todavía no hay movimientos.",
      );
    }
    header.after(summary);
    publications.id = "contenido";
    if (!owner) $("h2", publications).textContent = "Contenido";
    const actions = node("div", "line");
    actions.innerHTML =
      '<a class="btn primary" href="/admin/?v=editar">' +
      icon("plus") +
      "Crear contenido</a>" +
      (owner
        ? '<a class="btn" href="/admin/?v=editar&ad=1">Crear campaña</a>'
        : "");
    $("h2", publications).after(actions);
    filterRows(
      publications,
      entries,
      "Buscar por título o destino",
      (a) => a.dataset.status,
    );
    if (leads)
      filterRows(
        leads,
        $$("form", leads),
        "Buscar negocio o zona",
        (r) => $("select", r)?.selectedOptions[0]?.textContent,
        "No hay solicitudes comerciales.",
      );
    const pages = {
      inicio: summary,
      contenido: publications,
      solicitudes: leads,
      equipo: team,
      actividad: activity,
    };
    const names = {
      inicio: title,
      contenido: "Publicaciones",
      solicitudes: "Solicitudes",
      equipo: "Equipo",
      actividad: "Actividad",
    };
    const password = $(":scope > details", main);
    function route() {
      const hash = location.hash.slice(1);
      const key = Object.hasOwn(pages, hash) && pages[hash] ? hash : "inicio";
      for (const [k, box] of Object.entries(pages))
        if (box) box.hidden = k !== key;
      if (password) password.hidden = key !== "inicio";
      if (saved) saved.hidden = key !== "inicio";
      head.textContent = names[key];
      mark(key);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", () => {
      route();
      main.focus({ preventScroll: true });
    });
    route();
  } else if (screen === "desk") {
    const cases = $$(":scope > section", main);
    for (const item of cases)
      $("select", item)?.setAttribute("aria-label", "Estado de la consulta");
    filterRows(
      main,
      cases,
      "Buscar en la bandeja",
      (r) => $("select", r)?.selectedOptions[0]?.textContent,
      "La bandeja está vacía.",
    );
  } else if (screen === "layout") {
    const nav = $("nav", main);
    $("a[href='/admin/']", main)?.remove();
    const options = $$("a", nav);
    const picker = node("select");
    const label = node("label", "picker", "Sección que quieres editar");
    for (const link of options)
      picker.add(
        new Option(
          link.textContent,
          link.getAttribute("href"),
          false,
          link.textContent === $("h2", main).textContent,
        ),
      );
    picker.onchange = () => {
      const target = picker.value;
      picker.selectedIndex = options.findIndex(
        (link) => link.textContent === $("h2", main).textContent,
      );
      location.assign(target);
    };
    label.append(picker);
    nav.replaceWith(label);
  } else if (screen === "bookings") {
    const units = $("form:has([name=slug])", main);
    if (units) units.className = "property";
    const headings = $$(":scope > h2", main);
    if (headings.length === 3) {
      const [, calendar, transactions] = headings;
      calendar.id = "calendario";
      transactions.id = "movimientos";
      const jumps = node("nav", "jump");
      jumps.setAttribute("aria-label", "Gestión del hospedaje");
      jumps.innerHTML =
        '<a href="#calendario">Ocupación</a><a href="#movimientos">Reservas y movimientos</a>';
      headings[0].after(jumps);
      filterRows(
        main,
        $$(":scope > section", main),
        "Buscar reserva",
        (r) => $("h2", r)?.textContent.split(" · ").at(-1),
        "Sin reservas para este hospedaje.",
      );
    }
  } else if (screen === "aportes") {
    filterRows(
      main,
      $$(":scope > section:has(h2)", main),
      "Buscar aportes en esta página",
    );
  }
  if (["editar", "layout"].includes(screen)) {
    const form = $("form:has(textarea)", main);
    if (form) {
      let dirty = false;
      form.addEventListener("input", () => (dirty = true));
      form.addEventListener("submit", () => (dirty = false));
      window.addEventListener("beforeunload", (e) => {
        if (dirty) {
          e.preventDefault();
          e.returnValue = "";
        }
      });
    }
  }
})();
