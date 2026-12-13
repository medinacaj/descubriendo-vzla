// El archivo de configuración es público. Solo admite la URL para responder.
// No subir enlaces de administración, tokens ni destinatarios.
export function contributionChannel(config) {
  const invalid = () =>
    new Error(
      "Usa solo responseUrl con un enlace público para responder en Google Forms u OpnForm, o null para desactivar el envío.",
    );
  if (
    !config ||
    Object.keys(config).length !== 1 ||
    !Object.hasOwn(config, "responseUrl")
  ) {
    throw invalid();
  }
  const value = config.responseUrl;
  if (value === null) return null;
  if (typeof value !== "string" || /\s/.test(value)) throw invalid();
  const google = value.match(
    /^(https:\/\/docs\.google\.com\/forms\/d\/(?:e\/)?[a-zA-Z0-9_-]{20,200}\/viewform)(?:\?usp=(?:sf_link|sharing|header|dialog))?$/,
  );
  if (google) return { provider: "Google Forms", url: google[1] };
  const opn = value.match(
    /^https:\/\/opnform\.com\/forms\/([a-zA-Z0-9_-]{3,200})$/,
  );
  if (
    opn &&
    !/^(create|edit|new|preview|results|submissions|admin|share)$/i.test(opn[1])
  ) {
    return { provider: "OpnForm", url: value };
  }
  throw invalid();
}

export function contributionCopy(url, channel) {
  const localLink = url("contribuir/");
  if (!channel) {
    return {
      description:
        "Prepara y copia un borrador para proponer un lugar, corregir información o documentar una fuente.",
      policy: `Puedes <a href="${localLink}"><strong>preparar una propuesta o solicitud de corrección o retirada</strong></a>. El envío de aportes está temporalmente desactivado.`,
      privacy: `El <a href="${localLink}"><strong>formulario de aportes</strong></a> solo prepara un borrador en tu navegador. No lo envía, publica ni guarda en el sitio.`,
    };
  }
  return {
    description: `Propón un lugar, aporta una fuente o pide una corrección a través de ${channel.provider}.`,
    policy: `Puedes <a href="${localLink}"><strong>enviar una propuesta o solicitar una corrección o retirada</strong></a> a través de ${channel.provider}. El equipo editorial revisa las respuestas antes de modificar la guía.`,
    privacy: `La <a href="${localLink}"><strong>página de aportes</strong></a> enlaza a ${channel.provider}. Solo contactas con este servicio al abrir el enlace. El proveedor procesa allí tus respuestas para que el equipo editorial pueda revisarlas. El borrador opcional de la guía se prepara en el navegador y no se transfiere al formulario.`,
  };
}

/** @param {ReturnType<typeof contributionChannel>} channel */
export function renderContribution(url, channel = null) {
  const intro = channel
    ? `<p>¿Falta un destino o cambió algún dato? Envía tu propuesta al equipo de la guía para que la revise.</p>
      <p class="contribution-actions"><a id="contribution-link" class="button" href="${channel.url}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Abrir formulario en ${channel.provider}</a></p>
      <p id="contribution-notice">El formulario se abre en otra pestaña. Completa los datos y confirma el envío allí.</p>`
    : `<p>¿Falta un destino o cambió algún dato? Prepara los detalles y copia el texto para conservarlo.</p>
      <p id="contribution-notice"><strong>El envío está temporalmente desactivado.</strong> Tu borrador se queda en este dispositivo. El equipo de la guía no lo recibe.</p>`;
  return `<section class="contribution" aria-labelledby="contribution-title">
    <div class="contribution-intro">
      <p class="contribution-kicker">Aportes a la guía</p>
      <h1 id="contribution-title">Proponer o corregir un lugar</h1>
      ${intro}
      <p class="contribution-hint">Evita datos privados y ubicaciones sensibles. Si propones una fotografía, incluye un enlace, el autor y la licencia o el permiso de uso.</p>
      <noscript><p>Para preparar y copiar un borrador, activa JavaScript.</p></noscript>
      <a class="contribution-privacy" href="${url("privacidad/")}">Cómo tratamos tus datos</a>
    </div>
    <form id="contribution-form" aria-label="Borrador de propuesta o corrección" aria-describedby="contribution-notice" autocomplete="off" hidden>
      ${
        channel
          ? `<p class="contribution-kicker">Borrador opcional</p>
      <p class="contribution-hint">Puedes preparar el texto aquí y pegarlo en el formulario. Copiar solo guarda el texto en tu portapapeles.</p>
      `
          : ""
      }<div class="contribution-fields">
        <div>
          <label for="contribution-type">Tipo de aporte</label>
          <select id="contribution-type">
            <option>Proponer un lugar</option>
            <option>Corregir información</option>
            <option>Aportar una fuente o foto</option>
            <option>Solicitar una retirada</option>
          </select>
        </div>
        <div>
          <label for="contribution-place">Nombre del lugar</label>
          <input id="contribution-place" required maxlength="100" placeholder="Ej. Salto Ángel">
        </div>
        <div>
          <label for="contribution-region">Estado o localidad <span>(opcional)</span></label>
          <input id="contribution-region" maxlength="80" placeholder="Ej. Bolívar">
        </div>
        <div>
          <label for="contribution-source">Enlace a una fuente <span>(opcional)</span></label>
          <input id="contribution-source" type="url" maxlength="400" placeholder="https://" spellcheck="false" autocapitalize="off">
        </div>
      </div>
      <label for="contribution-message">Tu mensaje</label>
      <textarea id="contribution-message" rows="5" required maxlength="1200" placeholder="Describe el lugar o indica qué dato quieres cambiar y por qué."></textarea>
      <p class="contribution-hint">Copia el texto antes de cerrar la página. La guía no guarda los borradores.</p>
      <div class="contribution-actions">
        <button id="copy-contribution" class="button" type="submit">Copiar borrador</button>
      </div>
      <p id="contribution-status" role="status"></p>
      <div id="contribution-manual" hidden>
        <label for="contribution-text">Mensaje para copiar</label>
        <textarea id="contribution-text" rows="6" readonly></textarea>
      </div>
    </form>
  </section>
  <script src="${url("js/contribute.js")}" defer></script>`;
}
