// El mapa de portada y la vista independiente comparten catálogo, motor y Mi viaje.
(() => {
  const host = document.querySelector(".atlas-home");
  if (!host || window !== window.top) return;
  const stayPanel = prepareStays();
  const fallback = host.querySelector(".atlas-fallback");
  const url = new URL(fallback.querySelector("a").href);
  if (url.origin !== location.origin) return;
  const frame = document.createElement("iframe");
  frame.title = "Atlas interactivo de Venezuela";
  frame.src = url.href;
  host.classList.add("loading");
  const recover = () => {
    clearTimeout(timeout);
    host.classList.remove("loading", "ready");
    frame.remove();
  };
  // Conservar enlaces alternativos si falla la carga o el servidor impide integrar el mapa.
  const timeout = setTimeout(recover, 15000);
  frame.addEventListener(
    "load",
    () => {
      const doc = frame.contentDocument;
      if (!doc?.querySelector("#themes button") || !doc.getElementById("map")) {
        recover();
        return;
      }
      const sheet = doc.createElement("link");
      sheet.rel = "stylesheet";
      sheet.href = new URL("inicio.css", url).href;
      sheet.onerror = recover;
      sheet.onload = () => {
        clearTimeout(timeout);
        const { body } = doc;
        doc.documentElement.classList.add("atlas-inline");
        const mobile = frame.contentWindow.matchMedia("(max-width: 850px)");
        const modal = doc.getElementById("modal");

        connectGuide(doc, frame, host, mobile);
        const themes = doc.getElementById("themes");
        function hint() {
          themes.toggleAttribute("data-start", themes.scrollLeft > 1);
          themes.toggleAttribute(
            "data-end",
            themes.scrollWidth - themes.clientWidth - themes.scrollLeft > 1,
          );
        }
        themes.addEventListener("scroll", hint, { passive: true });
        new ResizeObserver(hint).observe(themes);
        doc.fonts.ready.then(hint);

        // Una sola barra de desplazamiento en móvil, incluso al cambiar de ficha.
        function fit() {
          const expanded = body.classList.contains("wide") || modal.open;
          if (host.classList.contains("expanded") !== expanded) {
            // Mantener el espacio en la página mientras se consulta una ficha.
            host.style.height = expanded ? host.offsetHeight + "px" : "";
            host.classList.toggle("expanded", expanded);
          }
          frame.style.height =
            mobile.matches && !expanded
              ? Math.ceil(body.getBoundingClientRect().height) + "px"
              : "";
        }
        new ResizeObserver(fit).observe(body);
        const changes = new MutationObserver(fit);
        changes.observe(body, { attributes: true, attributeFilter: ["class"] });
        changes.observe(modal, { attributes: true, attributeFilter: ["open"] });
        window.addEventListener("resize", fit);
        mobile.addEventListener("change", fit);
        doc.addEventListener("click", (event) => {
          if (mobile.matches && event.target.closest("#toMap,[data-locate]"))
            requestAnimationFrame(() =>
              host.scrollIntoView({ block: "start" }),
            );
        });
        // Pasar por el mapa al desplazarse no modifica el zoom.
        doc.getElementById("chart").addEventListener(
          "wheel",
          (event) => {
            if (
              !body.classList.contains("wide") &&
              !event.target.closest(".popup")
            )
              event.stopImmediatePropagation();
          },
          { capture: true, passive: true },
        );
        fit();
        host.classList.remove("loading");
        host.classList.add("ready");
        if (location.hash === "#hospedajes")
          requestAnimationFrame(() =>
            document.getElementById("hospedajes")?.scrollIntoView(),
          );
      };
      doc.head.append(sheet);
    },
    { once: true },
  );
  host.append(frame);
  // Mantener la lista útil si el mapa o la red no están disponibles.
  function prepareStays() {
    const host = document.getElementById("hospedajes");
    if (!host || !host.querySelector(".stay-filters")) return;
    const get = (selector) => host.querySelector(selector);
    const region = get("#stay-region"),
      search = get("#stay-query"),
      count = get("#stay-count");
    const types = [...host.querySelectorAll(".stay-types button")],
      more = get("#stay-all"),
      reset = get("#stay-reset");
    const list = get("#stay-list"),
      simplify = (s) =>
        s
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
    let rows = [],
      type = "all",
      expanded = false;
    const limit = 3;
    function render() {
      const needle = simplify(search.value);
      const active = !!region.value || !!needle || type !== "all";
      const matches = rows.filter(
        (row) =>
          (type === "all" || row.dataset.type === type) &&
          (!region.value || row.dataset.region === region.value) &&
          (!needle ||
            simplify(
              row.querySelector("h3").textContent +
                " " +
                row.querySelector(".stay-location").textContent,
            ).includes(needle)),
      );
      const n = matches.length,
        territories = new Set(matches.map((r) => r.dataset.region)).size;
      const visible = new Set(expanded ? matches : matches.slice(0, limit));
      for (const row of rows) row.hidden = !visible.has(row);
      for (const b of types)
        b.setAttribute("aria-pressed", String(b.dataset.type === type));
      count.textContent = n
        ? `${n} ${n === 1 ? "hospedaje" : "hospedajes"} en ${territories} ${territories === 1 ? "territorio" : "territorios"}`
        : "No encontramos hospedajes con esos filtros.";
      reset.hidden = !active;
      more.hidden = n <= limit;
      more.setAttribute("aria-expanded", String(expanded));
      more.textContent = expanded ? "Mostrar menos" : `Ver los ${n} hospedajes`;
    }
    function refresh() {
      rows = [...list.querySelectorAll("li[data-stay-id]")];
      const before = region.value;
      const regions = [
        ...new Set(rows.map((r) => r.dataset.region).filter(Boolean)),
      ].sort((a, b) => a.localeCompare(b, "es"));
      region.replaceChildren(
        new Option("Todos los territorios", ""),
        ...regions.map((r) => new Option(r, r)),
      );
      if (regions.includes(before)) region.value = before;
      render();
    }
    const change = () => {
      expanded = false;
      render();
    };
    function clear(town = "") {
      search.value = "";
      type = "all";
      region.value = town;
      change();
    }
    get(".stay-filters").hidden = false;
    types.forEach(
      (b) =>
        (b.onclick = () => {
          type = b.dataset.type;
          change();
        }),
    );
    region.onchange = change;
    search.oninput = change;
    reset.onclick = () => {
      clear();
      search.focus();
    };
    more.onclick = () => {
      expanded = !expanded;
      render();
      if (!expanded) {
        get(".stay-filters").scrollIntoView({ block: "start" });
        types
          .find((b) => b.dataset.type === type)
          .focus({ preventScroll: true });
      } else
        rows
          .filter((r) => !r.hidden)
          [limit]?.querySelector("h3 a")
          .focus({ preventScroll: true });
    };
    host.addEventListener("stays-updated", refresh);
    refresh();
    return {
      has: (territory) => rows.some((r) => r.dataset.region === territory),
      show(territory) {
        clear(territory);
        host.focus({ preventScroll: true });
        host.scrollIntoView({ block: "start" });
      },
    };
  }

  // Comparar solo con localidades documentadas en el mapa, sin guardar la posición.
  function nearPlaces(cityList, places, choose) {
    const dialog = document.createElement("dialog");
    dialog.className = "near-dialog";
    dialog.setAttribute("aria-labelledby", "near-title");
    dialog.innerHTML =
      '<form method="dialog"><button aria-label="Cerrar">×</button></form><h2 id="near-title">Cerca de mí</h2><p>Usa tu ubicación una vez para buscar lugares por localidad. La guía procesa las coordenadas en este dispositivo sin almacenarlas.</p><button class="near-start">Usar mi ubicación</button><p role="status"></p><div class="near-list"></div>';
    const list = dialog.querySelector(".near-list"),
      status = dialog.querySelector('[role="status"]'),
      start = dialog.querySelector(".near-start");
    let task = 0;
    document.body.append(dialog);
    dialog.onclose = () => {
      task++;
      list.replaceChildren();
      status.textContent = "";
      start.disabled = false;
    };
    const radians = (degree) => (degree * Math.PI) / 180;
    start.onclick = () => {
      if (!navigator.geolocation) {
        status.textContent =
          "Tu navegador no ofrece ubicación. Busca un estado en el Atlas.";
        return;
      }
      const query = ++task;
      start.disabled = true;
      status.textContent = "Buscando localidades próximas…";
      const fallback = () => {
        if (query !== task) return;
        start.disabled = false;
        status.textContent =
          "No se pudo consultar tu ubicación. Puedes buscar directamente por localidad.";
      };
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (query !== task || !dialog.open) return;
          start.disabled = false;
          const distances = new Map(
            cityList.map(([lon, lat, name]) => {
              const d =
                Math.sin(radians(lat - coords.latitude) / 2) ** 2 +
                Math.cos(radians(lat)) *
                  Math.cos(radians(coords.latitude)) *
                  Math.sin(radians(lon - coords.longitude) / 2) ** 2;
              return [name, 12742 * Math.asin(Math.sqrt(Math.min(1, d)))];
            }),
          );
          const close = places
            .filter((p) => p.city && distances.get(p.city) <= 120)
            .sort((a, b) => distances.get(a.city) - distances.get(b.city))
            .slice(0, 8);
          status.textContent = close.length
            ? "Distancia aproximada en línea recta a la localidad de referencia. El lugar puede estar más lejos."
            : "No hay localidades de referencia a menos de 120 km. Prueba con el buscador.";
          list.replaceChildren();
          for (const p of close) {
            const b = document.createElement("button"),
              s = document.createElement("small");
            b.textContent = p.name;
            const km = Math.round(distances.get(p.city));
            s.textContent =
              p.city + " · " + (km < 1 ? "menos de 1" : km) + " km";
            b.append(s);
            b.onclick = () => {
              dialog.close();
              choose(p);
            };
            list.append(b);
          }
        },
        fallback,
        { timeout: 10000, maximumAge: 0, enableHighAccuracy: false },
      );
    };
    return () => dialog.showModal();
  }

  function connectGuide(doc, frame, host, mobile) {
    const get = (id) => doc.getElementById(id);
    const win = frame.contentWindow;
    const data = JSON.parse(get("content").textContent);
    const places = new Map(data.catalog.map((p) => [p.id, p]));
    const tools = doc.querySelector(".topTools"),
      lookup = doc.querySelector(".lookup");
    const header = doc.querySelector("header"),
      actions = doc.querySelector(".actions");
    const modal = get("modal"),
      themes = get("themes"),
      results = get("results");
    const trip = document.querySelector(".travel-link");
    if (!trip) return;
    const stayList = document.getElementById("stay-list");
    function syncCount() {
      trip.querySelector("b").textContent = get("totalSaved").textContent;
      if (!stayList) return;
      const ids = new Set();
      try {
        const saved = JSON.parse(
          localStorage.getItem("venezuela-en-el-mapa.guardados.v1") || "[]",
        );
        if (Array.isArray(saved))
          saved.forEach((id) => ids.add(data.aliases?.[id] || id));
      } catch {}
      for (const control of stayList.querySelectorAll(".stay-save")) {
        const row = control.closest("[data-stay-id]"),
          p = places.get(row.dataset.stayId);
        if (!p) continue;
        const saved = inSession.has(p.id) ? inSession.get(p.id) : ids.has(p.id);
        control.hidden = false;
        control.setAttribute("aria-pressed", String(saved));
        control.title = saved ? "Quitar de Mi viaje" : "Guardar en Mi viaje";
        control.setAttribute(
          "aria-label",
          control.title + " · " + row.querySelector("h3").textContent,
        );
        control.onclick = () => {
          inSession.set(p.id, !saved);
          win.toggle(p);
          syncCount();
        };
      }
    }
    const inSession = new Map();
    win.addEventListener("storage", () => {
      inSession.clear();
      syncCount();
    });
    doc.addEventListener(
      "click",
      (event) => {
        if (event.target.closest("[data-save]")) inSession.clear();
      },
      true,
    );

    syncCount();
    new MutationObserver(syncCount).observe(get("totalSaved"), {
      childList: true,
    });
    trip.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      get("trip").click();
    };
    // Usar el controlador de favoritos del Atlas sin copiar su almacenamiento.
    for (const control of document.querySelectorAll("[data-journey]")) {
      control.hidden = false;
      control.onclick = () => {
        get("trip").click();
        for (const id of control.dataset.journey.split(",")) {
          const p = places.get(id);
          if (
            p &&
            ![...modal.querySelectorAll("[data-save]")].some(
              (b) => b.dataset.save === id,
            )
          )
            win.toggle(p);
        }
      };
    }

    const make = (name, label, svg) => {
      const b = doc.createElement("button");
      b.className = "square " + name;
      b.title = label;
      b.setAttribute("aria-label", label);
      b.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        svg +
        '"/></svg>';
      return b;
    };
    const near = make("near", "Cerca de mí", "M3 11 21 3 13 21 11 13Z");
    const fold = make("fold-list", "Ocultar fichas", "M9 6l6 6-6 6");
    fold.setAttribute("aria-controls", "results");
    const setPanel = (visible) => {
      doc.body.classList.toggle("list-closed", !visible && !mobile.matches);
      fold.setAttribute("aria-expanded", String(visible));
      fold.title = visible ? "Ocultar fichas" : "Mostrar fichas";
      fold.setAttribute("aria-label", fold.title);
    };
    fold.onclick = () => setPanel(doc.body.classList.contains("list-closed"));
    tools.append(fold);
    const arrange = () => {
      get("query").placeholder = mobile.matches
        ? "Busca un lugar"
        : "Busca un destino o estado";
      setPanel(true);
      if (mobile.matches) {
        header.prepend(lookup);
        actions.prepend(near, get("surprise"));
      } else {
        tools.prepend(lookup, near);
        get("expand").before(get("surprise"));
      }
    };
    arrange();
    mobile.addEventListener("change", arrange);
    near.onclick = nearPlaces(data.cities, data.catalog, (p) => {
      setPanel(true);
      get("clear").click();
      win.setFocus(p);
      requestAnimationFrame(() =>
        (mobile.matches ? results : host).scrollIntoView({ block: "start" }),
      );
    });
    get("pins").addEventListener("click", () => setPanel(true));
    get("suggest").addEventListener("click", () => setPanel(true));
    get("query").addEventListener("input", () => setPanel(true));
    get("surprise").addEventListener("click", () => setPanel(true));
    function tint() {
      const selected = themes.querySelector('[aria-pressed="true"]');
      doc.documentElement.style.setProperty(
        "--pin",
        selected?.dataset.mode === "0"
          ? "#102746"
          : selected?.style.getPropertyValue("--tint") || "#102746",
      );
    }
    tint();
    new MutationObserver(tint).observe(themes, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });

    // Solo se comparte la URL pública de la ficha. Nunca se incluyen las coordenadas.
    function enhance() {
      const p = places.get(
        get("detail").querySelector("[data-view]")?.dataset.view,
      );
      if (!p) return;
      const article = get("detail").querySelector("article");
      if (!article || article.querySelector(".destination-links")) return;
      const bar = doc.createElement("div");
      bar.className = "destination-links";
      const weather = doc.createElement("a"),
        share = doc.createElement("button");
      const town = p.locality || p.city || p.region;
      weather.href =
        "https://www.google.com/search?q=" +
        encodeURIComponent(
          "tiempo en " +
            town +
            ", " +
            (town === p.region ? "" : p.region + ", ") +
            "Venezuela",
        );
      weather.rel = "noopener noreferrer";
      weather.target = "_blank";
      weather.textContent = "Clima en " + town + " ↗";
      const link = new URL(
        "../lugares/" + encodeURIComponent(p.id) + "/",
        doc.location.href,
      ).href;
      share.textContent = "Compartir";
      share.onclick = async () => {
        try {
          if (navigator.share) {
            await navigator.share({ title: p.name, url: link });
            return;
          }
          await navigator.clipboard.writeText(link);
          share.textContent = "Enlace copiado";
        } catch (e) {
          if (e.name === "AbortError") return;
          const field = doc.createElement("input");
          field.value = link;
          field.readOnly = true;
          field.setAttribute("aria-label", "Enlace de la ficha");
          share.replaceWith(field);
          field.select();
        }
      };
      bar.append(weather, share);
      article.append(bar);
      if (p.category !== "Hospedaje" && stayPanel?.has(p.region)) {
        const lodging = doc.createElement("button");
        lodging.className = "area-stays";
        lodging.textContent = "Hospedajes en " + p.region + " →";
        lodging.onclick = () => {
          if (doc.body.classList.contains("wide")) get("expand").click();
          window.requestAnimationFrame(() => stayPanel.show(p.region));
        };
        article.append(lodging);
      }
      const image = article.querySelector(".cover img");
      if (image)
        image.onclick = () => article.querySelector("[data-photo]")?.click();
    }
    enhance();
    new MutationObserver(enhance).observe(get("detail"), { childList: true });
    function addLinks() {
      const body = get("body"),
        type = modal.dataset.type;
      if (body.querySelector(".guide-extra")) return;
      const extra = doc.createElement("a");
      extra.className = "guide-extra";
      if (type === "trip" && get("export")) {
        extra.href = new URL(
          "../explorar/?guardados=1&plan=1",
          doc.location.href,
        );
        extra.textContent = "Organizar por días →";
      } else if (type === "detail") {
        const id = body.querySelector("[data-locate]")?.dataset.locate;
        if (
          !id ||
          !places.has(id) ||
          !document.querySelector('header a[href="/directorio/"]')
        )
          return;
        extra.href = "/directorio/?ficha=" + encodeURIComponent(id);
        extra.textContent = "Ficha y contacto en el directorio →";
      } else return;
      extra.target = "_top";
      body.querySelector(".btns")?.after(extra);
    }
    new MutationObserver(addLinks).observe(get("body"), { childList: true });
  }
})();
