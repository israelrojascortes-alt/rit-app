-- Esquema RIT (PostgreSQL 13+). Idempotente: puede ejecutarse varias veces.

CREATE TABLE IF NOT EXISTS rit (
  id               SERIAL PRIMARY KEY,
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
  fecha            DATE        NOT NULL,
  centro_trabajo   TEXT        NOT NULL DEFAULT 'División Radomiro Tomic',
  gerencia         TEXT        NOT NULL,
  superintendencia TEXT        NOT NULL DEFAULT '',
  area             TEXT        NOT NULL,
  supervisor       TEXT        NOT NULL,
  n_asistentes     INTEGER     NOT NULL CHECK (n_asistentes >= 0),
  eecc             TEXT        NOT NULL DEFAULT '',
  n_contrato       TEXT        NOT NULL DEFAULT '',
  nombre_contrato  TEXT        NOT NULL DEFAULT '',
  rfs              TEXT[]      NOT NULL DEFAULT '{}'
);
ALTER TABLE rit ADD COLUMN IF NOT EXISTS turno CHAR(1) NOT NULL DEFAULT 'A';
-- RIT ficticias del panel de demostración (nunca se mezclan con las reales).
ALTER TABLE rit ADD COLUMN IF NOT EXISTS demo BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS rit_demo_idx ON rit (demo, fecha);
-- Eliminación: baja lógica. La RIT deja de aparecer en el panel y en el Excel, pero se puede restaurar.
ALTER TABLE rit ADD COLUMN IF NOT EXISTS eliminada BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE rit ADD COLUMN IF NOT EXISTS eliminada_en TIMESTAMPTZ;
ALTER TABLE rit ADD COLUMN IF NOT EXISTS eliminada_motivo TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS rit_eliminada_idx ON rit (eliminada);
CREATE INDEX IF NOT EXISTS rit_fecha_idx ON rit (fecha);
CREATE INDEX IF NOT EXISTS rit_eecc_idx ON rit (eecc);

CREATE TABLE IF NOT EXISTS actividad (
  id            SERIAL PRIMARY KEY,
  rit_id        INTEGER NOT NULL REFERENCES rit(id) ON DELETE CASCADE,
  turno         CHAR(1) NOT NULL CHECK (turno IN ('A', 'B')),
  orden         INTEGER NOT NULL,
  descripcion   TEXT    NOT NULL,
  instructivos  BOOLEAN,
  materiales    BOOLEAN,
  herramientas  BOOLEAN,
  epp           BOOLEAN
);
CREATE INDEX IF NOT EXISTS actividad_rit_idx ON actividad (rit_id);
-- Preparación: antes era SÍ/NO (boolean). Ahora admite "no aplica": 'si' | 'no' | 'na' (NULL = sin responder).
DO $$
DECLARE c TEXT;
BEGIN
  FOREACH c IN ARRAY ARRAY['instructivos', 'materiales', 'herramientas', 'epp'] LOOP
    IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name = 'actividad' AND column_name = c AND data_type = 'boolean') THEN
      EXECUTE format('ALTER TABLE actividad ALTER COLUMN %I TYPE TEXT USING (CASE %I WHEN true THEN ''si'' WHEN false THEN ''no'' END)', c, c);
    END IF;
  END LOOP;
END $$;

CREATE TABLE IF NOT EXISTS analisis (
  id            SERIAL PRIMARY KEY,
  actividad_id  INTEGER NOT NULL REFERENCES actividad(id) ON DELETE CASCADE,
  orden         INTEGER NOT NULL,
  rf            TEXT    NOT NULL DEFAULT '',
  riesgo        TEXT    NOT NULL DEFAULT '',
  consecuencia  TEXT    NOT NULL DEFAULT '',
  controles     TEXT[]  NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS analisis_actividad_idx ON analisis (actividad_id);

CREATE TABLE IF NOT EXISTS aporte (
  id           SERIAL PRIMARY KEY,
  rit_id       INTEGER NOT NULL REFERENCES rit(id) ON DELETE CASCADE,
  propuesta    TEXT NOT NULL,
  responsable  TEXT NOT NULL DEFAULT '',
  fecha        DATE
);

CREATE TABLE IF NOT EXISTS reconocimiento (
  id      SERIAL PRIMARY KEY,
  rit_id  INTEGER NOT NULL REFERENCES rit(id) ON DELETE CASCADE,
  quien   TEXT NOT NULL,
  motivo  TEXT NOT NULL DEFAULT ''
);

-- Proyección en vivo: borrador que se está llenando desde un celular y se muestra en una pantalla grande.
CREATE TABLE IF NOT EXISTS rit_vivo (
  codigo       TEXT        PRIMARY KEY,
  datos        JSONB       NOT NULL,
  foco         TEXT        NOT NULL DEFAULT '',
  version      INTEGER     NOT NULL DEFAULT 1,
  actualizado  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Celular que controla la pantalla (un solo celular por código; '' = pantalla libre).
ALTER TABLE rit_vivo ADD COLUMN IF NOT EXISTS dueno TEXT NOT NULL DEFAULT '';

-- Catálogos configurables (gerencias, superintendencias, empresas colaboradoras y contratos).
-- `clave` evita duplicados: el valor, o gerencia|valor para las superintendencias.
CREATE TABLE IF NOT EXISTS catalogo (
  id                SERIAL PRIMARY KEY,
  tipo              TEXT NOT NULL CHECK (tipo IN ('gerencia', 'superintendencia', 'eecc', 'contrato')),
  clave             TEXT NOT NULL,
  valor             TEXT NOT NULL,
  gerencia          TEXT NOT NULL DEFAULT '',
  superintendencia  TEXT NOT NULL DEFAULT '',
  empresa           TEXT NOT NULL DEFAULT '',
  servicio          TEXT NOT NULL DEFAULT '',
  UNIQUE (tipo, clave)
);

-- Solicitudes de eliminación hechas por los usuarios: se eliminan solo cuando el administrador aprueba.
CREATE TABLE IF NOT EXISTS solicitud_baja (
  id           SERIAL PRIMARY KEY,
  rit_id       INTEGER     NOT NULL REFERENCES rit(id) ON DELETE CASCADE,
  solicitante  TEXT        NOT NULL,
  motivo       TEXT        NOT NULL,
  estado       TEXT        NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  resuelto_en  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS solicitud_baja_estado_idx ON solicitud_baja (estado, creado_en DESC);
-- Una sola solicitud pendiente por RIT.
CREATE UNIQUE INDEX IF NOT EXISTS solicitud_baja_pendiente_idx ON solicitud_baja (rit_id) WHERE estado = 'pendiente';

-- Ajustes del administrador (p. ej. panel de demostración activo).
CREATE TABLE IF NOT EXISTS ajustes (
  clave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);
