-- inicializacionBD.sql
-- Propósito: dejar una base PostgreSQL vacía con el esquema admin_schema completo,
--   tal como quedó tras aplicar 001_sequences.sql, 002_limpieza_datos.sql y
--   003_cambios_esquema.sql.
-- Autoridad: estadoActual.md secciones 4 y 5 (decisiones D-01 a D-08 y B-00).
-- Carácter: crea objetos; no borra ni renombra nada. No inserta datos.
--   La semilla de la primera cuenta es responsabilidad de `npm run seed:admin`.
-- Idempotente: puede ejecutarse sobre una base ya inicializada sin error
--   y sin efecto adicional. Los scripts 001 a 003 siguen siendo el historial
--   de lo aplicado a `telmasur`; este archivo es la línea base para bases nuevas.
--
-- Nomenclatura: <tabla>_seq para las secuencias; PostgreSQL pliega a minúsculas
--   los identificadores sin comillas.
-- roles_usuario no lleva secuencia: su clave primaria es compuesta
--   (usuario_id, role_id) y no existe un identificador propio que generar.

BEGIN;

-- ---------------------------------------------------------------------------
-- Esquema
-- ---------------------------------------------------------------------------

CREATE SCHEMA IF NOT EXISTS admin_schema;

COMMENT ON SCHEMA admin_schema IS
  'schema para administracion de usuarios';

-- ---------------------------------------------------------------------------
-- Secuencias, con el mismo tipo que la columna que alimentan.
-- Deben existir antes que las tablas, porque los valores por defecto las citan.
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS admin_schema.roles_seq
  AS smallint
  INCREMENT BY 1
  MINVALUE 1
  NO MAXVALUE
  START WITH 1
  CACHE 1;

CREATE SEQUENCE IF NOT EXISTS admin_schema.usuarios_seq
  AS integer
  INCREMENT BY 1
  MINVALUE 1
  NO MAXVALUE
  START WITH 1
  CACHE 1;

-- ---------------------------------------------------------------------------
-- Tablas
-- Solo columnas y claves primarias: el resto de restricciones se añade más
-- abajo de forma condicional, para que exista un único camino de ejecución
-- tanto en una base vacía como en una ya migrada.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS admin_schema.roles (
  id             smallint    NOT NULL DEFAULT nextval('admin_schema.roles_seq'::regclass),
  nombre         varchar(30) NOT NULL,
  descripcion    varchar(255),
  creado_en      timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT roles_pkey PRIMARY KEY (id)
);

COMMENT ON TABLE admin_schema.roles IS
  'Roles para una vez logeado el usuario darle permisos de acceso a las funcionalidades';

CREATE TABLE IF NOT EXISTS admin_schema.usuarios (
  id               integer      NOT NULL DEFAULT nextval('admin_schema.usuarios_seq'::regclass),
  primer_nombre    varchar(20)  NOT NULL,
  segundo_nombre   varchar(20),
  primer_apellido  varchar(20)  NOT NULL,
  segundo_apellido varchar(20),
  email            varchar(254) NOT NULL,
  clave            varchar(120) NOT NULL,
  esta_activo      boolean      NOT NULL DEFAULT true,
  creado_en        timestamptz  NOT NULL DEFAULT now(),
  actualizado_en   timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT usuarios_pkey PRIMARY KEY (id)
);

COMMENT ON TABLE admin_schema.usuarios IS
  'usuarios del sistema telemarsur';

CREATE TABLE IF NOT EXISTS admin_schema.roles_usuario (
  usuario_id integer  NOT NULL,
  role_id    smallint NOT NULL,
  CONSTRAINT roles_usuario_pkey PRIMARY KEY (usuario_id, role_id)
);

COMMENT ON TABLE admin_schema.roles_usuario IS
  'define los roles de un usuario';

-- ---------------------------------------------------------------------------
-- Ajustes sobre tablas que ya existían antes de este script
-- (no-op cuando la tabla acaba de crearse con la definición de arriba).
-- ---------------------------------------------------------------------------

-- El correo creció de 50 a 254 caracteres.
ALTER TABLE admin_schema.usuarios
  ALTER COLUMN email TYPE varchar(254);

-- Descripción opcional del rol (RF-042 y RF-043).
ALTER TABLE admin_schema.roles
  ADD COLUMN IF NOT EXISTS descripcion varchar(255) NULL;

COMMENT ON COLUMN admin_schema.roles.descripcion IS
  'descripcion opcional del rol; el nombre del rol ADMIN no es modificable';

-- Marcas de tiempo, si la tabla venía de una versión anterior.
ALTER TABLE admin_schema.usuarios
  ADD COLUMN IF NOT EXISTS creado_en timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS actualizado_en timestamptz NOT NULL DEFAULT now();

ALTER TABLE admin_schema.roles
  ADD COLUMN IF NOT EXISTS creado_en timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS actualizado_en timestamptz NOT NULL DEFAULT now();

-- Identificadores autogenerados.
ALTER TABLE admin_schema.roles
  ALTER COLUMN id SET DEFAULT nextval('admin_schema.roles_seq'::regclass);

ALTER TABLE admin_schema.usuarios
  ALTER COLUMN id SET DEFAULT nextval('admin_schema.usuarios_seq'::regclass);

-- La secuencia pertenece a la columna: si la columna desaparece, la secuencia también.
ALTER SEQUENCE admin_schema.roles_seq OWNED BY admin_schema.roles.id;
ALTER SEQUENCE admin_schema.usuarios_seq OWNED BY admin_schema.usuarios.id;

-- ---------------------------------------------------------------------------
-- Restricciones
-- ---------------------------------------------------------------------------

-- Unicidad del nombre de rol sin distinguir mayúsculas: la base rechaza el
-- duplicado aunque dos peticiones lleguen a la vez.
CREATE UNIQUE INDEX IF NOT EXISTS roles_nombre_upper_unk
  ON admin_schema.roles (upper(nombre));

-- Unicidad del correo sin distinguir mayúsculas. El servicio lo guarda en
-- minúsculas; se deja sin CHECK para no rechazar direcciones heredadas.
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_lower_unk
  ON admin_schema.usuarios (lower(email));

DO $$
BEGIN
  -- El nombre se almacena ya en mayúsculas: lo almacenado coincide con lo comparado.
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'roles_nombre_en_mayusculas'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.roles
      ADD CONSTRAINT roles_nombre_en_mayusculas
      CHECK (nombre = upper(nombre));
  END IF;

  -- Unicidad simple del correo. Se conserva porque el principio 4 pide cambios
  -- aditivos y el índice funcional anterior ya cubre el caso sin distinguir caso.
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'mail_unk'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.usuarios
      ADD CONSTRAINT mail_unk UNIQUE (email);
  END IF;

  -- Claves foráneas asimétricas: el borrado del usuario arrastra sus
  -- asignaciones (RN-09); el borrado de un rol en uso queda bloqueado (RF-044).
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'roles_usuario_usuario_id_fkey'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.roles_usuario
      ADD CONSTRAINT roles_usuario_usuario_id_fkey
      FOREIGN KEY (usuario_id) REFERENCES admin_schema.usuarios (id)
      ON DELETE CASCADE
      ON UPDATE RESTRICT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'roles_usuario_role_id_fkey'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.roles_usuario
      ADD CONSTRAINT roles_usuario_role_id_fkey
      FOREIGN KEY (role_id) REFERENCES admin_schema.roles (id)
      ON DELETE RESTRICT
      ON UPDATE RESTRICT;
  END IF;
END
$$;

COMMENT ON CONSTRAINT mail_unk ON admin_schema.usuarios IS
  'el correo solo puede estar una vez registrado';

-- ---------------------------------------------------------------------------
-- Marcas de tiempo automáticas
-- El disparador refresca actualizado_en en cada UPDATE real, venga la escritura
-- del ORM, de la semilla o de psql. now() devuelve la hora de inicio de la
-- transacción, de modo que dos cambios de la misma transacción comparten marca.
-- La cláusula WHEN evita tocar la fecha en actualizaciones que no cambian nada.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION admin_schema.fijar_actualizado_en()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.actualizado_en := now();
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS usuarios_fijar_actualizado_en ON admin_schema.usuarios;
CREATE TRIGGER usuarios_fijar_actualizado_en
  BEFORE UPDATE ON admin_schema.usuarios
  FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION admin_schema.fijar_actualizado_en();

DROP TRIGGER IF EXISTS roles_fijar_actualizado_en ON admin_schema.roles;
CREATE TRIGGER roles_fijar_actualizado_en
  BEFORE UPDATE ON admin_schema.roles
  FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION admin_schema.fijar_actualizado_en();

-- ---------------------------------------------------------------------------
-- Estado de la cuenta y tokens (corresponde a 004_tokens_y_bloqueo.sql)
-- El umbral de intentos y la duración del bloqueo viven en el servicio.
-- ---------------------------------------------------------------------------

ALTER TABLE admin_schema.usuarios
  ADD COLUMN IF NOT EXISTS debe_cambiar_contrasena boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS intentos_fallidos smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bloqueado_hasta timestamptz NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'usuarios_intentos_fallidos_no_negativos'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.usuarios
      ADD CONSTRAINT usuarios_intentos_fallidos_no_negativos
      CHECK (intentos_fallidos >= 0);
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS admin_schema.tokens_renovacion (
  id                uuid        NOT NULL DEFAULT gen_random_uuid(),
  usuario_id        integer     NOT NULL,
  familia_id        uuid        NOT NULL,
  token_hash        bytea       NOT NULL,
  creado_en         timestamptz NOT NULL DEFAULT now(),
  expira_en         timestamptz NOT NULL,
  consumido_en      timestamptz,
  revocado_en       timestamptz,
  motivo_revocacion varchar(30),
  CONSTRAINT tokens_renovacion_pkey PRIMARY KEY (id),
  CONSTRAINT tokens_renovacion_token_hash_unk UNIQUE (token_hash),
  CONSTRAINT tokens_renovacion_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES admin_schema.usuarios (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT tokens_renovacion_motivo_valido
    CHECK (motivo_revocacion IS NULL OR motivo_revocacion IN (
      'REUTILIZACION',
      'CIERRE_SESION',
      'CAMBIO_CONTRASENA',
      'RESTABLECIMIENTO'
    )),
  CONSTRAINT tokens_renovacion_revocado_con_motivo
    CHECK ((revocado_en IS NULL) = (motivo_revocacion IS NULL))
);

CREATE INDEX IF NOT EXISTS tokens_renovacion_usuario_id_idx
  ON admin_schema.tokens_renovacion (usuario_id);

CREATE INDEX IF NOT EXISTS tokens_renovacion_familia_id_idx
  ON admin_schema.tokens_renovacion (familia_id);

CREATE INDEX IF NOT EXISTS tokens_renovacion_expira_en_idx
  ON admin_schema.tokens_renovacion (expira_en);

COMMENT ON TABLE admin_schema.tokens_renovacion IS
  'tokens de refresco emitidos; se guarda solo el resumen SHA-256';

COMMENT ON COLUMN admin_schema.tokens_renovacion.familia_id IS
  'cadena de rotaciones de una misma sesion; revocarla cierra la sesion completa';

CREATE TABLE IF NOT EXISTS admin_schema.tokens_restablecimiento (
  id            uuid        NOT NULL DEFAULT gen_random_uuid(),
  usuario_id    integer     NOT NULL,
  token_hash    bytea       NOT NULL,
  creado_en     timestamptz NOT NULL DEFAULT now(),
  expira_en     timestamptz NOT NULL,
  usado_en      timestamptz,
  invalidado_en timestamptz,
  CONSTRAINT tokens_restablecimiento_pkey PRIMARY KEY (id),
  CONSTRAINT tokens_restablecimiento_token_hash_unk UNIQUE (token_hash),
  CONSTRAINT tokens_restablecimiento_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES admin_schema.usuarios (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT tokens_restablecimiento_un_solo_estado
    CHECK (NOT (usado_en IS NOT NULL AND invalidado_en IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS tokens_restablecimiento_usuario_id_idx
  ON admin_schema.tokens_restablecimiento (usuario_id);

CREATE INDEX IF NOT EXISTS tokens_restablecimiento_expira_en_idx
  ON admin_schema.tokens_restablecimiento (expira_en);

COMMENT ON TABLE admin_schema.tokens_restablecimiento IS
  'tokens de restablecimiento de contrasena; un solo uso y 45 minutos';

-- ---------------------------------------------------------------------------
-- Comprobación final: el script informa de lo que ha quedado, sin abortar.
-- ---------------------------------------------------------------------------

SELECT 'columnas' AS objeto, count(*)::text AS total
  FROM information_schema.columns WHERE table_schema = 'admin_schema'
UNION ALL
SELECT 'restricciones', count(*)::text
  FROM pg_constraint WHERE connamespace = 'admin_schema'::regnamespace
UNION ALL
SELECT 'indices', count(*)::text
  FROM pg_indexes WHERE schemaname = 'admin_schema'
UNION ALL
SELECT 'disparadores', count(*)::text
  FROM pg_trigger t
  WHERE NOT t.tgisinternal
    AND t.tgrelid IN (
      SELECT c.oid FROM pg_class c
      WHERE c.relnamespace = 'admin_schema'::regnamespace
    )
UNION ALL
SELECT 'secuencias', count(*)::text
  FROM pg_class
  WHERE relkind = 'S' AND relnamespace = 'admin_schema'::regnamespace
UNION ALL
SELECT 'filas en usuarios', count(*)::text FROM admin_schema.usuarios;

COMMIT;
