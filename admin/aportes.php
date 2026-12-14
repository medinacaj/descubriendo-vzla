<?php
declare(strict_types=1);

// Este módulo solo se carga desde el controlador del panel, tras abrir la sesión.
if (!defined('PULSOVE_APORTES')) {
    http_response_code(404);
    exit;
}

$publicForm = $view === 'aportar';
if (!$publicForm && ($view !== 'aportes' || !$owner)) {
    stop('Acceso exclusivo de administración.', 403);
}
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'], true)) {
    stop('Método no admitido.', 405);
}
if ($publicForm && !run("SELECT 1 FROM users WHERE enabled=1 AND role='admin' LIMIT 1")->fetchColumn()) {
    stop('La recepción de aportes no está disponible.', 503);
}

function aporteCampo(string $key, int $max, bool $optional = false): string {
    $value = val($key, 4 * $max, $optional);
    if (!preg_match('/^.{0,' . $max . '}$/usD', $value)
        || (!$optional && !preg_match('/\S/u', $value))
        || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
        stop('Revisa los campos y la extensión de tu mensaje.', 422);
    }
    return $value;
}

function tablaAportes(): void {
    run("CREATE TABLE IF NOT EXISTS guide_contributions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL, place TEXT NOT NULL, region TEXT NOT NULL,
        source TEXT NOT NULL, message TEXT NOT NULL, received INTEGER NOT NULL,
        reviewed INTEGER NOT NULL DEFAULT 0 CHECK (reviewed IN (0,1)),
        fingerprint TEXT NOT NULL UNIQUE
    )");
    run('CREATE INDEX IF NOT EXISTS contributions_received ON guide_contributions(received)');
    run('DELETE FROM guide_contributions WHERE received <= ?', time() - 90 * 86400);
}

if ($publicForm) {
    // El token del formulario ciudadano no autoriza acciones del panel.
    $token = hash_hmac('sha256', 'pulso-aporte-v1', $_SESSION['csrf']);
    $json = ($_GET['formato'] ?? '') === 'json';
    if (!$post) {
        if ($json) jsonOut(['token' => $token]);
        page('Proponer o corregir un lugar');
        if (isset($_SESSION['aporte_recibido'])) {
            unset($_SESSION['aporte_recibido']);
            echo '<section role="status"><h2>Aporte recibido</h2><p>La administración lo revisará en privado.</p><a href="/">Volver a la guía</a></section></main>';
            exit;
        }
        ?>
        <p>Solo la administración verá tu aporte. Evita datos personales y ubicaciones sensibles.
        <a href="/privacidad/">Cómo tratamos tus datos</a></p>
        <form id="contribution-form" method="post" action="/admin/?v=aportar" aria-label="Propuesta o corrección" aria-describedby="contribution-notice" autocomplete="off">
      <div class="contribution-fields">
        <div>
          <label for="contribution-type">Tipo de aporte</label>
          <select id="contribution-type" name="kind">
            <option>Proponer un lugar</option>
            <option>Corregir información</option>
            <option>Aportar una fuente o foto</option>
            <option>Solicitar una retirada</option>
          </select>
        </div>
        <div>
          <label for="contribution-place">Nombre del lugar</label>
          <input id="contribution-place" name="place" required maxlength="100" placeholder="Ej. Salto Ángel">
        </div>
        <div>
          <label for="contribution-region">Estado o localidad <span>(opcional)</span></label>
          <input id="contribution-region" name="region" maxlength="80" placeholder="Ej. Bolívar">
        </div>
        <div>
          <label for="contribution-source">Enlace a una fuente <span>(opcional)</span></label>
          <input id="contribution-source" name="source" type="url" maxlength="400" placeholder="https://" spellcheck="false" autocapitalize="off">
        </div>
      </div>
      <label for="contribution-message">Tu mensaje</label>
      <textarea id="contribution-message" name="message" rows="5" required maxlength="1200" placeholder="Describe el lugar o indica qué dato quieres cambiar y por qué."></textarea>
      <div hidden><input name="website" type="text" tabindex="-1" autocomplete="off"></div>
      <label class="aportes-consent"><input name="consent" required type="checkbox" value="1">
        Autorizo la revisión privada de este aporte y su conservación durante 90 días.</label>
      <div class="contribution-actions">
        <button id="send-contribution" class="button" type="submit">Enviar aporte</button>
        <input type="hidden" name="token" value="<?=h($token)?>">
      </div>
      </form>
        </main>
        <?php
        exit;
    }
    if (!hash_equals($token, val('token', 64))) stop('Actualiza el formulario.', 403);
    limitRate('aporte', 5);
    if (($_POST['consent'] ?? '') !== '1' || ($_POST['website'] ?? '') !== '') {
        stop('Revisa la autorización de envío.', 422);
    }
    $kind = aporteCampo('kind', 50);
    $place = aporteCampo('place', 100);
    $region = aporteCampo('region', 80, true);
    $source = aporteCampo('source', 400, true);
    $message = aporteCampo('message', 1200);
    $categories = ['Proponer un lugar', 'Corregir información', 'Aportar una fuente o foto', 'Solicitar una retirada'];
    if (!in_array($kind, $categories, true)) stop('Elige el tipo de aporte.', 422);
    if ($source !== '' && (!filter_var($source, FILTER_VALIDATE_URL)
        || !in_array(strtolower((string)parse_url($source, PHP_URL_SCHEME)), ['http', 'https'], true)
        || parse_url($source, PHP_URL_USER) !== null)) {
        stop('Usa un enlace público que empiece por https:// o http://.', 422);
    }
    tablaAportes();
    $fields = [$kind, $place, $region, $source, $message];
    // Una respuesta interrumpida se puede reintentar sin duplicar el mismo aporte.
    $fingerprint = hash_hmac('sha256', json_encode($fields, JSON_THROW_ON_ERROR), $_SESSION['csrf']);
    run('INSERT INTO guide_contributions(kind,place,region,source,message,received,fingerprint)
         VALUES(?,?,?,?,?,?,?) ON CONFLICT(fingerprint) DO NOTHING',
         $kind, $place, $region, $source, $message, time(), $fingerprint);
    if ($json) jsonOut(['received' => true]);
    $_SESSION['aporte_recibido'] = true;
    go('/admin/?v=aportar');
}

// El controlador ya validó la cuenta activa, el rol y el token de administración.
tablaAportes();
$reviewed = ($_GET['estado'] ?? '') === 'revisados' ? 1 : 0;
$number = max(1, (int)($_GET['pagina'] ?? 1));
$listUrl = '/admin/?v=aportes' . ($reviewed ? '&estado=revisados' : '');
if ($post) {
    if ($id < 1) stop('Selecciona un aporte.');
    if ($action === 'eliminar' && ($_POST['confirmar'] ?? '') === '1') {
        $result = run('DELETE FROM guide_contributions WHERE id=?', $id);
    } elseif (in_array($action, ['revisar','reabrir'], true)) {
        $result = run('UPDATE guide_contributions SET reviewed=? WHERE id=?', (int)($action === 'revisar'), $id);
    } else {
        stop('Revisa la acción o confirma la eliminación.');
    }
    if ($result->rowCount()) audit('Aporte #' . $id . ' · ' . $action);
    go($listUrl . '&pagina=' . $number);
}

$pending = (int)run('SELECT COUNT(*) FROM guide_contributions WHERE reviewed=0')->fetchColumn();
$done = (int)run('SELECT COUNT(*) FROM guide_contributions WHERE reviewed=1')->fetchColumn();
$total = max(1, (int)ceil(($reviewed ? $done : $pending) / 15));
$number = min($number, $total);
$rows = run('SELECT id,kind,place,region,source,message,received FROM guide_contributions
             WHERE reviewed=? ORDER BY id DESC LIMIT 15 OFFSET ?', $reviewed, ($number-1)*15)->fetchAll();
page('Aportes de la guía');
?>
<nav aria-label="Aportes">
    <a href="/admin/">Volver al panel</a>
    <a href="/admin/?v=aportes" <?=!$reviewed?'aria-current="page"':''?>>Pendientes (<?=$pending?>)</a>
    <a href="/admin/?v=aportes&amp;estado=revisados" <?=$reviewed?'aria-current="page"':''?>>Revisados (<?=$done?>)</a>
</nav>
<p>Solo administración tiene acceso. Revisa las fuentes y los permisos antes de modificar la guía.
Marcar como revisado deja la ficha intacta. Los aportes se depuran a los 90 días al abrir esta bandeja o recibir otro aporte.</p>
<?php if (!$rows) { ?><section>No hay aportes <?=$reviewed?'revisados':'pendientes'?>.</section><?php } ?>
<?php foreach ($rows as $row) {
    $target = h($listUrl . '&pagina=' . $number . '&id=' . $row['id']);
?>
<section>
    <small><?=h($row['kind'])?> · <?=h(date('d/m/Y H:i', $row['received']))?> · Caracas</small>
    <h2><?=h($row['place'])?></h2>
    <?php if ($row['region'] !== '') { ?><p><?=h($row['region'])?></p><?php } ?>
    <p><?=nl2br(h($row['message']))?></p>
    <?php if ($row['source'] !== '') { ?><p><b>Fuente aportada</b><br><?=h($row['source'])?></p><?php } ?>
    <form class="inline" method="post" action="<?=$target?>"><?php csrf() ?>
        <button name="action" value="<?=$reviewed?'reabrir':'revisar'?>"><?=$reviewed?'Volver a pendientes':'Marcar como revisado'?></button>
    </form>
    <details><summary>Eliminar aporte</summary>
        <form method="post" action="<?=$target?>"><?php csrf() ?>
            <label><input type="checkbox" required name="confirmar" value="1"> Confirmo que quiero eliminar este aporte.</label>
            <button name="action" value="eliminar">Eliminar definitivamente</button>
        </form>
    </details>
</section>
<?php } ?>
<nav aria-label="Páginas de la bandeja">
    <?php if ($number > 1) { ?><a href="<?=h($listUrl)?>&amp;pagina=<?=$number-1?>">Anterior</a><?php } ?>
    <span>Página <?=$number?> de <?=$total?></span>
    <?php if ($number < $total) { ?><a href="<?=h($listUrl)?>&amp;pagina=<?=$number+1?>">Siguiente</a><?php } ?>
</nav>
</main>
<?php exit;
