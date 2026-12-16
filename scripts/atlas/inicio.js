// El mapa de portada y la vista independiente comparten catálogo, motor y Mi viaje.
(() => {
  const host = document.querySelector(".atlas-home");
  if (!host || window !== window.top) return;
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
  frame.addEventListener("load", () => {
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
      const title = doc.querySelector("header .brand");
      title.className = "atlas-title";
      title.textContent = "Atlas de viaje";
      title.target = "_top";
      title.href = url.href;
      title.setAttribute("aria-label", "Abrir el Atlas de viaje en su propia página");
      title.title = title.getAttribute("aria-label");
      const mobile = frame.contentWindow.matchMedia("(max-width: 850px)");
      const modal = doc.getElementById("modal");

      const themes = doc.getElementById("themes");
      function hint() {
        themes.toggleAttribute("data-start", themes.scrollLeft > 1);
        themes.toggleAttribute("data-end", themes.scrollWidth - themes.clientWidth - themes.scrollLeft > 1);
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
        frame.style.height = mobile.matches && !expanded
          ? Math.ceil(body.getBoundingClientRect().height) + "px" : "";
      }
      new ResizeObserver(fit).observe(body);
      const changes = new MutationObserver(fit);
      changes.observe(body, { attributes: true, attributeFilter: ["class"] });
      changes.observe(modal, { attributes: true, attributeFilter: ["open"] });
      window.addEventListener("resize", fit);
      mobile.addEventListener("change", fit);
      doc.addEventListener("click", (event) => {
        if (mobile.matches && event.target.closest("#toMap,[data-locate]"))
          requestAnimationFrame(() => host.scrollIntoView({block:"start"}));
      });
      // Pasar por el mapa al desplazarse no modifica el zoom.
      doc.getElementById("chart").addEventListener("wheel", (event) => {
        if (!body.classList.contains("wide") && !event.target.closest(".popup"))
          event.stopImmediatePropagation();
      }, {capture:true, passive:true});
      fit();
      host.classList.remove("loading");
      host.classList.add("ready");
    };
    doc.head.append(sheet);
  }, { once: true });
  host.append(frame);
})();
