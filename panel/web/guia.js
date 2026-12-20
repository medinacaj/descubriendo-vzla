(async () => {
  const main = document.querySelector("main");
  if (!main) return;
  const area = location.pathname.split("/")[2] || "";
  const directory = location.pathname.startsWith("/negocios/");
  const query = directory ? "directorio" : area;
  const sponsors = main.querySelector("#stay-sponsors");
  async function load(query, placement) {
    const res = await fetch(
      "/admin/?v=feed&area=" + encodeURIComponent(query),
      { credentials: "omit", cache: "no-store" },
    );
    if (!res.ok) return;
    const entries = await res.json();
    const el = (tag, text) => {
      const n = document.createElement(tag);
      if (text) n.textContent = text;
      return n;
    };
    const names = {
      nota: "Noticias",
      evento: "Calendario",
      anuncio: "Espacios patrocinados",
      ficha: "Nuevas fichas",
      actualizacion: "Actualización editorial",
    };
    const fragment = document.createDocumentFragment();
    for (const k of ["actualizacion", "ficha", "nota", "evento", "anuncio"]) {
      if (placement && k !== "anuncio") continue;
      const group = entries.filter((x) => x.kind === k);
      if (!group.length) continue;
      const section = el("section");
      section.className = "vem-stream";
      if (!placement) section.append(el("h2", names[k]));
      const grid = el("div");
      section.append(grid);
      for (const x of group) {
        const card = el("article");
        grid.append(card);
        if (x.image) {
          const img = el("img");
          img.src = "/admin/?v=photo&id=" + x.id;
          img.alt = x.title;
          img.loading = "lazy";
          card.append(img, el("small", x.credit));
        }
        const ad = k === "anuncio";
        if (placement) card.className = "lodging-promotion";
        card.append(
          el(
            "small",
            ad
              ? "PATROCINADO"
              : k === "evento"
                ? x.start + " — " + x.end
                : "Revisado el " + x.reviewed,
          ),
          el("h3", x.title),
          el("p", x.body),
        );
        if (!placement && x.area && x.area !== "directorio" && !area) {
          const place = el("a", "Ver destino");
          place.href = "/lugares/" + encodeURIComponent(x.area) + "/";
          card.append(place);
        }
        const link = el(
          "a",
          ad
            ? placement
              ? "Conocer el hospedaje ↗"
              : "Visitar negocio ↗"
            : "Consultar fuente ↗",
        );
        link.href = x.url;
        link.rel = "noopener noreferrer" + (ad ? " sponsored" : "");
        if (placement) link.target = "_blank";
        if (ad)
          link.addEventListener("click", () =>
            fetch("/admin/?v=click&id=" + x.id, {
              method: "POST",
              credentials: "omit",
              headers: { "X-Vem": "1" },
              keepalive: true,
            }).catch(() => {}),
          );
        card.append(link);
      }
      fragment.append(section);
    }
    if (placement) {
      placement.hidden = !fragment.childElementCount;
      placement.replaceChildren(fragment);
      return;
    }
    if (directory && !entries.length)
      fragment.append(
        el("p", "Todavía no hay negocios patrocinados en el directorio."),
      );
    const anchor = main.querySelector(".place-intro,.editorial-creators");
    if (anchor) anchor.after(fragment);
    else main.append(fragment);
  }
  if (sponsors)
    load("hospedajes", sponsors).catch(() => {
      sponsors.hidden = true;
    });
  await load(query);
})().catch(() => {
  const status = document.querySelector("#directory-status");
  if (status) status.textContent = "No se pudo cargar el directorio.";
});
