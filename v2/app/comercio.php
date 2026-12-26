<?php
declare(strict_types=1);
/** Anuncios: solicitud, acuerdo, transferencia con conciliación manual, publicación y renovación. */
const ESTADOS_ANUNCIO = ['nuevo' => 'Nuevo', 'por_pagar' => 'Por pagar', 'sin_cobro' => 'Sin cobro', 'en_revision' => 'Pago en revisión', 'corregir' => 'Corregir pago',
    'pagado' => 'Pagado', 'rechazado' => 'Rechazado', 'vencido' => 'Vencido', 'devuelto' => 'Devuelto'];
const CUPO = 3;
const SQL_VIGENTE = "activo=1 AND desde<=? AND hasta>=?";

function anuncio(int $id): array { return fila('SELECT * FROM anuncios WHERE id=?', [$id]) ?? throw new NoEncontrado(); }
function anuncioVigente(int $id): array { return fila('SELECT * FROM anuncios WHERE id=? AND ' . SQL_VIGENTE, [$id, hoy(), hoy()]) ?? throw new NoEncontrado(); }
function patrocinios(string $espacio): array {
    return filas("SELECT * FROM anuncios WHERE plan IN('premium','patrocinador') AND espacio=? AND " . SQL_VIGENTE . " ORDER BY plan='patrocinador' DESC, id LIMIT " . CUPO, [$espacio, hoy(), hoy()]);
}
function negocios(array $f = []): array {
    [$w, $p] = [[SQL_VIGENTE], [hoy(), hoy()]];
    if ($f['q'] ?? '') { $w[] = 'normal(negocio||" "||localidad||" "||descripcion||" "||sector) LIKE ?'; $p[] = '%' . normal($f['q']) . '%'; }
    if (isset(estados()[$f['estado'] ?? ''])) { $w[] = 'territorio=?'; $p[] = $f['estado']; }
    if ($f['sector'] ?? '') { $w[] = 'sector=?'; $p[] = $f['sector']; }
    db()->sqliteCreateFunction('normal', 'normal', 1);
    return filas('SELECT * FROM anuncios WHERE ' . str_replace('"', "'", implode(' AND ', $w)) . " ORDER BY CASE plan WHEN 'patrocinador' THEN 0 WHEN 'premium' THEN 1 WHEN 'destacado' THEN 2 ELSE 3 END, negocio", $p);
}
const SECTORES = ['Hospedaje', 'Gastronomía', 'Tours y guías', 'Transporte', 'Artesanía y comercio', 'Servicios'];
function espacios(): array {
    return ['directorio' => 'Directorio de negocios', 'portada' => 'Portada', 'hospedajes' => 'Página de hospedajes'] + array_combine(array_map(fn($k) => "estado:$k", array_keys(estados())), array_map(fn($n) => "Página de $n", estados()));
}
function campoNegocio(): array {
    $w = telefono('whatsapp', 'WhatsApp'); $web = enlaceHttps('web', 'Sitio web o red social');
    if (!$w && !$web) throw new Aviso('Indica un WhatsApp o un enlace para que puedan contactar al negocio.');
    return ['negocio' => texto('negocio', 3, 90, 'Nombre del negocio'), 'sector' => opcion('sector', SECTORES, 'Sector'), 'territorio' => opcion('territorio', array_keys(estados()), 'Estado'),
        'localidad' => texto('localidad', 2, 80, 'Localidad'), 'descripcion' => texto('descripcion', 30, 700, 'Descripción'), 'horario' => texto('horario', 0, 120, 'Horario'), 'web' => $web, 'whatsapp' => $w];
}
function validarEspacio(string $plan, string $espacio, string $sector): string {
    if (in_array($plan, ['gratis', 'destacado'], true)) return 'directorio';
    if ($espacio === 'directorio' || !isset(espacios()[$espacio])) throw new Aviso('Elige dónde quieres aparecer.');
    if ($espacio === 'hospedajes' && $sector !== 'Hospedaje') throw new Aviso('La página de hospedajes es solo para alojamientos.');
    return $espacio;
}
/** @return string código privado; solo se guarda su huella */
function solicitarAnuncio(): string {
    limitar('anunciar', 4);
    $d = campoNegocio();
    $plan = opcion('plan', array_keys(PLANES), 'Modalidad');
    $d += ['plan' => $plan, 'espacio' => validarEspacio($plan, (string)($_POST['espacio'] ?? ''), $d['sector']), 'persona' => texto('persona', 3, 90, 'Tu nombre'),
        'contacto' => texto('contacto', 6, 120, 'Tu teléfono o correo'), 'creado' => ahora()];
    if (empty($_POST['acepto'])) throw new Aviso('Necesitamos tu autorización para usar los datos de la solicitud.');
    $ficha = (string)($_POST['lugar'] ?? '');
    if ($ficha !== '' && lugar($ficha)) $d['lugar_id'] = $ficha;
    $codigo = nuevoCodigo();
    $foto = guardarImagen('foto', null);
    if ($foto) { if (empty($_POST['derechos'])) throw new Aviso('Confirma que tienes permiso para usar la foto.'); $d += ['foto' => $foto, 'credito' => texto('credito', 2, 90, 'Autor de la foto')]; }
    $id = insertar('anuncios', $d + ['codigo' => huella($codigo)]);
    anotar("anuncio:$id", 'Solicitud recibida', 'Anunciante');
    return $codigo;
}
function porCodigo(string $codigo): ?array {
    $limite = date('Y-m-d H:i:s', strtotime('-90 days'));
    if ($a = fila('SELECT * FROM anuncios WHERE codigo=? AND creado>?', [huella($codigo), $limite])) return ['anuncio', $a];
    if ($r = fila('SELECT r.*, b.nombre habitacion, b.lugar_id FROM reservas r JOIN habitaciones b ON b.id=r.habitacion_id WHERE r.codigo=?', [huella($codigo)])) return ['reserva', $r];
    return null;
}
/** Cambio de estado con control de concurrencia: falla si otra persona ya modificó el anuncio. */
function moverAnuncio(array $a, array $cambios, string $accion, ?string $actor = null): void {
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($cambios)));
    $n = q("UPDATE anuncios SET $set, version=version+1 WHERE id=? AND version=?", [...array_values($cambios), $a['id'], $a['version']])->rowCount();
    if (!$n) throw new Aviso('Este anuncio cambió mientras lo revisabas. Abre de nuevo su página antes de continuar.');
    anotar("anuncio:{$a['id']}", $accion, $actor);
}
function esperar(array $a, string ...$estados): void { if (!in_array($a['estado'], $estados, true)) throw new Aviso('Esa acción no corresponde al estado actual del anuncio.'); }

function informarPago(array $a): void {
    limitar('pago', 5);
    esperar($a, 'por_pagar', 'corregir');
    $f = diaValido('fecha', 'Fecha del pago');
    if ($f > hoy() || $f < substr($a['creado'], 0, 10)) throw new Aviso('La fecha del pago debe estar entre el día de la solicitud y hoy.');
    if (centavos((string)($_POST['importe'] ?? '')) !== (int)$a['centavos']) throw new Aviso('El importe debe ser exactamente ' . dinero((int)$a['centavos'], $a['moneda']) . '.');
    $ref = strtoupper(preg_replace('/[\s-]/', '', texto('referencia', 4, 40, 'Referencia')));
    $img = guardarImagen('comprobante', null) ?? throw new Aviso('Adjunta la imagen del comprobante.');
    if ($a['comprobante']) q('DELETE FROM imagenes WHERE clave=?', [$a['comprobante']]);
    moverAnuncio($a, ['estado' => 'en_revision', 'pagado_el' => $f, 'referencia' => $ref, 'comprobante' => $img, 'observacion' => null], 'Informó un pago', 'Anunciante');
}
function accionAnuncio(int $id, string $accion): void {
    $a = anuncio($id);
    if ((int)($_POST['version'] ?? 0) !== (int)$a['version']) throw new Aviso('Este anuncio cambió mientras lo revisabas. Revisa los datos y repite la acción.');
    tx(function () use ($a, $accion) {
        $id = (int)$a['id'];
        switch ($accion) {
            case 'aprobar':
                esperar($a, 'nuevo');
                if (!empty($_POST['cortesia']) || $a['plan'] === 'gratis') {
                    moverAnuncio($a, ['estado' => 'sin_cobro', 'dias' => max(1, min(365, (int)($_POST['dias'] ?? 365)))], 'Aprobó sin cobro');
                    break;
                }
                $t = fila('SELECT * FROM tarifas WHERE plan=?', [$a['plan']]) ?? throw new Aviso('Configura primero la tarifa de esta modalidad en Tarifas.');
                moverAnuncio($a, ['estado' => 'por_pagar', 'centavos' => $t['centavos'], 'moneda' => $t['moneda'], 'dias' => $t['dias'], 'instrucciones' => $t['instrucciones']], 'Aprobó y envió datos de pago');
                break;
            case 'confirmar': // solo después de comprobar el ingreso en el banco
                esperar($a, 'en_revision');
                if (valor("SELECT 1 FROM anuncios WHERE moneda=? AND referencia=? AND estado IN('pagado','devuelto')", [$a['moneda'], $a['referencia']])) throw new Aviso('Esa referencia ya respalda otro pago confirmado.');
                q('DELETE FROM imagenes WHERE clave=?', [$a['comprobante']]);
                moverAnuncio($a, ['estado' => 'pagado', 'comprobante' => null, 'instrucciones' => null], 'Confirmó el pago en el banco');
                break;
            case 'corregir':
                esperar($a, 'en_revision');
                q('DELETE FROM imagenes WHERE clave=?', [$a['comprobante']]);
                moverAnuncio($a, ['estado' => 'corregir', 'comprobante' => null, 'observacion' => texto('observacion', 5, 300, 'Qué debe corregir')], 'Pidió corregir el pago');
                break;
            case 'publicar':
                esperar($a, 'pagado', 'sin_cobro');
                $desde = diaValido('desde', 'Primer día');
                if ($desde < hoy()) throw new Aviso('El primer día no puede ser anterior a hoy.');
                $hasta = date('Y-m-d', strtotime("$desde +" . ($a['dias'] - 1) . ' days'));
                comprobarCupo($a, $desde, $hasta);
                moverAnuncio($a, ['activo' => 1, 'desde' => $desde, 'hasta' => $hasta], 'Publicó del ' . fecha($desde) . ' al ' . fecha($hasta));
                break;
            case 'suspender':
                moverAnuncio($a, ['activo' => 0], 'Suspendió la publicación');
                break;
            case 'reactivar':
                esperar($a, 'pagado', 'sin_cobro');
                if (!$a['hasta'] || $a['hasta'] < hoy()) throw new Aviso('El período ya terminó. Usa Renovar.');
                comprobarCupo($a, hoy(), $a['hasta']);
                moverAnuncio($a, ['activo' => 1], 'Reactivó la publicación');
                break;
            case 'rechazar':
                esperar($a, 'nuevo', 'por_pagar', 'en_revision', 'corregir');
                if ($a['comprobante']) q('DELETE FROM imagenes WHERE clave=?', [$a['comprobante']]);
                moverAnuncio($a, ['estado' => 'rechazado', 'comprobante' => null, 'observacion' => texto('observacion', 5, 300, 'Motivo')], 'Rechazó la solicitud');
                break;
            case 'devolver':
                esperar($a, 'pagado');
                moverAnuncio($a, ['estado' => 'devuelto', 'activo' => 0], 'Registró la devolución total');
                break;
            case 'editar':
                $d = campoNegocio();
                $d['espacio'] = validarEspacio($a['plan'], (string)($_POST['espacio'] ?? ''), $d['sector']);
                if ($a['activo'] && $d['espacio'] !== $a['espacio']) comprobarCupo(['espacio' => $d['espacio']] + $a, max(hoy(), $a['desde']), $a['hasta']);
                moverAnuncio($a, $d, 'Editó los datos públicos');
                break;
            case 'renovar': renovar($a); break;
            default: throw new NoEncontrado();
        }
    });
}
function comprobarCupo(array $a, string $desde, string $hasta): void {
    if (!in_array($a['plan'], ['premium', 'patrocinador'], true)) return;
    // Máximo de anuncios simultáneos en cualquier día del período, no la suma del período completo.
    $otros = filas("SELECT desde,hasta FROM anuncios WHERE activo=1 AND plan IN('premium','patrocinador') AND espacio=? AND id<>? AND desde<=? AND hasta>=?", [$a['espacio'], $a['id'], $hasta, $desde]);
    foreach (array_merge([$desde], array_column($otros, 'desde')) as $dia) {
        if ($dia < $desde) continue;
        if (count(array_filter($otros, fn($o) => $o['desde'] <= $dia && $o['hasta'] >= $dia)) >= CUPO)
            throw new Aviso('No queda cupo en «' . espacios()[$a['espacio']] . '» el ' . fecha($dia) . '. El máximo es de ' . CUPO . ' anuncios a la vez.');
    }
}
/** Crea el siguiente período con la tarifa vigente. El anuncio actual sigue visible hasta su último día. */
function renovar(array $a): string {
    esperar($a, 'pagado', 'sin_cobro');
    if (!$a['hasta']) throw new Aviso('Publica primero el anuncio.');
    if (valor("SELECT 1 FROM anuncios WHERE renueva_a=? AND estado NOT IN('rechazado','vencido')", [$a['id']])) throw new Aviso('Ya existe una renovación en curso para este anuncio.');
    if (!$a['contacto']) throw new Aviso('Los datos de contacto ya se eliminaron por antigüedad. Pide una solicitud nueva.');
    $codigo = nuevoCodigo();
    $n = array_intersect_key($a, array_flip(['plan', 'espacio', 'negocio', 'sector', 'territorio', 'localidad', 'descripcion', 'horario', 'web', 'whatsapp', 'foto', 'credito', 'lugar_id', 'persona', 'contacto']));
    $n += ['renueva_a' => $a['id'], 'creado' => ahora(), 'codigo' => huella($codigo)];
    if ($a['estado'] === 'sin_cobro') $n += ['estado' => 'sin_cobro', 'dias' => $a['dias']];
    else {
        $t = fila('SELECT * FROM tarifas WHERE plan=?', [$a['plan']]) ?? throw new Aviso('Configura primero la tarifa de esta modalidad en Tarifas.');
        $n += ['estado' => 'por_pagar', 'centavos' => $t['centavos'], 'moneda' => $t['moneda'], 'dias' => $t['dias'], 'instrucciones' => $t['instrucciones']];
    }
    $id = insertar('anuncios', $n);
    anotar("anuncio:$id", "Renovación del anuncio {$a['id']}");
    sesion();
    $_SESSION['codigo_renovacion'] = [$id, $codigo];
    return $codigo;
}
/** Mensaje listo para enviar por WhatsApp. Nada se envía de forma automática. */
function mensajeAnuncio(array $a, ?string $codigo = null): string {
    $s = sitio() . '/seguimiento/';
    return "Hola {$a['persona']}, te escribimos de Venezuela en el Mapa por «{$a['negocio']}». " . match (true) {
        $a['estado'] === 'por_pagar' => 'El período de ' . $a['dias'] . ' días cuesta ' . dinero((int)$a['centavos'], $a['moneda']) . ". Los datos para transferir están en $s" . ($codigo ? " con el código $codigo" : ' con tu código') . '.',
        $a['estado'] === 'corregir' => "Necesitamos corregir un dato del pago: {$a['observacion']} Puedes enviarlo en $s con tu código.",
        $a['activo'] && $a['hasta'] => 'Tu anuncio está visible hasta el ' . fecha($a['hasta']) . '. ¿Quieres renovarlo?',
        default => 'Recibimos tu solicitud y la estamos revisando.',
    };
}
function resumenComercial(string $mes): array {
    $ini = "$mes-01"; $fin = date('Y-m-t', strtotime($ini));
    $pagos = filas("SELECT moneda, sum(centavos) c, count(*) n FROM anuncios WHERE estado='pagado' AND pagado_el BETWEEN ? AND ? GROUP BY moneda", [$ini, $fin]);
    // Conversión: solicitudes de pago del mes que terminaron pagadas. Excluye gratuitas y cortesías.
    $c = fila("SELECT count(*) total, sum(estado='pagado') pagadas FROM anuncios WHERE plan<>'gratis' AND estado<>'sin_cobro' AND renueva_a IS NULL AND date(creado) BETWEEN ? AND ?", [$ini, $fin]);
    $r = fila("SELECT count(*) vencen, coalesce(sum(EXISTS(SELECT 1 FROM anuncios n WHERE n.renueva_a=a.id AND n.estado='pagado')),0) renovadas FROM anuncios a WHERE estado='pagado' AND hasta BETWEEN ? AND ?", [$ini, $fin]);
    return ['pagos' => $pagos, 'conversion' => $c['total'] ? round(100 * $c['pagadas'] / $c['total']) : null, 'solicitudes' => (int)$c['total'], 'renovacion' => $r['vencen'] ? round(100 * $r['renovadas'] / $r['vencen']) : null,
        'visitas' => pares("SELECT tipo, sum(n) FROM metricas WHERE dia BETWEEN ? AND ? GROUP BY tipo", [$ini, $fin])];
}
function pares(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(PDO::FETCH_KEY_PAIR); }

/** Retención de datos y vencimientos. Lo llama el cron o, una vez al día, la primera visita al panel. */
function mantenimiento(): array {
    return tx(function () {
        $viejo = date('Y-m-d H:i:s', strtotime('-90 days'));
        $r['anuncios_vencidos'] = q("UPDATE anuncios SET estado='vencido', version=version+1 WHERE estado IN('nuevo','por_pagar','corregir') AND creado<?", [$viejo])->rowCount();
        $r['reservas_vencidas'] = q("UPDATE reservas SET estado='vencida' WHERE estado='pendiente' AND (creado<? OR entrada<?)", [date('Y-m-d H:i:s', strtotime('-24 hours')), hoy()])->rowCount();
        // El contacto del anunciante se conserva mientras exista una publicación vigente que renovar.
        $r['contactos'] = q("UPDATE anuncios SET persona=NULL, contacto=NULL, codigo=NULL WHERE contacto IS NOT NULL AND creado<? AND estado<>'en_revision' AND (hasta IS NULL OR hasta<?)", [$viejo, date('Y-m-d', strtotime('-30 days'))])->rowCount();
        $r['mensajes'] = q("DELETE FROM bandeja WHERE creado<? AND NOT(tipo='opinion' AND estado='aprobado')", [$viejo])->rowCount();
        q("UPDATE bandeja SET contacto=NULL WHERE creado<?", [$viejo]);
        $r['viajeros'] = q('UPDATE reservas SET nombre=NULL, contacto=NULL WHERE contacto IS NOT NULL AND salida<?', [date('Y-m-d', strtotime('-90 days'))])->rowCount();
        q('DELETE FROM limites WHERE ventana<?', [intdiv(time(), 900) - 4]);
        $r['imagenes'] = q("DELETE FROM imagenes WHERE creado<? AND clave NOT IN(SELECT foto FROM anuncios WHERE foto IS NOT NULL) AND clave NOT IN(SELECT comprobante FROM anuncios WHERE comprobante IS NOT NULL)
            AND NOT EXISTS(SELECT 1 FROM lugares WHERE instr(cuerpo, imagenes.clave)) AND NOT EXISTS(SELECT 1 FROM revisiones WHERE instr(cuerpo, imagenes.clave))", [date('Y-m-d H:i:s', strtotime('-2 days'))])->rowCount();
        ajuste('mantenimiento', hoy());
        return $r;
    });
}
