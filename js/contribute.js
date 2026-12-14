(() => {
  const form = document.getElementById("contribution-form");
  const type = document.getElementById("contribution-type");
  const place = document.getElementById("contribution-place");
  const region = document.getElementById("contribution-region");
  const source = document.getElementById("contribution-source");
  const message = document.getElementById("contribution-message");
  const status = document.getElementById("contribution-status");
  const manual = document.getElementById("contribution-manual");
  const text = document.getElementById("contribution-text");

  function showText(body, notice) {
    status.textContent = notice;
    manual.hidden = false;
    text.value = body;
    text.focus();
    text.select();
  }

  form.addEventListener("input", (event) => {
    event.target.setCustomValidity("");
    status.textContent = "";
    manual.hidden = true;
    text.value = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!place.value.trim()) place.setCustomValidity("Escribe el nombre del lugar.");
    if (!message.value.trim()) message.setCustomValidity("Describe tu aporte.");
    if (source.value && !/^https?:\/\//i.test(source.value)) {
      source.setCustomValidity("Usa un enlace que empiece por https:// o http://");
    }
    if (!form.reportValidity()) return;

    const body = [
      type.value,
      [place.value.trim(), region.value.trim()].filter(Boolean).join(" · "),
      "",
      message.value.trim(),
      ...(source.value ? ["", "Fuente", source.value] : []),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(body);
      status.textContent = "Borrador copiado al portapapeles. No se ha enviado.";
    } catch {
      showText(body, "Copia el texto seleccionado para conservar tu borrador.");
    }
  });

  form.hidden = false;
})();
