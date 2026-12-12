const inbox = "medinacaj@gmail.com";

export function renderContribution(url) {
  return `<section class="contribution" aria-labelledby="contribution-title">
    <div class="contribution-intro">
      <p class="contribution-kicker">Aportes a la guía</p>
      <h1 id="contribution-title">Proponer o corregir un lugar</h1>
      <p>¿Falta un destino o cambió algún dato? Revisamos cada aporte antes de publicar cambios.</p>
      <a class="contribution-email" id="editorial-email" href="mailto:${inbox}">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>
        </svg>
        ${inbox}
      </a>
      <p class="contribution-hint">Evita datos privados y ubicaciones sensibles. Si adjuntas fotos, incluye el autor y la licencia o el permiso de uso.</p>
      <a class="contribution-privacy" href="${url("privacidad/")}">Cómo tratamos tus datos</a>
    </div>
    <form id="contribution-form" aria-label="Propuesta o corrección" autocomplete="off" hidden>
      <div class="contribution-fields">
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
          <input id="contribution-place" required maxlength="100" placeholder="Ej. Parque Nacional Canaima">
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
      <p class="contribution-hint">El formulario prepara un borrador. Revisa el mensaje y pulsa Enviar en tu aplicación de correo. Si usas correo web, puedes copiar el mensaje y pegarlo allí.</p>
      <div class="contribution-actions">
        <button class="button" type="submit">Abrir mi correo</button>
        <button id="copy-contribution" type="submit">Copiar mensaje</button>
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
