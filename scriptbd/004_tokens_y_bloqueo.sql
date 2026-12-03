-- 004_tokens_y_bloqueo.sql
-- Propósito: añadir a admin_schema el estado de bloqueo de la cuenta, el cambio
--   obligatorio de contraseña y las dos tablas de tokens que exige la especificación.
-- Autoridad: estadoActual.md secciones 4 y 4.1 (D-10, D-11, D-12).
-- Carácter: aditivo. Crea columnas y tablas; no borra ni renombra nada.
-- Idempotente: puede ejecutarse dos veces sin error y sin efecto adicional.
--
-- Nada de esto se ve en el contrato: los identificadores y los resúmenes son
-- internos. Lo que el contrato documenta son los comportamientos decididos:
--   · varias sesiones simultáneas y cierre por familia;
--   · cambio de contraseña revoca las demás familias;
--   · restablecimiento revoca todas;
--   · token de refresco reutilizado: 401 genérico y familia revocada.

BEGIN;

-- ---------------------------------------------------------------------------
-- D-10 · Estado de la cuenta
-- El umbral de 3 intentos y los 15 minutos viven en el servicio: la base solo
-- garantiza que el contador no sea negativo. Así, cambiar la política no exige
-- tocar el esquema.
-- debe_cambiar_contrasena nace en true porque toda cuenta la crea un ADMIN con
-- una contraseña temporal, incluida la de la semilla.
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

-- ---------------------------------------------------------------------------
-- D-11 · Tokens de renovación
-- Se guarda el SHA-256 del token opaco, nunca el token. Una copia de la base
-- no permite suplantar a nadie.
-- familia_id agrupa la cadena de rotaciones: revocar la familia cierra esa
-- sesión completa, y un token ya consumido que reaparece delata su reutilización.
-- consumido_en (rotado) y revocado_en (anulado) son estados distintos.
-- ---------------------------------------------------------------------------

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
  -- Una revocación sin motivo, o un motivo sin revocación, sería un registro
  -- incoherente para el análisis de incidentes.
  CONSTRAINT tokens_renovacion_revocado_con_motivo
    CHECK ((revocado_en IS NULL) = (motivo_revocacion IS NULL))
);

CREATE INDEX IF NOT EXISTS tokens_renovacion_usuario_id_idx
  ON admin_schema.tokens_renovacion (usuario_id);

CREATE INDEX IF NOT EXISTS tokens_renovacion_familia_id_idx
  ON admin_schema.tokens_renovacion (familia_id);

-- Para la purga periódica de tokens vencidos (PA-12 de clarify.md).
CREATE INDEX IF NOT EXISTS tokens_renovacion_expira_en_idx
  ON admin_schema.tokens_renovacion (expira_en);

COMMENT ON TABLE admin_schema.tokens_renovacion IS
  'tokens de refresco emitidos; se guarda solo el resumen SHA-256';

COMMENT ON COLUMN admin_schema.tokens_renovacion.familia_id IS
  'cadena de rotaciones de una misma sesion; revocarla cierra la sesion completa';

-- ---------------------------------------------------------------------------
-- D-12 · Tokens de restablecimiento
-- Un solo uso y 45 minutos. Al solicitar uno nuevo se invalidan los anteriores
-- no usados, de modo que solo hay un enlace vivo por usuario.
-- usado_en e invalidado_en son excluyentes: un token no puede haberse usado y
-- haberse anulado a la vez.
-- ---------------------------------------------------------------------------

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

COMMIT;
