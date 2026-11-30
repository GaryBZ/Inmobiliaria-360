-- InmoGestion360: esquema PostgreSQL y datos demo ficticios.
-- Ejecutar una vez en pgAdmin sobre una base vacía llamada inmogestion360.
-- Las contraseñas de demostración se documentan en README.md; cambiar antes de desplegar.
BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS oficinas (
  id uuid PRIMARY KEY,
  nombre varchar(120) NOT NULL UNIQUE,
  ciudad varchar(100) NOT NULL,
  direccion varchar(240) NOT NULL,
  telefono varchar(40) NOT NULL,
  email varchar(180) NOT NULL UNIQUE,
  custodia_llaves boolean NOT NULL DEFAULT false,
  activa boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE oficinas ADD COLUMN IF NOT EXISTS custodia_llaves boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS propietarios (
  id uuid PRIMARY KEY,
  identificacion varchar(40) NOT NULL UNIQUE,
  nombres varchar(100) NOT NULL,
  apellidos varchar(100) NOT NULL,
  telefono varchar(40) NOT NULL,
  email varchar(180) NOT NULL UNIQUE,
  direccion varchar(240) NOT NULL,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS arrendatarios (
  id uuid PRIMARY KEY,
  identificacion varchar(40) NOT NULL UNIQUE,
  nombres varchar(100) NOT NULL,
  apellidos varchar(100) NOT NULL,
  telefono varchar(40) NOT NULL,
  email varchar(180) NOT NULL UNIQUE,
  direccion varchar(240) NOT NULL,
  ocupacion varchar(140),
  referencias jsonb NOT NULL DEFAULT '[]'::jsonb,
  estado varchar(20) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inmuebles (
  id uuid PRIMARY KEY,
  referencia varchar(40) NOT NULL UNIQUE,
  tipo varchar(40) NOT NULL CHECK (tipo IN ('casa', 'departamento', 'villa', 'terreno', 'local-comercial', 'oficina')),
  modalidad varchar(30) NOT NULL CHECK (modalidad IN ('venta', 'alquiler', 'venta-alquiler')),
  titulo varchar(180) NOT NULL,
  descripcion text NOT NULL,
  direccion varchar(240) NOT NULL,
  ciudad varchar(100) NOT NULL,
  canton varchar(100),
  zona varchar(120),
  provincia varchar(100) NOT NULL,
  superficie numeric(12,2) NOT NULL DEFAULT 0 CHECK (superficie >= 0),
  habitaciones integer NOT NULL DEFAULT 0 CHECK (habitaciones >= 0),
  banos integer NOT NULL DEFAULT 0 CHECK (banos >= 0),
  precio_venta numeric(12,2) CHECK (precio_venta IS NULL OR precio_venta >= 0),
  precio_alquiler numeric(12,2) CHECK (precio_alquiler IS NULL OR precio_alquiler >= 0),
  estado varchar(24) NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible', 'reservado', 'alquilado', 'vendido', 'mantenimiento')),
  caracteristicas jsonb NOT NULL DEFAULT '[]'::jsonb,
  piscina boolean NOT NULL DEFAULT false,
  jardin boolean NOT NULL DEFAULT false,
  estacionamientos integer NOT NULL DEFAULT 0 CHECK (estacionamientos >= 0),
  tiene_bodega boolean NOT NULL DEFAULT false,
  tiene_acondicionamiento boolean NOT NULL DEFAULT false,
  altura_local_metros numeric(6,2) CHECK (altura_local_metros IS NULL OR altura_local_metros >= 0),
  propietario_id uuid NOT NULL REFERENCES propietarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  oficina_id uuid NOT NULL REFERENCES oficinas(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  imagenes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS canton varchar(100);
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS zona varchar(120);
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS caracteristicas jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS piscina boolean NOT NULL DEFAULT false;
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS jardin boolean NOT NULL DEFAULT false;
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS estacionamientos integer NOT NULL DEFAULT 0 CHECK (estacionamientos >= 0);
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS tiene_bodega boolean NOT NULL DEFAULT false;
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS tiene_acondicionamiento boolean NOT NULL DEFAULT false;
ALTER TABLE inmuebles ADD COLUMN IF NOT EXISTS altura_local_metros numeric(6,2) CHECK (altura_local_metros IS NULL OR altura_local_metros >= 0);

CREATE TABLE IF NOT EXISTS contratos (
  id uuid PRIMARY KEY,
  codigo varchar(80) NOT NULL UNIQUE,
  inmueble_id uuid NOT NULL REFERENCES inmuebles(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  propietario_id uuid NOT NULL REFERENCES propietarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  arrendatario_id uuid NOT NULL REFERENCES arrendatarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  oficina_id uuid NOT NULL REFERENCES oficinas(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_inicio date NOT NULL,
  fecha_fin date NOT NULL,
  canon_mensual numeric(12,2) NOT NULL CHECK (canon_mensual > 0),
  garantia numeric(12,2) NOT NULL DEFAULT 0 CHECK (garantia >= 0),
  dia_vencimiento smallint NOT NULL DEFAULT 5 CHECK (dia_vencimiento BETWEEN 1 AND 31),
  condiciones text NOT NULL DEFAULT '',
  observaciones text,
  estado varchar(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'activo', 'finalizado', 'cancelado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_fin > fecha_inicio),
  EXCLUDE USING gist (
    inmueble_id WITH =,
    daterange(fecha_inicio, fecha_fin, '[]') WITH &&
  ) WHERE (estado = 'activo')
);

CREATE TABLE IF NOT EXISTS pagos (
  id uuid PRIMARY KEY,
  codigo varchar(80) NOT NULL UNIQUE,
  contrato_id uuid NOT NULL REFERENCES contratos(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  periodo date NOT NULL,
  fecha_vencimiento date NOT NULL,
  fecha_pago date,
  valor_mensual numeric(12,2) NOT NULL CHECK (valor_mensual > 0),
  valor_pagado numeric(12,2) NOT NULL DEFAULT 0 CHECK (valor_pagado >= 0),
  saldo_pendiente numeric(12,2) NOT NULL CHECK (saldo_pendiente >= 0),
  metodo_pago varchar(40),
  comprobante varchar(240),
  observaciones text,
  estado varchar(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'parcial', 'pagado', 'vencido', 'anulado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contrato_id, periodo),
  CHECK (valor_pagado + saldo_pendiente = valor_mensual)
);

CREATE TABLE IF NOT EXISTS abonos (
  id uuid PRIMARY KEY,
  pago_id uuid NOT NULL REFERENCES pagos(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  fecha_pago date NOT NULL,
  metodo_pago varchar(40),
  comprobante varchar(240),
  observaciones text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS garantias (
  id uuid PRIMARY KEY,
  contrato_id uuid NOT NULL UNIQUE REFERENCES contratos(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  valor_recibido numeric(12,2) NOT NULL CHECK (valor_recibido >= 0),
  valor_descontado numeric(12,2) NOT NULL DEFAULT 0 CHECK (valor_descontado >= 0),
  valor_devuelto numeric(12,2) NOT NULL DEFAULT 0 CHECK (valor_devuelto >= 0),
  saldo_por_devolver numeric(12,2) NOT NULL CHECK (saldo_por_devolver >= 0),
  observaciones text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (valor_descontado + valor_devuelto + saldo_por_devolver = valor_recibido)
);

CREATE TABLE IF NOT EXISTS movimientos_garantia (
  id uuid PRIMARY KEY,
  garantia_id uuid NOT NULL REFERENCES garantias(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  tipo varchar(20) NOT NULL CHECK (tipo IN ('descuento', 'devolucion')),
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  justificacion text NOT NULL,
  fecha date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visitas (
  id uuid PRIMARY KEY,
  inmueble_id uuid NOT NULL REFERENCES inmuebles(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  arrendatario_id uuid NOT NULL REFERENCES arrendatarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_hora timestamptz NOT NULL,
  estado varchar(20) NOT NULL DEFAULT 'programada' CHECK (estado IN ('programada', 'realizada', 'cancelada')),
  observaciones text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id uuid PRIMARY KEY,
  nombres varchar(100) NOT NULL,
  apellidos varchar(100) NOT NULL,
  email varchar(180) NOT NULL UNIQUE,
  password_hash varchar(100) NOT NULL,
  rol varchar(20) NOT NULL CHECK (rol IN ('admin', 'agente', 'arrendatario')),
  arrendatario_id uuid REFERENCES arrendatarios(id) ON UPDATE CASCADE ON DELETE SET NULL,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((rol = 'arrendatario' AND arrendatario_id IS NOT NULL) OR rol <> 'arrendatario')
);

CREATE INDEX IF NOT EXISTS idx_inmuebles_filtros ON inmuebles(ciudad, tipo, estado, precio_alquiler);
CREATE INDEX IF NOT EXISTS idx_contratos_inmueble_fechas ON contratos(inmueble_id, fecha_inicio, fecha_fin);
CREATE INDEX IF NOT EXISTS idx_contratos_estado_vencimiento ON contratos(estado, fecha_fin);
CREATE INDEX IF NOT EXISTS idx_pagos_vencimiento_saldo ON pagos(fecha_vencimiento, saldo_pendiente);
CREATE INDEX IF NOT EXISTS idx_pagos_contrato_periodo ON pagos(contrato_id, periodo);
CREATE INDEX IF NOT EXISTS idx_abonos_fecha ON abonos(fecha_pago);
CREATE INDEX IF NOT EXISTS idx_visitas_fecha ON visitas(fecha_hora);

INSERT INTO oficinas (id, nombre, ciudad, direccion, telefono, email, custodia_llaves)
SELECT md5('oficina-' || n)::uuid, 'Oficina ' || n, (ARRAY['Quito','Guayaquil','Cuenca','Loja','Ambato','Machala'])[((n - 1) % 6) + 1],
  'Av. Principal ' || (100 + n), '099700' || lpad(n::text, 4, '0'), 'oficina' || n || '@inmo.test', n IN (1, 3)
FROM generate_series(1,6) n ON CONFLICT DO NOTHING;

INSERT INTO propietarios (id, identificacion, nombres, apellidos, telefono, email, direccion)
SELECT md5('propietario-' || n)::uuid, 'PROP' || lpad(n::text, 6, '0'),
  (ARRAY['Ana','Luis','María','Carlos','Rosa','David','Elena','Jorge','Lucía','Pablo'])[n],
  (ARRAY['Pérez','Gómez','López','Mora','Vega','Ríos','León','Díaz','Cruz','Soto'])[n],
  '098100' || lpad(n::text, 4, '0'), 'propietario' || n || '@inmo.test', 'Calle ' || n || ', Ecuador'
FROM generate_series(1,10) n ON CONFLICT DO NOTHING;

INSERT INTO arrendatarios (id, identificacion, nombres, apellidos, telefono, email, direccion, ocupacion, referencias, estado)
SELECT md5('arrendatario-' || n)::uuid, 'ARRE' || lpad(n::text, 6, '0'),
  (ARRAY['Paula','Andrés','Sofía','Mateo','Valeria','Diego','Camila','Samuel','Isabel','Tomás','Daniela','Emilio','Gabriela','Nicolás','Julieta'])[n],
  (ARRAY['Núñez','López','Torres','Castro','Ruiz','Vargas','Mendoza','Ortiz','Flores','Navarro','Reyes','Silva','Paredes','Herrera','Acosta'])[n],
  '099600' || lpad(n::text, 4, '0'), 'arrendatario' || n || '@inmo.test', 'Barrio Centro, ciudad',
  (ARRAY['Docente','Ingeniera','Comerciante','Diseñador','Contadora'])[((n - 1) % 5) + 1],
  jsonb_build_array(jsonb_build_object('nombre','Referencia demo','telefono','0990000000')), 'activo'
FROM generate_series(1,15) n ON CONFLICT DO NOTHING;

INSERT INTO inmuebles (
  id, referencia, tipo, modalidad, titulo, descripcion, direccion, ciudad, provincia,
  superficie, habitaciones, banos, precio_venta, precio_alquiler, estado, propietario_id, oficina_id, imagenes
)
SELECT md5('inmueble-' || n)::uuid, 'INM-' || lpad(n::text, 3, '0'),
  CASE WHEN n <= 10 THEN 'casa' WHEN n <= 15 THEN 'departamento' WHEN n <= 18 THEN 'local-comercial' WHEN n <= 22 THEN 'villa' ELSE 'terreno' END,
  CASE WHEN n = 25 THEN 'venta' WHEN n % 4 = 0 THEN 'venta-alquiler' ELSE 'alquiler' END,
  'Inmueble de demostración ' || n, 'Descripción ficticia para pruebas de InmoGestion360.',
  'Calle ' || (20 + n) || ' y avenida Central', (ARRAY['Quito','Guayaquil','Cuenca','Loja','Ambato','Machala'])[((n - 1) % 6) + 1],
  (ARRAY['Pichincha','Guayas','Azuay','Loja','Tungurahua','El Oro'])[((n - 1) % 6) + 1],
  70 + n * 4, (n % 5) + 1, (n % 3) + 1, 65000 + n * 4500, 350 + n * 25,
  CASE WHEN n <= 6 THEN 'alquilado' ELSE 'disponible' END,
  md5('propietario-' || (((n - 1) % 10) + 1))::uuid,
  md5('oficina-' || (((n - 1) % 5) + 1))::uuid,
  '[]'::jsonb
FROM generate_series(1,25) n ON CONFLICT DO NOTHING;

INSERT INTO contratos (
  id, codigo, inmueble_id, propietario_id, arrendatario_id, oficina_id, fecha_inicio, fecha_fin,
  canon_mensual, garantia, dia_vencimiento, condiciones, observaciones, estado
)
SELECT md5('contrato-' || n)::uuid, 'CON-' || lpad(n::text, 2, '0'),
  md5('inmueble-' || n)::uuid,
  md5('propietario-' || (((n - 1) % 10) + 1))::uuid,
  md5('arrendatario-' || (((n - 1) % 15) + 1))::uuid,
  md5('oficina-' || (((n - 1) % 5) + 1))::uuid,
  CASE WHEN n <= 6 THEN CURRENT_DATE - 90
       WHEN n <= 10 THEN CURRENT_DATE - 500
       WHEN n <= 15 THEN CURRENT_DATE - 400
       ELSE CURRENT_DATE + 30 END,
  CASE WHEN n <= 6 THEN CURRENT_DATE + 270
       WHEN n <= 10 THEN CURRENT_DATE - 200
       WHEN n <= 15 THEN CURRENT_DATE - 300
       ELSE CURRENT_DATE + 395 END,
  350 + n * 25, 500 + n * 50, 5 + (n % 20), 'Condiciones ficticias de prueba.',
  'Registro de datos de demostración.',
  CASE WHEN n <= 6 THEN 'activo' WHEN n <= 10 THEN 'finalizado' WHEN n <= 15 THEN 'cancelado' ELSE 'pendiente' END
FROM generate_series(1,20) n ON CONFLICT DO NOTHING;

INSERT INTO pagos (
  id, codigo, contrato_id, periodo, fecha_vencimiento, fecha_pago, valor_mensual,
  valor_pagado, saldo_pendiente, metodo_pago, comprobante, observaciones, estado
)
SELECT md5('pago-' || c.n || '-' || m.n)::uuid,
  'PAG-' || lpad(c.n::text, 2, '0') || '-' || lpad(m.n::text, 2, '0'),
  md5('contrato-' || c.n)::uuid,
  (date_trunc('month', CURRENT_DATE) - ((m.n - 1) * INTERVAL '1 month'))::date,
  (date_trunc('month', CURRENT_DATE) - ((m.n - 1) * INTERVAL '1 month') + INTERVAL '4 days')::date,
  CASE WHEN (c.n + m.n) % 4 IN (0,1) THEN
      (date_trunc('month', CURRENT_DATE) - ((m.n - 1) * INTERVAL '1 month') + INTERVAL '5 days')::date
    ELSE NULL END,
  350 + c.n * 25,
  CASE WHEN (c.n + m.n) % 4 = 0 THEN 350 + c.n * 25
       WHEN (c.n + m.n) % 4 = 1 THEN round((350 + c.n * 25) / 2.0, 2)
       ELSE 0 END,
  CASE WHEN (c.n + m.n) % 4 = 0 THEN 0
       WHEN (c.n + m.n) % 4 = 1 THEN round((350 + c.n * 25) / 2.0, 2)
       ELSE 350 + c.n * 25 END,
  CASE WHEN (c.n + m.n) % 4 IN (0,1) THEN 'transferencia' ELSE NULL END,
  CASE WHEN (c.n + m.n) % 4 IN (0,1) THEN 'COMP-DEMO-' || c.n || '-' || m.n ELSE NULL END,
  'Obligación mensual ficticia.',
  CASE WHEN (c.n + m.n) % 4 = 0 THEN 'pagado'
       WHEN (c.n + m.n) % 4 = 1 THEN 'parcial'
       WHEN (date_trunc('month', CURRENT_DATE) - ((m.n - 1) * INTERVAL '1 month') + INTERVAL '4 days')::date < CURRENT_DATE THEN 'vencido'
       ELSE 'pendiente' END
FROM generate_series(1,20) c(n) CROSS JOIN generate_series(1,3) m(n)
ON CONFLICT DO NOTHING;

INSERT INTO abonos (id, pago_id, valor, fecha_pago, metodo_pago, comprobante, observaciones)
SELECT md5('abono-' || p.codigo)::uuid, p.id, p.valor_pagado, p.fecha_pago, p.metodo_pago, p.comprobante, 'Abono ficticio inicial'
FROM pagos p WHERE p.valor_pagado > 0 ON CONFLICT DO NOTHING;

INSERT INTO garantias (id, contrato_id, valor_recibido, valor_descontado, valor_devuelto, saldo_por_devolver, observaciones)
SELECT md5('garantia-' || n)::uuid, md5('contrato-' || n)::uuid,
  500 + n * 50,
  CASE WHEN n % 4 = 0 THEN 50 ELSE 0 END,
  CASE WHEN n % 6 = 0 AND n % 4 <> 0 THEN 500 + n * 50 ELSE 0 END,
  CASE WHEN n % 6 = 0 AND n % 4 <> 0 THEN 0
       WHEN n % 4 = 0 THEN 450 + n * 50 ELSE 500 + n * 50 END,
  'Garantía demo; cualquier descuento requiere justificación.'
FROM generate_series(1,20) n ON CONFLICT DO NOTHING;

INSERT INTO movimientos_garantia (id, garantia_id, tipo, valor, justificacion, fecha)
SELECT md5('mov-garantia-desc-' || n)::uuid, md5('garantia-' || n)::uuid, 'descuento', 50,
  'Descuento ficticio justificado para pruebas.', CURRENT_DATE - 10
FROM generate_series(1,20) n WHERE n % 4 = 0 ON CONFLICT DO NOTHING;
INSERT INTO movimientos_garantia (id, garantia_id, tipo, valor, justificacion, fecha)
SELECT md5('mov-garantia-dev-' || n)::uuid, md5('garantia-' || n)::uuid, 'devolucion', 500 + n * 50,
  'Devolución ficticia total registrada.', CURRENT_DATE - 5
FROM generate_series(1,20) n WHERE n % 6 = 0 AND n % 4 <> 0 ON CONFLICT DO NOTHING;

INSERT INTO visitas (id, inmueble_id, arrendatario_id, fecha_hora, estado, observaciones)
SELECT md5('visita-' || n)::uuid,
  md5('inmueble-' || (((n - 1) % 25) + 1))::uuid,
  md5('arrendatario-' || (((n - 1) % 15) + 1))::uuid,
  CURRENT_DATE + (n || ' days')::interval + interval '9 hours',
  CASE WHEN n % 5 = 0 THEN 'cancelada' WHEN n % 3 = 0 THEN 'realizada' ELSE 'programada' END,
  'Visita ficticia de demostración.'
FROM generate_series(1,20) n ON CONFLICT DO NOTHING;

-- Hash bcrypt válido para la contraseña de desarrollo "password".
INSERT INTO usuarios (id, nombres, apellidos, email, password_hash, rol, arrendatario_id)
VALUES
  (md5('usuario-admin')::uuid, 'Admin', 'Demo', 'admin@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'admin', NULL),
  (md5('usuario-agente-1')::uuid, 'Agente', 'Uno', 'agente1@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'agente', NULL),
  (md5('usuario-agente-2')::uuid, 'Agente', 'Dos', 'agente2@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'agente', NULL),
  (md5('usuario-arrendatario-1')::uuid, 'Paula', 'Núñez', 'cliente1@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'arrendatario', md5('arrendatario-1')::uuid),
  (md5('usuario-arrendatario-2')::uuid, 'Andrés', 'López', 'cliente2@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'arrendatario', md5('arrendatario-2')::uuid),
  (md5('usuario-arrendatario-3')::uuid, 'Sofía', 'Torres', 'cliente3@inmo.test', '$2b$10$QUgvYqW3GYL/djFLPfGE4efnwJNCZayqAKSfYJ7DLEeWmQBxD5eDi', 'arrendatario', md5('arrendatario-3')::uuid)
ON CONFLICT DO NOTHING;

COMMIT;
