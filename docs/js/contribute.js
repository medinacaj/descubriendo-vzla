(() => {
  const form = document.getElementById("contribution-form");
  const inbox = document.getElementById("editorial-email").getAttribute("href");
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

    const subject = [type.value, place.value.trim(), "Venezuela en el Mapa"].join(" · ");
    const body = [
      type.value,
      [place.value.trim(), region.value.trim()].filter(Boolean).join(" · "),
      "",
      message.value.trim(),
      ...(source.value ? ["", "Fuente", source.value] : []),
    ].join("\n");

    if (event.submitter?.id === "copy-contribution") {
      try {
        await navigator.clipboard.writeText(body);
        status.textContent = "Mensaje copiado. Pégalo en un correo dirigido a " + inbox.slice(7) + ".";
      } catch {
        showText(body, "Copia el texto seleccionado y pégalo en tu correo.");
      }
      return;
    }

    // El destinatario es fijo. Los campos solo forman parte del asunto y del cuerpo.
    const link = document.createElement("a");
    link.href = inbox + "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body.replace(/\n/g, "\r\n"));
    // Algunos clientes recortan los enlaces largos. Conservar el texto completo.
    if (link.href.length > 2000) {
      showText(body, "El mensaje es largo. Copia el texto completo en un correo para " + inbox.slice(7) + ".");
      return;
    }
    status.textContent = "Completa el envío en tu correo. Si no se abrió, usa Copiar mensaje.";
    link.hidden = true;
    form.append(link);
    link.click();
    link.remove();
  });
  // Sin JavaScript el enlace de correo directo sigue disponible.
  form.hidden = false;
})();
