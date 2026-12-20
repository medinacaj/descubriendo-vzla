// El enlace antiguo sigue disponible en la colección de planes familiares.
;document.querySelectorAll('header nav a[href$="/posadas/"]').forEach(a=>{
  a.href=a.href.slice(0,-"posadas/".length)+"#hospedajes";
  a.removeAttribute("data-vem");
  a.textContent="Hospedajes";
});
