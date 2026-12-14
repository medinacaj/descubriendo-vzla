// El generador integra esta función con el formulario y el copiado local de la guía.
async function enviarAporte(form, status, manual) {
  if (form.getAttribute("aria-busy") === "true") return;
  const consent = form.elements.namedItem("consent");
  if (!consent.checked) {
    status.textContent = "Autoriza la revisión privada para enviar el aporte.";
    consent.focus();
    return;
  }

  const endpoint = "/admin/?v=aportar&formato=json";
  const data = new URLSearchParams(new FormData(form));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  const options = {
    mode: "same-origin",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: controller.signal,
  };
  const send = form.querySelector("#send-contribution");
  send.disabled = true;
  form.setAttribute("aria-busy", "true");
  manual.hidden = true;
  status.textContent = "Enviando tu aporte…";
  try {
    const session = await fetch(endpoint, options);
    if (!session.ok) throw new Error();
    const { token } = await session.json();
    if (!/^[a-f0-9]{64}$/.test(token)) throw new Error();
    const body = new URLSearchParams(data);
    body.set("token", token);
    const response = await fetch(endpoint, { ...options, method: "POST", body });
    if (response.status === 429) {
      status.textContent = "Espera 15 minutos antes de volver a enviar. Puedes copiar el borrador.";
    } else if (response.status === 422 || response.status === 400) {
      status.textContent = "Revisa el tipo, el lugar, el mensaje y el enlace de la fuente.";
    } else if (response.ok && (await response.json()).received === true) {
      // Si se sigue escribiendo durante el envío, dejar intacto el nuevo borrador.
      if (new URLSearchParams(new FormData(form)).toString() === data.toString()) {
        form.reset();
        form.querySelector("#contribution-text").value = "";
        manual.hidden = true;
      }
      status.textContent = "Aporte recibido. La administración lo revisará en privado.";
    } else {
      throw new Error();
    }
  } catch {
    status.textContent = "No pudimos confirmar el envío. Conserva una copia del borrador y vuelve a intentarlo.";
  } finally {
    clearTimeout(timeout);
    send.disabled = false;
    form.removeAttribute("aria-busy");
  }
}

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

    if (event.submitter?.id === "send-contribution") {
      await enviarAporte(form, status, manual);
      return;
    }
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

  const send = form.querySelector("#send-contribution");
  if (send) send.hidden = false;
  form.hidden = false;
})();
