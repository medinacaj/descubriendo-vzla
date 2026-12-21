(() => {
  const tools = document.querySelector(".vem-tools");
  const link = document.querySelector('link[rel="canonical"]');
  if (!tools || !link || new URL(link.href).origin !== location.origin) return;
  const copy = tools.querySelector("button");
  const status = tools.querySelector("[role=status]");
  const field = tools.querySelector("input");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    field.hidden = true;
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = "Enlace copiado";
    } catch {
      field.value = link.href;
      field.hidden = false;
      field.focus();
      field.select();
      status.textContent = "Copia el enlace seleccionado";
    }
  });
})();
