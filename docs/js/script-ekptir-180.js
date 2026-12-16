if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/descubriendo-vzla/sw.js",{scope:"/descubriendo-vzla/"}).catch(()=>{}))
// El enlace antiguo sigue disponible en la colección de planes familiares.
;document.querySelectorAll('header nav a[href$="/posadas/"]').forEach(a=>{
  a.href=a.href.slice(0,-"posadas/".length)+"#hospedajes";
  a.removeAttribute("data-vem");
  a.textContent="Hospedajes";
});
// Mejora progresiva para fichas documentales: guardados compartidos con el explorador.
// Se anexa al script común generado por el sitio estático.
;(()=>{
  const aliases=new Map([["museo-de-los-ninos-de-caracas","museo-de-los-ninos-caracas"]]);
  const canonicalId=id=>aliases.get(id)??id;
  const intro=document.querySelector(".place-detail .place-intro");
  const match=location.pathname.match(/\/lugares\/([a-z0-9-]+)\/?$/);
  if(!intro||!match)return;
  const id=match[1],name=intro.querySelector("h1")?.textContent?.trim()||"este destino";
  const storageKey="venezuela-en-el-mapa.guardados.v1";
  const read=()=>{
    try{
      const list=JSON.parse(localStorage.getItem(storageKey)||"[]");
      return new Set(Array.isArray(list)?list.filter(value=>typeof value==="string").map(canonicalId):[]);
    }catch{return new Set();}
  };
  const actions=document.createElement("div");
  actions.className="place-intro__actions";
  const button=document.createElement("button");
  button.type="button";button.className="place-save-button";
  button.setAttribute("aria-label","Guardar destino: "+name);
  const link=document.createElement("a");
  link.className="place-save-link";
  link.href="/descubriendo-vzla/explorar/?guardados=1";
  link.textContent="Ver destinos guardados";
  const planLink=document.createElement("a");
  planLink.className="place-plan-link";
  planLink.href="/descubriendo-vzla/explorar/?guardados=1&plan=1";
  planLink.textContent="Organizar mi plan";
  const message=document.createElement("span");
  message.className="place-save-note";message.setAttribute("role","status");
  message.textContent="Se guardan solamente en este navegador.";
  const update=()=>{
    const selected=read().has(id);
    button.setAttribute("aria-pressed",String(selected));
    button.textContent=(selected?"♥ ":"♡ ")+"Guardar destino";
    button.title=selected?"Quitar destino guardado":"Guardar en este navegador";
  };
  button.addEventListener("click",()=>{
    const saved=read();
    if(saved.has(id))saved.delete(id);else saved.add(id);
    try{
      localStorage.setItem(storageKey,JSON.stringify([...saved]));
      message.textContent=saved.has(id)?"Destino guardado en este navegador.":"Destino quitado de guardados.";
      update();
    }catch{
      message.textContent="No se pudo guardar: revisa los permisos de almacenamiento del navegador.";
    }
  });
  actions.append(button,link,planLink,message);
  intro.appendChild(actions);
  window.addEventListener("pageshow",update);
  window.addEventListener("storage",event=>{
    if(event.key!==storageKey&&event.key!==null)return;
    const wasSelected=button.getAttribute("aria-pressed")==="true";
    update();
    if(wasSelected!==(button.getAttribute("aria-pressed")==="true")){
      message.textContent="Se guardan solamente en este navegador.";
    }
  });
  update();
})();
