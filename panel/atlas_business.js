// Capa opcional sobre la proyección nativa del Atlas.
let drawShops = () => {};
(async () => {
  const requested = Number(new URLSearchParams(location.search).get("negocio"));
  const all=await new Promise((resolve,reject)=>{
    const feed=document.createElement("script");
    feed.src="/admin/?v=mapaEmpresas";
    feed.onload=()=>{resolve(window.vemPublicShops);feed.remove();delete window.vemPublicShops};
    feed.onerror=()=>{feed.remove();reject(new Error("Directorio no disponible"))};
    document.head.append(feed);
  });
  if (!Array.isArray(all) || !all.length) return;
  const make = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const button = make("button", "Negocios");
  button.className = "shop-toggle";
  button.setAttribute("aria-haspopup","dialog");
  $("themes").prepend(button);
  let selected="", current=null, enabled=true;
  const filtered=()=>all.filter(x=>!selected||x.sector===selected);
  const flags=new Map();
  function focus(x){
    if (modal.open) modal.close();
    enabled=true;
    current=x;
    if(!flat) setGlobe(false);
    setView({lat:x.lat,lon:x.lon,z:5},false);
    requestAnimationFrame(()=>flags.get(x.id)?.focus({preventScroll:true}));
  }
  const label=x=>x.sponsored?"Patrocinado":"Ficha gratuita";
  const km=x=>{
    const rad=Math.PI/180;
    const d=Math.sin((x.lat-current.lat)*rad/2)**2+Math.cos(current.lat*rad)*Math.cos(x.lat*rad)*Math.sin((x.lon-current.lon)*rad/2)**2;
    return 12742*Math.asin(Math.min(1,Math.sqrt(d)));
  };
  function list(group){
    panel("Negocios en el mapa","","shops");
    const root=$("body");
    const filter=make("select","");
    filter.setAttribute("aria-label","Categoría de negocio");
    filter.add(new Option("Todas las categorías",""));
    for(const name of [...new Set(all.map(x=>x.sector))].sort()) filter.add(new Option(name,name));
    filter.value=selected;
    const toggle=make("button",enabled?"Ocultar puntos":"Mostrar puntos");
    toggle.onclick=()=>{enabled=!enabled;modal.close();redraw()};
    const cards=make("div","");
    root.append(filter,toggle,cards);
    function render(){
      cards.replaceChildren();
      const rows=group||filtered();
      if(current) {
        cards.append(make("p","Distancias en línea recta desde "+current.label+"."));
        rows.sort((a,b)=>km(a)-km(b));
      }
      for(const x of rows){
        const article=make("article","");
        const heading=make("h3",x.label);
        const center=make("button","Ubicar");
        center.onclick=()=>focus(x);
        const link=make("a","Ver ficha ↗");
        link.href="/admin/?v=empresa&id="+x.id;
        link.target="_top";
        if(x.sponsored) link.rel="sponsored";
        article.append(make("small",label(x)+" · "+x.sector),heading,
          make("p",x.zone+(current&&x.id!==current.id?" · "+km(x).toFixed(1)+" km":"")),center,link);
        cards.append(article);
      }
    }
    filter.onchange=()=>{selected=filter.value;enabled=true;group=null;render();redraw()};
    render();
  }
  button.onclick=e=>{e.stopPropagation();list()};
  drawShops=()=>{
    const groups=[];
    flags.forEach(b=>b.hidden=true);
    if(!enabled||!flat) return;
    const rows=filtered();
    if(current&&rows.includes(current)) rows.unshift(...rows.splice(rows.indexOf(current),1));
    for(const x of rows){
      const [px,py]=point(x.lon,x.lat);
      if(px<0||py<0||px>width||py>height)continue;
      const cluster=groups.find(g=>Math.hypot(g.px-px,g.py-py)<42);
      if(cluster) cluster.rows.push(x);
      else groups.push({px,py,rows:[x]});
    }
    for(const g of groups){
      const x=g.rows[0];
      if(!flags.has(x.id)){
        const flag=make("button","");
        flag.className="shop-pin";
        pins.append(flag);
        flags.set(x.id,flag);
      }
      const flag=flags.get(x.id);
      flag.hidden=false;
      flag.style.left=g.px+"px";
      flag.style.top=g.py+"px";
      const many=g.rows.length>1;
      flag.classList.toggle("paid",!many&&!!x.sponsored);
      flag.textContent=many?g.rows.length: x.sponsored?"★":"◆";
      flag.title=many?g.rows.length+" negocios":label(x)+" · "+x.label;
      flag.setAttribute("aria-label",flag.title);
      flag.onclick=()=>{current=x;list(many?g.rows:null)};
    }
  };
  const initial=all.find(x=>x.id===requested);
  if(initial)focus(initial);else redraw();
})().catch(()=>{/* El catálogo sigue disponible sin conexión. */});
