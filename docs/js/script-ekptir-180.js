if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/descubriendo-vzla/sw.js",{scope:"/descubriendo-vzla/"}).catch(()=>{}))
// El enlace antiguo sigue disponible en la colección de planes familiares.
;document.querySelectorAll('header nav a[href$="/posadas/"]').forEach(a=>{
  a.href=a.href.slice(0,-"posadas/".length)+"#hospedajes";
  a.removeAttribute("data-vem");
  a.textContent="Hospedajes";
});
