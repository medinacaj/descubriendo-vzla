export function renderContribution(url) {
  return `<section class="contribution" aria-labelledby="contribution-title">
    <div class="contribution-intro">
      <p class="contribution-kicker">Aportes a la guía</p>
      <h1 id="contribution-title">Proponer o corregir un lugar</h1>
      <p>¿Falta un destino o cambió algún dato? Prepara los detalles y copia el texto para conservarlo.</p>
      <p id="contribution-notice"><strong>El envío está temporalmente desactivado.</strong> Tu borrador se queda en este dispositivo. El equipo de la guía no lo recibe.</p>
      <p class="contribution-hint">Evita datos privados y ubicaciones sensibles. Si propones una fotografía, incluye un enlace, el autor y la licencia o el permiso de uso.</p>
      <noscript><p>Para preparar y copiar un borrador, activa JavaScript.</p></noscript>
      <a class="contribution-privacy" href="${url("privacidad/")}">Cómo tratamos tus datos</a>
    </div>
    <form id="contribution-form" aria-label="Borrador de propuesta o corrección" aria-describedby="contribution-notice" autocomplete="off" hidden>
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
