import contactSettings from "../content/contribution-channel.json" with { type: "json" };
import { contributionChannel } from "./contribution-page.mjs";
import { isPublicPath } from "./pages-inventory.mjs";
import { hostingTarget } from "./hosting.mjs";
import { artifactPrefix, docsPrefix } from "./pages-paths.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium, firefox, webkit, expect } from "@playwright/test";
const channel = contributionChannel(contactSettings);
const hosting = process.env.HOSTING_TEST_URL;
const staged = process.env.PAGES_TEST_ARTIFACT === "1";
const prefix = hosting ? hostingTarget(hosting).prefix : staged ? artifactPrefix(process.env.GITHUB_REPOSITORY) : docsPrefix;
const contentRoot = hosting ? "work/hosting/" : staged ? "work/pages/" : "docs/";
const allPlaces = JSON.parse(await readFile("content/places.json", "utf8"));
const newsCount=JSON.parse(await readFile("content/editorial-highlights.json","utf8")).news.length;
const stateCount = new Set(allPlaces.map(p => p.region)).size;
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://local").pathname;
    if (!path.startsWith(prefix) || path.includes("..")) { res.writeHead(404); res.end(); return; }
    let name = path.slice(prefix.length);
    if (!name || name.endsWith("/")) name += "index.html";
    if (!isPublicPath(name)) {
      res.writeHead(404); res.end(); return;
    }
    const bytes = await readFile(contentRoot + name);
    res.setHeader("Content-Type", name.endsWith(".webp") ? "image/webp" : name.endsWith(".svg") ? "image/svg+xml" : name.endsWith(".css") ? "text/css; charset=utf-8" : name.endsWith(".js") ? "text/javascript" : name.endsWith(".webmanifest") ? "application/manifest+json" : name.endsWith(".xml") ? "application/xml" : "text/html; charset=utf-8");
    res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = "http://127.0.0.1:" + server.address().port + prefix;
const { access } = await import("node:fs/promises");
let executablePath = process.env.CHROMIUM_PATH;
if (!executablePath) {
  try { await access("/usr/bin/chromium"); executablePath = "/usr/bin/chromium"; } catch {}
}
const engineName=process.env.BROWSER_ENGINE||"chromium";
if(!["chromium","firefox","webkit"].includes(engineName))throw Error("Motor no admitido");
const engine={chromium,firefox,webkit}[engineName];
const browser=await engine.launch({
  ...(engineName==="chromium"&&executablePath ? { executablePath } : {}),
  ...(engineName==="chromium" ? {args:["--no-sandbox"]} : {}),
});
try {
  // La vista geográfica usa las mismas fichas y favoritos que la guía.
  for (const width of [390, 1280]) {
    const atlas = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
    try {
      await atlas.goto(origin);
      const home = atlas.frameLocator(".atlas-home iframe");
      await expect(home.locator("#count")).toHaveText(allPlaces.length + " lugares en " + stateCount + " territorios");
      await expect(home.locator("#map")).toBeInViewport({ratio:0.5});
      await expect(home.locator("#pins button").first()).toBeVisible();
      await expect(home.locator("#themes button")).toHaveCount(10);
      for (const name of ["Montañas", "Playas"]) {
        const filter = home.getByRole("button", {name,exact:true});
        await filter.click();
        await expect(filter).toHaveAttribute("aria-pressed","true");
        await expect(home.locator("#count")).not.toContainText(allPlaces.length + " lugares");
        await expect(home.locator("#title")).toContainText(name);
        await expect(atlas).toHaveURL(origin);
      }
      await home.locator("#detail [data-view]").click();
      await expect(home.locator("dialog[open]")).toBeInViewport({ratio:0.9});
      await home.locator("#close").click();
      await home.locator("#expand").click();
      await expect(atlas.locator(".atlas-home")).toHaveClass(/expanded/);
      await home.locator("#expand").click();
      await expect(atlas.locator(".atlas-home")).not.toHaveClass(/expanded/);
      await expect(home.locator("#title")).toContainText("Playas");
      await home.locator(".near").click();
      await expect(atlas.locator(".near-dialog")).toBeVisible();
      await atlas.locator(".near-dialog form button").click();
      if (width > 850) {
        await home.locator(".fold-list").click();
        await expect(home.locator("#results")).toBeHidden();
        await home.locator(".fold-list").click();
        await expect(home.locator("#results")).toBeVisible();
      }
      await atlas.locator('footer a[href$="/atlas/"]').click();
      await expect(atlas).toHaveURL(origin + "atlas/");
      await expect(atlas.locator("#count")).toHaveText(allPlaces.length + " lugares en " + stateCount + " territorios");
      await expect.poll(() => atlas.locator(".cover img").evaluate(im => im.naturalWidth > 0)).toBe(true);
      await atlas.locator("#layers").click();
      await expect(atlas.locator("[data-style]")).toHaveText(["Relieve","Vista natural"]);
      await atlas.locator("#layers").click();
      await atlas.locator("#round").click();
      await atlas.locator("#openCountry").click();
      await atlas.locator("#photos").click();
      const photos = allPlaces.filter(p => p.photos.some(i => i.kind === "photograph")).length;
      await expect(atlas.locator("#count")).toContainText(photos + " lugares");
      await atlas.locator("#detail [data-save]").click();
      await atlas.reload();
      await expect(atlas.locator("#totalSaved")).toHaveText("1");
      await atlas.locator("#query").fill("Canaima");
      await expect(atlas.locator("#suggest")).toContainText("Parque Nacional Canaima");
    } finally {
      await atlas.close();
    }
  }
  const tripPage = await browser.newPage({viewport:{width:390,height:820},reducedMotion:"reduce"});
  try {
    await tripPage.goto(origin);
    const home = tripPage.frameLocator(".atlas-home iframe");
    await expect(home.locator(".destination-links a")).toHaveAttribute("href",/^https:\/\/www\.google\.com\/search\?q=/);
    await expect(tripPage.locator(".journey, .ideas, [data-journey], .stay-foot a")).toHaveCount(0);
    await expect(tripPage.locator('header a[href="#agenda"]')).toHaveText("Calendario");
    await expect(tripPage.locator('footer a.site-author')).toHaveAttribute("href","https://www.linkedin.com/in/medinacaj/");
    for(let i=0;i<3;i++) await tripPage.locator(".stay-save").nth(i).click();
    await expect(tripPage.locator(".travel-link b")).toHaveText("3");
    await tripPage.locator(".travel-link").click();
    await expect(home.locator("#modal .tripRow")).toHaveCount(3);
    await expect(home.locator(".guide-extra")).toHaveAttribute("href",origin+"explorar/?guardados=1&plan=1");
    await home.locator("#close").click();
    await tripPage.reload();
    await expect(tripPage.locator(".travel-link b")).toHaveText("3");
    await tripPage.locator(".travel-link").click();
    await expect(home.locator("#modal .tripRow")).toHaveCount(3);
    await home.locator("#close").click();
    const stays=tripPage.locator("#hospedajes");
    await expect(tripPage.locator(".atlas-home + #hospedajes")).toHaveCount(1);
    await expect(tripPage.locator('header nav a[href="#hospedajes"]')).toHaveText("Hospedajes");
    await expect(stays.locator("li:visible")).toHaveCount(3);
    await expect(stays.locator("li img[alt]")).toHaveCount(allPlaces.filter(p=>p.category==="Hospedaje" && p.photos.some(m=>m.kind==="photograph")).length);
    await expect(stays.locator("#stay-sponsors")).toBeHidden();
    await expect(stays.locator(".stay-owner")).toHaveAttribute("href",hosting?prefix+"contribuir/":"https://descubriendovenezuela.pulsove.site/admin/?v=anunciar&espacio=hospedajes");
    await home.locator(".area-stays").click();
    await expect(stays.locator("#stay-region")).toHaveValue("Falcón");
    await expect(stays.locator("li:visible")).toHaveCount(2);
    await stays.locator("#stay-reset").click();
    await stays.locator("button[data-type=posada]").click();
    await stays.locator("#stay-query").fill("choroni");
    await expect(stays.locator("li:visible h3")).toHaveText("Los Ranchos de Chano");
    await stays.locator("button[data-type=hotel]").click();
    await expect(stays.locator("#stay-count")).toContainText("No encontramos");
    await stays.locator("#stay-reset").click();
    await stays.locator("button[data-type=campo]").click();
    await expect(stays.locator("li:visible")).toHaveCount(2);
    await stays.locator("#stay-reset").click();
    await stays.locator("#stay-all").click();
    const favorite=stays.locator(".stay-save").nth(3);
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed","true");
    await expect(tripPage.locator(".travel-link b")).toHaveText("4");
    await favorite.click();
    await expect(tripPage.locator(".travel-link b")).toHaveText("3");
    await expect(tripPage.locator(".stays li:visible")).toHaveCount(allPlaces.filter(p=>p.category==="Hospedaje").length);
    await tripPage.locator("#stay-region").selectOption("Falcón");
    await expect(tripPage.locator(".stays li:visible:not([data-region='Falcón'])")).toHaveCount(0);
    await expect(tripPage.locator(".stays li:visible").first()).toBeVisible();
  } finally { await tripPage.close(); }
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto(origin);
    await expect(page.locator('link[href$="layout-balance.css"]')).toHaveCount(1);
    await expect(page.locator('link[href$="base.css"]')).toHaveCount(1);
    await expect(page.locator('link[href$="cinematic-hero.css"]')).toHaveCount(0);
    // Titles must remain readable, images cannot sit behind text, and licenses cannot clip.
    const cardProblems = await page.locator('.editor-picks .place-card').evaluateAll(cards => cards.flatMap(card => {
      const image = card.querySelector('.card-photo'), body = card.querySelector('.card-body');
      const title = card.querySelector('h3'), credit = card.querySelector('.card-credit');
      return [
        image && body && image.getBoundingClientRect().bottom > body.getBoundingClientRect().top + 1 ? 'overlap' : '',
        title && title.scrollHeight > title.clientHeight + 1 ? 'clipped title' : '',
        credit && credit.scrollHeight > credit.clientHeight + 1 ? 'clipped license' : '',
      ].filter(Boolean);
    }));
    expect(cardProblems).toEqual([]);
    for (const selector of ['.editor-picks .place-card']) {
      const heights = await page.locator(selector).evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
      expect(Math.max(...heights)-Math.min(...heights), 'Alturas uniformes: '+selector+' a '+width+'px').toBeLessThan(2);
    }
    await expect(page.locator("body")).toHaveCSS("background-color","rgb(255, 248, 241)");
    await expect(page.locator(".editor-picks .section-head h2")).toHaveCSS("color","rgb(16, 39, 70)");
    await expect(page.locator('.cinematic-hero,.experience-shortcuts,.territory-map-promo,header a[href$="/mapa/"]')).toHaveCount(0);
    await expect(page.locator("#agenda .fiestas a[data-start] > svg")).toHaveCount(4);
    const dates=await page.locator(".fiestas a").evaluateAll(rows=>rows.map(row=>row.dataset.start));
    expect(dates).toEqual([...dates].sort());
    const widths=await page.evaluate(()=>[".editor-picks .place-card",".editorial-news__card"].map(selector=>document.querySelector(selector).getBoundingClientRect().width));
    expect(Math.abs(widths[0]-widths[1])).toBeLessThan(2);
    await expect(page.locator("main#contenido > .atlas-home:first-child iframe")).toHaveCount(1);
    await expect(page.frameLocator(".atlas-home iframe").locator("#themes")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Noticias de nuestra Venezuela." })).toBeVisible();
    await expect(page.locator(".editorial-news__card:not(.editorial-carousel__clone)")).toHaveCount(newsCount);
    await expect(page.locator(".editorial-creators__card:not(.editorial-carousel__clone)")).toHaveCount(12);
    await expect(page.locator(".editorial-news__card.editorial-carousel__clone")).toHaveCount(newsCount);
    await expect(page.locator(".editorial-creators__card.editorial-carousel__clone")).toHaveCount(12);
    await expect(page.locator(".editorial-news__card.editorial-carousel__clone").first()).toHaveAttribute("aria-hidden","true");
    await expect(page.locator(".editorial-news__card:not(.editorial-carousel__clone) .editorial-news__art img")).toHaveCount(newsCount);
    await expect(page.locator(".editorial-creators__card:not(.editorial-carousel__clone) .editorial-creators__portrait img")).toHaveCount(12);
    if (width === 390 || width === 1440) {
      for (const selector of [".editorial-news__card:not(.editorial-carousel__clone) .editorial-news__art img", ".editorial-creators__card:not(.editorial-carousel__clone) .editorial-creators__portrait img"]) {
        const img = page.locator(selector).first();
        await expect(img).toHaveAttribute("srcset", /-480\.webp 1x, .*?-800\.webp 2x, .*?\.webp 3x$/);
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true);
      }
    }
    await expect(page.locator('link[href$="editorial-highlights.css"]')).toHaveCount(1);
    await expect(page.locator(".editorial-news__grid")).toHaveCSS("scroll-snap-type","none");
    await expect(page.locator(".editorial-news__grid")).toHaveCSS("display","flex");
    await expect(page.locator(".editorial-creators__track")).toHaveCSS("display","flex");
    await expect(page.locator(".editorial-creators__track")).toHaveCSS("scroll-snap-type","none");
    await expect(page.locator(".editorial-image__tag")).toHaveCount(0);
    await expect(page.locator(".editorial-news__card:not(.editorial-carousel__clone) .editorial-news__body h3 a")).toHaveCount(newsCount);
    await expect(page.locator(".editorial-news__body>a")).toHaveCount(0);
    const newsTrack=page.locator("[data-news-track]");
    await newsTrack.hover(); // Pausar desplazamiento autónomo para medir el layout.
    await expect(newsTrack).toHaveCSS("scroll-behavior","auto");
    const pauseNews=page.getByRole("button",{name:"Pausar noticias"});
    await expect(pauseNews).toHaveAttribute("aria-pressed","false");
    await pauseNews.click();
    await expect(page.getByRole("button",{name:"Reanudar noticias"})).toHaveAttribute("aria-pressed","true");
    await page.getByRole("button",{name:"Reanudar noticias"}).click();
    await expect(page.getByRole("button",{name:"Pausar noticias"})).toHaveAttribute("aria-pressed","false");
    const newsNext=page.getByRole("button", {name:"Siguientes noticias"});
    const newsMetrics=await newsTrack.evaluate(el=>({
      width:el.clientWidth,scrollWidth:el.scrollWidth,scrollLeft:el.scrollLeft,
      columns:getComputedStyle(el).gridTemplateColumns,
      autoColumns:getComputedStyle(el).gridAutoColumns,
      cards:[...el.children].map(child=>Math.round(child.getBoundingClientRect().width))
    }));
    if (newsMetrics.scrollWidth <= newsMetrics.width + 3)
      throw Error("Noticias sin espacio desplazable o desplazadas a " + width + "px: " + JSON.stringify(newsMetrics));
    await expect(newsNext).toBeEnabled();
    await newsNext.click();
    await expect.poll(()=>newsTrack.evaluate(el=>el.scrollLeft)).toBeGreaterThan(5);
    await page.getByRole("button",{name:"Pausar creadores"}).click();
    await expect(page.getByRole("button",{name:"Reanudar creadores"})).toHaveAttribute("aria-pressed","true");
    await page.getByRole("button",{name:"Reanudar creadores"}).click();
    const creatorNext=page.getByRole("button", {name:"Siguientes creadores"});
    const creatorTrack=page.locator("[data-creators-track]");
    await creatorTrack.hover();
    await expect(creatorTrack).toHaveCSS("scroll-behavior","auto");
    await expect(page.locator(".place-card .card-bottom").first()).toBeHidden();
    await expect(page.locator(".place-card .card-meta b").first()).toBeHidden();
    await expect(page.locator(".editorial-creators__card:not(.editorial-carousel__clone) .editorial-creators__body h3 a")).toHaveCount(12);
    await expect(page.locator(".editorial-creators__body>a")).toHaveCount(0);
    const creatorGeometry=await creatorTrack.evaluate(track=>{
      const box=track.getBoundingClientRect();
      return {
        overflows: track.scrollWidth > track.clientWidth + 3,
        allCardsVisible: [...track.children].every(child=>{
          const card=child.getBoundingClientRect();
          return card.left >= box.left - 3 && card.right <= box.right + 3;
        })
      };
    });
    if (creatorGeometry.overflows) {
      await expect(creatorNext).toBeEnabled();
      await creatorNext.click();
      await expect(page.locator("[data-creators-counter]")).toContainText(" / 12");
      await expect.poll(()=>creatorTrack.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
    } else {
      if (!creatorGeometry.allCardsVisible) throw Error("Carrusel sin desplazamiento, pero con tarjetas ocultas a " + width + "px");
      await expect(creatorNext).toBeDisabled();
    }

    // Movimiento real por sí solo y arrastre con ratón (una ejecución representativa).
    if (engineName==="chromium" && width===390) {
      const autoPage=await browser.newPage({viewport:{width:390,height:900}});
      await autoPage.goto(origin);
      const moving=autoPage.locator("[data-creators-track]");
      await moving.scrollIntoViewIfNeeded();
      await autoPage.mouse.move(1,1);
      const initial=await moving.evaluate(el=>el.scrollLeft);
      await autoPage.waitForTimeout(2100);
      const debug=await moving.evaluate(el=>({state:el.dataset.autoDebug,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,scrollLeft:el.scrollLeft,rect:el.getBoundingClientRect().toJSON(),active:document.activeElement?.tagName}));
      if(debug.scrollLeft<=initial+8)throw Error("El carrusel no arrancó: "+JSON.stringify(debug));
      const rect=await moving.boundingBox();
      const fromX=rect.x+rect.width*.75, y=rect.y+Math.min(85,rect.height*.25);
      await autoPage.mouse.move(fromX,y);
      const dragBefore=await moving.evaluate(el=>el.scrollLeft);
      await autoPage.mouse.down();
      await autoPage.mouse.move(fromX-120,y,{steps:8});
      await autoPage.mouse.up();
      await expect.poll(()=>moving.evaluate(el=>el.scrollLeft)).toBeGreaterThan(dragBefore+75);
      await autoPage.close();
    }
    const rail = await page.evaluate(() => {
      const edges = element => {
        const {left,right,top,bottom} = element.getBoundingClientRect();
        return {name:element.className||element.tagName,left,right,top,bottom};
      };
      return {
        scroll:document.documentElement.scrollWidth,
        atlas:edges(document.querySelector(".atlas-home")),
        blocks:[...document.querySelectorAll("body > header, main .section, main .vem-business")].map(edges)
      };
    });
    expect(rail.scroll).toBeLessThanOrEqual(width+1);
    expect(rail.blocks[0].bottom).toBeLessThanOrEqual(rail.atlas.top+1);
    expect(rail.atlas.bottom).toBeLessThanOrEqual(rail.blocks[1].top+1);
    for (const block of rail.blocks) {
      if (Math.abs(block.left - rail.atlas.left) > 2 || Math.abs(block.right - rail.atlas.right) > 2)
        throw Error("Desalineación en " + engineName + " a " + width + "px: " + JSON.stringify({atlas:rail.atlas,block}));
    }

    await page.goto(origin + "mapa/");
    await expect(page.getByRole("heading",{name:"Mapa de Venezuela por estados"})).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("background-color","rgb(255, 248, 241)");
    await expect(page.locator(".territory-map__sidebar")).toHaveCSS("background-color","rgb(255, 253, 249)");
    await expect(page.locator("svg .map-area")).toHaveCount(stateCount);
    const mapSearch = page.getByLabel("Buscar territorio");
    const mapAreas = page.locator("svg .map-area:visible");
    const mapLinks = page.locator(".map-state-link:visible");
    await mapSearch.fill("merida");
    await expect(mapLinks).toHaveCount(1);
    await expect(mapAreas).toHaveCount(1);
    await expect(mapAreas.first()).toHaveAttribute("href", (await mapLinks.first().getAttribute("href")));
    await expect(page.locator("#mapCount")).toHaveText("1 territorio");
    await mapSearch.fill("sin coincidencia 123");
    await expect(mapLinks).toHaveCount(0);
    await expect(mapAreas).toHaveCount(0);
    await expect(page.locator("#mapEmpty")).toBeVisible();
    await expect(mapSearch).toBeFocused();
    await mapSearch.fill("");
    await expect(mapLinks).toHaveCount(stateCount);
    await expect(mapAreas).toHaveCount(stateCount);
    await expect(page.locator("#mapEmpty")).toBeHidden();
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error("Mapa desbordado a "+width+"px");
    await page.goto(origin + "estados/");
    await expect(page.getByRole("heading", {name:"Estados de Venezuela y Distrito Capital"})).toBeVisible();
    await expect(page.locator("#state-results .state-tile")).toHaveCount(stateCount);
    await expect(page.locator("#state-results .state-tile").first()).toHaveCSS("background-color","rgb(255, 253, 249)");
    await expect(page.locator('link[href$="states.css"]')).toHaveCount(1);
    await page.getByLabel("Buscar estado o Distrito Capital").fill("falcon");
    await expect(page.locator("#state-results .state-tile:visible")).toHaveCount(1);
    await expect(page.locator("#state-count")).toHaveText("1 territorio documentado");
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Índice de estados desbordado a " + width + "px");
    await page.locator('#state-results a[href$="/regiones/falcon/"]').click();
    await expect(page.getByRole("heading", {name:"Falcón", exact:true})).toBeVisible();
    await expect(page.locator('[data-featured-id="parque-nacional-morrocoy"]')).toBeVisible();
    await expect(page.locator(".state-feature").first()).toHaveCSS("background-color","rgb(255, 253, 249)");
    await expect(page.locator('.state-feature__media figcaption a')).toHaveCount(2);
    await expect.poll(() => page.locator(".state-feature__media img").evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Ficha de Falcón desbordada a " + width + "px");
    await page.goto(origin + "regiones/merida/");
    await expect(page.getByRole("heading", {name:"Mérida",level:1,exact:true})).toBeVisible();
    await expect(page.locator('[data-featured-id="parque-nacional-sierra-nevada"]')).toHaveCount(1);
    await expect(page.locator(".state-more-sites")).toHaveCount(1);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Ficha de Mérida desbordada a " + width + "px");
    await page.goto(origin + "posadas/");
    await expect(page.getByRole("heading",{name:"Posadas y planes para compartir"})).toBeVisible();
    await expect(page.locator(".family-guide__grid .place-card")).toHaveCount(16);
    await expect(page.locator("header nav a").filter({hasText:"Hospedajes"})).toHaveAttribute("href",origin+"#hospedajes");
    await expect(page.locator(".family-guide .directory-grid").last().locator(".place-card")).toHaveCount(4);
    await expect(page.locator('a[href$="/lugares/posada-casa-sol-merida/"]')).toHaveCount(1);
    await expect(page.locator('a[href$="/lugares/museo-de-los-ninos-caracas/"]')).toHaveCount(1);
    if(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Guía de posadas desbordada a "+width+"px");
    await page.goto(origin + "explorar/");
    await expect(page.locator(".experience-choice")).toHaveCount(6);
    await expect(page.locator("#results .place-card:visible .card-photo[data-kind=photograph]")).toHaveCount(30);
    await expect(page.locator(".filter-bar")).toHaveCSS("background-color","rgb(255, 253, 250)");

    await expect(page.getByLabel("Ordenar por")).toHaveValue("destacados");
    await expect(page.locator("#results .place-favorite")).toHaveCount(allPlaces.length);
    const savedToggle=page.locator(".explorer-saved-toggle");
    await expect(savedToggle).toHaveAttribute("aria-pressed","false");
    if(engineName==="chromium"&&width===390){
      const first=page.locator("#results .place-card").first();
      const savedHref=await first.locator("a.card-main").getAttribute("href");
      await first.locator("button.place-favorite").click();
      await expect(savedToggle).toContainText("Solo guardados (1)");

      await page.getByRole("button",{name:"Mi plan de visitas"}).click();
      await expect(page.locator("#trip-planner")).toBeVisible();
      await expect(page.locator("#trip-planner .trip-planner__place")).toHaveCount(1);
      await expect(page.getByRole("button",{name:"Copiar resumen del plan"})).toBeEnabled();
      await page.locator(".trip-planner__day-control select").selectOption("2");
      await expect(page.locator("#trip-planner .trip-planner__group h3")).toHaveText("Jornada 2");

      const review=page.locator(".trip-planner__review").first();
      await review.locator("summary").click();
      await expect(review.locator("input[type=checkbox]")).toHaveCount(4);
      await expect(review.getByRole("link",{name:"Consultar fuente documental"})).toHaveAttribute("href",/^https:\/\//);
      await review.getByRole("checkbox",{name:/Acceso y permisos/}).check();
      await expect(review.getByRole("checkbox",{name:/Acceso y permisos/})).toBeChecked();
      await expect(page).toHaveURL(/plan=1/);
      await page.reload();
      await expect(page.locator("#trip-planner")).toBeVisible();
      await expect(page.locator(".trip-planner__day-control select")).toHaveValue("2");

      await page.locator(".trip-planner__review summary").first().click();
      await expect(page.getByRole("checkbox",{name:/Acceso y permisos/})).toBeChecked();
      await expect(page.getByRole("checkbox",{name:/Transporte y llegada/})).not.toBeChecked();
      await page.getByRole("button",{name:"Cerrar mi plan"}).click();
      await savedToggle.click();
      await expect(page.locator("#count")).toHaveText("1 lugar");
      await expect(page.locator("#results .place-card:visible a.card-main")).toHaveAttribute("href",savedHref);
      await page.reload();
      await expect(page.locator("#count")).toHaveText("1 lugar");
      await expect(page.locator(".explorer-saved-toggle")).toHaveAttribute("aria-pressed","true");
      await page.locator(".explorer-saved-toggle").click();
      await page.getByLabel("Ordenar por").selectOption("nombre");
      const names=await page.locator("#results .place-card:visible h3").allTextContents();
      if(names.some((name,i)=>i>0&&names[i-1].localeCompare(name,"es",{sensitivity:"base",numeric:true})>0))
        throw Error("La ordenación alfabética no coincide con los nombres visibles");
      await expect(page).toHaveURL(/orden=nombre/);
      await page.getByLabel("Ordenar por").selectOption("destacados");
      await page.getByRole("button",{name:"Mi plan de visitas"}).click();
      await page.locator(".trip-planner__day-control select").focus();
      const otherTab=await page.context().newPage();
      try {
        await otherTab.goto(origin + "explorar/");
        await otherTab.evaluate(()=>localStorage.clear());
        await expect(page.locator("#trip-planner .trip-planner__place")).toHaveCount(0);
        await expect(page.locator("#trip-planner .trip-planner__empty")).toBeVisible();
        await expect(page.getByRole("button",{name:"Copiar resumen del plan"})).toBeDisabled();
        await expect(page.getByRole("button",{name:"Cerrar mi plan"})).toBeFocused();
        await expect(page).toHaveURL(/plan=1/);
      } finally { await otherTab.close(); }
      await page.getByRole("button",{name:"Cerrar mi plan"}).click();
    }
    await expect(page.getByRole("button",{name:"Buscar",exact:true})).toHaveCSS("background-image",/linear-gradient/);
    await page.getByLabel("Fotografías").selectOption("foto");
    const photoCount=allPlaces.filter(p=>p.photos?.some(x=>x.kind==="photograph")).length;
    await expect(page.locator("#count")).toHaveText(photoCount+" lugares");
    await page.getByLabel("Fotografías").selectOption("propia");
    const withOwnImages = allPlaces.filter(p=>p.photos?.length).length;
    await expect(page.locator("#count")).toHaveText(withOwnImages + " lugares");
    await page.getByLabel("Fotografías").selectOption("pendiente");
    const withoutOwnImages = allPlaces.filter(p=>!p.photos?.length).length;
    await expect(page.locator("#count")).toHaveText(withoutOwnImages + " lugares");
    await page.getByLabel("Fotografías").selectOption("");
    await page.getByRole("button",{name:"Playas",exact:true}).click();
    await expect(page.locator('[data-experience="playas"]')).toHaveAttribute("aria-pressed","true");
    if(!(await page.locator("#count").textContent()).match(/^[1-9][0-9]* lugares?$/))
      throw Error("La experiencia Playas no muestra resultados");
    await expect(page).toHaveURL(/experiencia=playas/);
    await page.getByRole("button",{name:"Playas",exact:true}).click();
    await expect(page.locator('[data-experience="playas"]')).toHaveAttribute("aria-pressed","false");
    await expect(page.locator("#results .place-card:visible")).toHaveCount(30);
    const showMore=page.getByRole("button",{name:"Mostrar más lugares"});
    await showMore.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#results .place-card:visible")).toHaveCount(60);
    await expect(page.locator("#results .place-card:visible").nth(30).locator("a.card-main")).toBeFocused();
    if(width===390){
      while(await showMore.isVisible()){
        const previous=await page.locator("#results .place-card:visible").count();
        await showMore.focus();
        await page.keyboard.press("Enter");
        await expect(page.locator("#results .place-card:visible").nth(previous).locator("a.card-main")).toBeFocused();
      }
      await expect(page.locator("#results .place-card:visible")).toHaveCount(allPlaces.length);
      await page.reload();
      await showMore.click();
    }
    await page.getByRole("button",{name:"Lista",exact:true}).click();
    await expect(page.locator("#results")).toHaveAttribute("data-view","lista");
    const listHeights=await page.locator('#results .place-card:visible').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
    expect(Math.max(...listHeights)-Math.min(...listHeights)).toBeLessThan(2);
    await page.getByRole("button",{name:"Fichas",exact:true}).click();
    await expect(page.locator("#results")).toHaveAttribute("data-view","fichas");
    const detailHeights=await page.locator('#results .place-card:visible').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
    expect(Math.max(...detailHeights)-Math.min(...detailHeights)).toBeLessThan(2);
    await page.getByRole("button",{name:"Tarjetas",exact:true}).click();
    await expect(page.locator("#results")).toHaveAttribute("data-view","tarjetas");
    const gridHeights=await page.locator('#results .place-card:visible').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
    expect(Math.max(...gridHeights)-Math.min(...gridHeights)).toBeLessThan(2);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Explorador desbordado a " + width + "px");
    await page.goto(origin + "lugares/merida-ciudad/");
    await expect(page.locator(".place-facts")).toHaveCSS("background-color","rgb(255, 250, 244)");

    await expect(page.getByRole("button",{name:"Guardar destino: Mérida"})).toHaveAttribute("aria-pressed","false");
    await expect(page.getByRole("link",{name:"Ver destinos guardados"})).toHaveAttribute("href",prefix+"explorar/?guardados=1");
    await expect(page.getByRole("link",{name:"Organizar mi plan"})).toHaveAttribute("href",prefix+"explorar/?guardados=1&plan=1");
    if(width===390){
      // Escenario de continuidad: guardar desde una ficha, recargar y ver la selección.
      await page.evaluate(()=>localStorage.removeItem("venezuela-en-el-mapa.guardados.v1"));
      await page.reload();
      await page.getByRole("button",{name:"Guardar destino: Mérida"}).click();
      await expect(page.getByRole("button",{name:"Guardar destino: Mérida"})).toHaveAttribute("aria-pressed","true");
      await page.reload();
      await expect(page.getByRole("button",{name:"Guardar destino: Mérida"})).toHaveAttribute("aria-pressed","true");
      await page.getByRole("link",{name:"Ver destinos guardados"}).click();
      await expect(page.locator("#count")).toHaveText("1 lugar");
      await expect(page.locator("#results .place-card:visible a.card-main")).toHaveAttribute("href",prefix+"lugares/merida-ciudad/");
      await page.goBack();
      await expect(page.getByRole("button",{name:"Guardar destino: Mérida"})).toHaveAttribute("aria-pressed","true");
      await page.getByRole("button",{name:"Guardar destino: Mérida"}).click();
      await expect(page.getByRole("button",{name:"Guardar destino: Mérida"})).toHaveAttribute("aria-pressed","false");
      await page.getByRole("link",{name:"Ver destinos guardados"}).click();
      await expect(page.locator("#count")).toHaveText("0 lugares");

      // En Solo guardados, retirar el resultado enfocado debe continuar en el
      // siguiente destino o devolver al filtro cuando ya no queda ninguno.
      await page.evaluate(ids=>localStorage.setItem("venezuela-en-el-mapa.guardados.v1",JSON.stringify(ids)),allPlaces.slice(0,2).map(place=>place.id));
      await page.reload();
      const savedCards=page.locator("#results .place-card:visible");
      await expect(savedCards).toHaveCount(2);
      await savedCards.first().locator(".place-favorite").focus();
      await page.keyboard.press("Enter");
      await expect(savedCards).toHaveCount(1);
      await expect(savedCards.first().locator(".place-favorite")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(savedCards).toHaveCount(0);
      await expect(page.getByRole("button",{name:/Solo guardados/})).toBeFocused();
    }

    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
      throw Error("Ficha desbordada a " + width + "px");
    await context.close();
    console.log("Proporciones verificadas a " + width + "px");
  }
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(origin);
    await page
      .locator("img")
      .evaluateAll((imgs) => imgs.forEach((img) => (img.loading = "eager")));
    await expect
      .poll(() =>
        page
          .locator("img")
          .evaluateAll(
            (imgs, count) =>
              imgs.length >= 8 &&
              imgs.every((i) => i.complete && i.naturalWidth > 0),
          ),
      )
      .toBe(true);
    await page.locator('header a[href$="/explorar/"]').click();
    await expect(page.getByRole("heading", {name: "Encuentra tu próximo destino"})).toBeVisible();
    // La navegación llega antes que los scripts diferidos en algunos móviles.
    // Comprobar que el filtro está inicializado antes de enviar eventos.
    await expect(page.locator("#results .place-card:visible")).toHaveCount(30);
    await page.getByLabel("Buscar lugar").fill("monumento natural cueva del guacharo");
    await expect(page.locator("#count")).toHaveText("1 lugar");
    await page.getByLabel("Buscar lugar").fill("");
    await expect(page.locator("#count")).toHaveText(allPlaces.length + " lugares");
    await page.getByLabel("Tipo", {exact:true}).selectOption("Localidades");
    await page.getByLabel("Estado", {exact:true}).selectOption("Mérida");
    await page.getByLabel("Buscar lugar").fill("merida");
    await page.getByRole("button", {name:"Buscar",exact:true}).click();
    await expect(page.locator("#count")).toHaveText("1 lugar");
    await page.locator('a[href$="/lugares/merida-ciudad/"]').click();
    await expect(page.getByRole("heading", {name:"Mérida",exact:true})).toBeVisible();
    await expect(page.getByText("Mapa documental:", {exact:false})).toBeVisible();
    await expect(page.getByText("Sin fotografía acreditada. El mapa es una referencia geográfica, no una indicación de acceso.", {exact:true})).toBeVisible();
    await expect(page.locator(".place-cover img")).toHaveJSProperty("naturalWidth",900);
    await expect(page.locator(".place-intro h1")).toBeVisible();
    await expect(page.locator(".place-facts")).toBeVisible();
    const save = page.getByRole("button", {name:"Guardar destino: Mérida", exact:true});
    await expect(save).toHaveAttribute("aria-pressed","false");
    await save.focus();
    await page.keyboard.press("Space");
    await expect(save).toHaveAttribute("aria-pressed","true");
    await expect(save).toBeFocused();
    const otherTab = await page.context().newPage();
    try {
      await otherTab.goto(page.url());
      await expect(otherTab.getByRole("button", {name:"Guardar destino: Mérida", exact:true})).toHaveAttribute("aria-pressed","true");
      await otherTab.evaluate(() => localStorage.clear());
      await expect(save).toHaveAttribute("aria-pressed","false");
      await expect(page.locator(".place-save-note")).toHaveText("Se guardan solamente en este navegador.");
    } finally {
      await otherTab.close();
    }
    await expect(page.getByRole("link", {name:"Dominio público",exact:true})).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href",/lugares\/merida-ciudad\/$/);
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("Desbordamiento horizontal");
    if(width===390){
      const previous="museo-de-los-ninos-de-caracas", current="museo-de-los-ninos-caracas";
      await page.evaluate(({previous,current})=>{
        localStorage.setItem("venezuela-en-el-mapa.guardados.v1", JSON.stringify([previous,current]));
        localStorage.setItem("venezuela-en-el-mapa.plan.v1", JSON.stringify({[previous]:3}));
        localStorage.setItem("venezuela-en-el-mapa.verificaciones.v1",
          JSON.stringify({[previous]:{access:true},[current]:{transport:true}}));
      }, {previous,current});
      await page.goto(origin+"lugares/"+previous+"/");
      await expect(page).toHaveURL(origin+"lugares/"+current+"/");
      await expect(page.locator(".place-save-button")).toHaveAttribute("aria-pressed","true");
      await page.goto(origin+"explorar/?guardados=1&plan=1");
      await expect(page.locator("#results .place-card:visible")).toHaveCount(1);
      await expect(page.locator(".trip-planner__day-control select")).toHaveValue("3");
      await page.locator(".trip-planner__review summary").click();
      await expect(page.locator(".trip-planner__review input:checked")).toHaveCount(2);
      await page.locator("#results .place-card:visible .place-favorite").click();
      await page.reload();
      await expect(page.locator("#count")).toHaveText("0 lugares");
    }
    await page.goto(origin + "contribuir/");
    await expect(page.locator('a[href^="mailto:"], a[href*="github.com"]')).toHaveCount(0);
    const link = page.locator("#contribution-link");
    if (channel) {
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", channel.url);
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
      await expect(link).toContainText(channel.provider);
    } else {
      await expect(link).toHaveCount(0);
      await expect(page.locator("#contribution-notice")).toContainText("desactivado");
    }
    // Probar la copia sin modificar el portapapeles real.
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true,
        value: { writeText: async (text) => { window.copied = text; } },
      });
    });
    const copyDraft = page.getByRole("button", {name: "Copiar borrador"});
    await copyDraft.click();
    await expect(page.locator("#contribution-place:invalid")).toHaveCount(1);
    await page.getByLabel("Tipo de aporte").selectOption({label: "Corregir información"});
    await page.getByLabel("Nombre del lugar").fill("Mérida & Cía. #1");
    await page.getByLabel("Estado o localidad").fill("Mérida");
    await page.getByLabel("Tu mensaje").fill("Horario actualizado\nSábados y domingos.");
    await page.getByLabel("Enlace a una fuente").fill("https://example.org/?q=café&otra=1");
    await copyDraft.click();
    const body = await page.evaluate(() => window.copied);
    expect(body).toContain("Corregir información");
    expect(body).toContain("Mérida & Cía. #1");
    expect(body).toContain("Horario actualizado\nSábados y domingos.");
    expect(body).toContain("https://example.org/?q=café&otra=1");
    await page.evaluate(() => { delete navigator.clipboard.writeText; });
    await copyDraft.click();
    await expect(page.getByLabel("Mensaje para copiar")).toHaveValue(body);
    await page.getByLabel("Tu mensaje").fill("ñ".repeat(950));
    await copyDraft.click();
    await expect(page.getByLabel("Mensaje para copiar")).toHaveValue(/ñ{950}/);
    if (channel) await expect(link).toHaveAttribute("href", channel.url);
    await expect(page).toHaveURL(origin + "contribuir/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if (errors.length) throw Error(errors.join(";"));
    console.log(
      `Pages ${width}px: imágenes locales, búsqueda sin acentos, filtros, detalle y licencia OK`,
    );
    await context.close();
  }
  const plain = await browser.newPage({javaScriptEnabled: false});
  await plain.goto(origin);
  await expect(plain.locator('.atlas-fallback a[href$="/mapa/"]')).toBeVisible();
  await expect(plain.locator('.atlas-home iframe')).toHaveCount(0);
  await plain.goto(origin + "contribuir/");
  await expect(plain.locator("#contribution-form")).toBeHidden();
  await expect(plain.locator("#contribution-notice")).toBeVisible();
  if (channel) await expect(plain.locator("#contribution-link")).toBeVisible();
  await expect(plain.locator('a[href^="mailto:"]')).toHaveCount(0);
  await plain.close();
  if (hosting && engineName === "chromium") {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const place = origin + "lugares/museo-de-los-ninos-caracas/";
    try {
      await page.goto(origin);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", hostingTarget(hosting).base);
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
      expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).toBe(origin);
      await page.goto(place);
      await page.locator(".place-save-button").click();
      await page.waitForFunction(async url => !!(await caches.match(url)), place);
      await page.evaluate(async url => {
        const response = await fetch(url + "privacidad/?consulta=prueba");
        await response.text();
      }, origin);
      await context.setOffline(true);
      await page.goto(origin + "mapa/");
      await page.getByLabel("Buscar territorio").fill("merida");
      await expect(page.locator(".map-area:visible").first()).toBeVisible();
      await page.goto(origin + "explorar/");
      await page.getByLabel("Buscar lugar").fill("museo de los ninos");
      await expect(page.locator("#results .place-card:visible")).toHaveCount(1);
      await page.goto(place);
      await expect(page.locator(".place-save-button")).toHaveAttribute("aria-pressed", "true");
      const cached = await page.evaluate(async () => {
        const all = await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys()));
        return all.flat().map(request => request.url);
      });
      expect(cached).toContain(place);
      expect(cached.some(url => url.includes("?") || url === origin + "privacidad/")).toBe(false);
      console.log("Hosting sin conexión · mapa, búsqueda, ficha, favorito y caché sin consultas OK");
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
