CREATE TABLE IF NOT EXISTS ajustes(clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS usuarios(id INTEGER PRIMARY KEY, correo TEXT UNIQUE NOT NULL, nombre TEXT NOT NULL, hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK(rol IN('admin','editor','gestor')), lugar_id TEXT REFERENCES lugares(id), activo INTEGER NOT NULL DEFAULT 1);
-- cuerpo: ficha completa en JSON. Las columnas repiten lo necesario para filtrar.
CREATE TABLE IF NOT EXISTS lugares(id TEXT PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT NOT NULL, estado TEXT NOT NULL,
  localidad TEXT, cuerpo TEXT NOT NULL, busqueda TEXT NOT NULL, foto INTEGER NOT NULL, orden INTEGER NOT NULL,
  publicado INTEGER NOT NULL DEFAULT 1, rev INTEGER NOT NULL DEFAULT 0, base TEXT);
CREATE INDEX IF NOT EXISTS lugares_estado ON lugares(estado, categoria);
CREATE TABLE IF NOT EXISTS revisiones(id INTEGER PRIMARY KEY, lugar_id TEXT NOT NULL, rev INTEGER NOT NULL, modo TEXT NOT NULL
  CHECK(modo IN('borrador','publicada','retirada')), cuerpo TEXT NOT NULL, autor TEXT NOT NULL, creado TEXT NOT NULL, UNIQUE(lugar_id, rev));
CREATE TABLE IF NOT EXISTS imagenes(clave TEXT PRIMARY KEY, lugar_id TEXT, datos BLOB NOT NULL, creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bandeja(id INTEGER PRIMARY KEY, tipo TEXT NOT NULL CHECK(tipo IN('consulta','opinion','correccion','lugar')),
  lugar_id TEXT, nombre TEXT NOT NULL, contacto TEXT, mensaje TEXT NOT NULL, nota INTEGER, estado TEXT NOT NULL DEFAULT 'nuevo'
  CHECK(estado IN('nuevo','aprobado','resuelto')), creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tarifas(plan TEXT PRIMARY KEY, centavos INTEGER NOT NULL, moneda TEXT NOT NULL, dias INTEGER NOT NULL, instrucciones TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS anuncios(id INTEGER PRIMARY KEY, codigo TEXT UNIQUE, plan TEXT NOT NULL, espacio TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'nuevo'
  CHECK(estado IN('nuevo','por_pagar','sin_cobro','en_revision','corregir','pagado','rechazado','vencido','devuelto')),
  activo INTEGER NOT NULL DEFAULT 0, negocio TEXT NOT NULL, sector TEXT NOT NULL, territorio TEXT NOT NULL, localidad TEXT NOT NULL, descripcion TEXT NOT NULL,
  horario TEXT, web TEXT, whatsapp TEXT, foto TEXT, credito TEXT, lugar_id TEXT, persona TEXT, contacto TEXT, centavos INTEGER, moneda TEXT, dias INTEGER, instrucciones TEXT,
  desde TEXT, hasta TEXT, referencia TEXT, pagado_el TEXT, comprobante TEXT, observacion TEXT, renueva_a INTEGER, version INTEGER NOT NULL DEFAULT 1, creado TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS anuncios_referencia ON anuncios(moneda, referencia) WHERE estado IN('pagado','devuelto') AND referencia IS NOT NULL;
CREATE TABLE IF NOT EXISTS habitaciones(id INTEGER PRIMARY KEY, lugar_id TEXT NOT NULL, nombre TEXT NOT NULL, capacidad INTEGER NOT NULL CHECK(capacidad>0),
  centavos INTEGER NOT NULL CHECK(centavos>0), activa INTEGER NOT NULL DEFAULT 1, UNIQUE(lugar_id, nombre));
CREATE TABLE IF NOT EXISTS reservas(id INTEGER PRIMARY KEY, codigo TEXT UNIQUE NOT NULL, habitacion_id INTEGER NOT NULL REFERENCES habitaciones(id),
  nombre TEXT, contacto TEXT, entrada TEXT NOT NULL, salida TEXT NOT NULL, personas INTEGER NOT NULL, centavos INTEGER NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK(estado IN('pendiente','confirmada','cancelada','vencida')), creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS movimientos(id INTEGER PRIMARY KEY, reserva_id INTEGER NOT NULL REFERENCES reservas(id), centavos INTEGER NOT NULL,
  referencia TEXT NOT NULL, creado TEXT NOT NULL, UNIQUE(reserva_id, referencia));
CREATE TABLE IF NOT EXISTS noticias(id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, resumen TEXT NOT NULL, fuente TEXT NOT NULL, url TEXT NOT NULL UNIQUE,
  fecha TEXT NOT NULL, vence TEXT NOT NULL, categoria TEXT NOT NULL DEFAULT '', lugar TEXT NOT NULL DEFAULT '', -- lugar: ficha cuya foto ilustra la noticia
  canal TEXT NOT NULL DEFAULT '', oculta INTEGER NOT NULL DEFAULT 0); -- canal: medio del que llegó sola
CREATE TABLE IF NOT EXISTS metricas(dia TEXT NOT NULL, tipo TEXT NOT NULL, clave TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(dia, tipo, clave));
CREATE TABLE IF NOT EXISTS historial(id INTEGER PRIMARY KEY, objeto TEXT NOT NULL, actor TEXT NOT NULL, accion TEXT NOT NULL, creado TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS historial_objeto ON historial(objeto);
CREATE TABLE IF NOT EXISTS limites(clave TEXT NOT NULL, ventana INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(clave, ventana));
