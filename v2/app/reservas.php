<?php
declare(strict_types=1);
/** Reservas con pago directo al hospedaje. Solo una reserva confirmada ocupa la habitación. */
function habitacion(int $id): array { return fila('SELECT * FROM habitaciones WHERE id=? AND activa=1', [$id]) ?? throw new NoEncontrado(); }
function noches(string $a, string $b): int { return (int)round((strtotime("$b 12:00 UTC") - strtotime("$a 12:00 UTC")) / 86400); }
function libre(int $hab, string $entrada, string $salida, int $menos = 0): bool {
    return !valor("SELECT 1 FROM reservas WHERE habitacion_id=? AND estado='confirmada' AND id<>? AND entrada<? AND salida>?", [$hab, $menos, $salida, $entrada]);
}
function solicitarReserva(int $id): string {
    limitar('reservar', 8);
    $b = habitacion($id);
    [$e, $s] = [diaValido('entrada', 'Entrada'), diaValido('salida', 'Salida')];
    $n = noches($e, $s);
    if ($e < hoy() || $e > date('Y-m-d', strtotime('+2 years'))) throw new Aviso('Elige una fecha de entrada desde hoy y hasta dos años adelante.');
    if ($n < 1 || $n > 60) throw new Aviso('La estancia puede ser de 1 a 60 noches.');
    $p = (int)($_POST['personas'] ?? 0);
    if ($p < 1 || $p > $b['capacidad']) throw new Aviso('Esta habitación admite hasta ' . cuenta((int)$b['capacidad'], 'persona', 'personas') . '.');
    if (!libre($id, $e, $s)) throw new Aviso('La habitación ya está ocupada en esas fechas. Prueba con otras.');
    if (empty($_POST['acepto'])) throw new Aviso('Necesitamos tu autorización para compartir tus datos con el hospedaje.');
    $codigo = nuevoCodigo();
    $r = insertar('reservas', ['codigo' => huella($codigo), 'habitacion_id' => $id, 'nombre' => texto('nombre', 3, 90, 'Tu nombre'), 'contacto' => texto('contacto', 6, 120, 'Tu teléfono o correo'),
        'entrada' => $e, 'salida' => $s, 'personas' => $p, 'centavos' => $n * $b['centavos'], 'creado' => ahora()]);
    anotar("reserva:$r", 'Solicitud recibida', 'Viajero');
    return $codigo;
}
function reservaDe(int $id, array $autor): array {
    $r = fila('SELECT r.*, b.nombre habitacion, b.lugar_id, b.capacidad, b.centavos noche, b.activa FROM reservas r JOIN habitaciones b ON b.id=r.habitacion_id WHERE r.id=?', [$id]) ?? throw new NoEncontrado();
    if ($autor['rol'] === 'editor' || ($autor['rol'] === 'gestor' && $autor['lugar_id'] !== $r['lugar_id'])) throw new SinPermiso();
    return $r;
}
function saldo(array $r): int { return $r['centavos'] - (int)valor('SELECT coalesce(sum(centavos),0) FROM movimientos WHERE reserva_id=?', [$r['id']]); }
function accionReserva(int $id, string $accion, array $autor): void {
    tx(function () use ($id, $accion, $autor) {
        $r = reservaDe($id, $autor);
        if ($accion === 'confirmar') {
            if ($r['estado'] !== 'pendiente' || $r['entrada'] < hoy() || $r['creado'] < date('Y-m-d H:i:s', strtotime('-24 hours'))) throw new Aviso('La solicitud ya no está pendiente.');
            if (!$r['activa'] || $r['personas'] > $r['capacidad']) throw new Aviso('La habitación ya no admite a este grupo. Acuerda el cambio con la persona antes de seguir.');
            if ($r['centavos'] !== noches($r['entrada'], $r['salida']) * $r['noche']) throw new Aviso('La tarifa cambió después de la solicitud. Pide una solicitud nueva para respetar el precio.');
            if (!libre((int)$r['habitacion_id'], $r['entrada'], $r['salida'], $id)) throw new Aviso('Otra reserva confirmada ocupa esas fechas.');
            q("UPDATE reservas SET estado='confirmada' WHERE id=?", [$id]);
            anotar("reserva:$id", 'Confirmó la reserva', $autor['nombre']);
        } elseif ($accion === 'cancelar') {
            if (!in_array($r['estado'], ['pendiente', 'confirmada'], true)) throw new Aviso('La reserva ya está cerrada.');
            q("UPDATE reservas SET estado='cancelada' WHERE id=?", [$id]);
            anotar("reserva:$id", 'Canceló la reserva', $autor['nombre']);
        } elseif ($accion === 'abono' || $accion === 'devolucion') {
            $c = centavos((string)($_POST['importe'] ?? ''));
            $pagado = $r['centavos'] - saldo($r);
            if ($c < 1) throw new Aviso('El importe debe ser mayor que cero.');
            if ($accion === 'abono' && $r['estado'] !== 'confirmada') throw new Aviso('Confirma la reserva antes de registrar un abono.');
            if ($accion === 'abono' && $c > saldo($r)) throw new Aviso('El abono supera el saldo de ' . dinero(saldo($r)) . '.');
            if ($accion === 'devolucion' && $c > $pagado) throw new Aviso('No puedes devolver más de lo recibido, ' . dinero($pagado) . '.');
            $ref = strtoupper(texto('referencia', 3, 40, 'Referencia'));
            if (valor('SELECT 1 FROM movimientos WHERE reserva_id=? AND referencia=?', [$id, $ref])) throw new Aviso('Esa referencia ya está registrada en esta reserva.');
            insertar('movimientos', ['reserva_id' => $id, 'centavos' => $accion === 'abono' ? $c : -$c, 'referencia' => $ref, 'creado' => ahora()]);
            anotar("reserva:$id", ($accion === 'abono' ? 'Registró un abono de ' : 'Registró una devolución de ') . dinero($c), $autor['nombre']);
        } else throw new NoEncontrado();
    });
}
