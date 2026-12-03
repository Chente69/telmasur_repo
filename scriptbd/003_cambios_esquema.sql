-- 003_cambios_esquema.sql
-- Propósito: cerrar las brechas B-01 a B-04 y B-06 de estadoActual.md, ya decididas.
-- Autoridad: estadoActual.md secciones 4 y 4.1 (D-02, D-03a, D-03b, D-04, D-07).
-- Carácter: aditivo salvo el ensanche de un tipo. No borra filas ni renombra nada.
-- Idempotente: puede ejecutarse dos veces sin error y sin efecto adicional.
--
-- La tabla está vacía, así que ningún cambio necesita relleno ni normalización
-- de datos previos.

BEGIN;

-- ---------------------------------------------------------------------------
-- B-01 · Claves foráneas de roles_usuario (D-02 = A)
-- usuario_id en cascada: al borrar el usuario desaparecen sus asignaciones,
--   que es la limpieza transaccional de RN-09.
-- role_id en restricción: la base impide borrar un rol todavía asignado,
--   reforzando RF-044 aunque el servicio tenga un descuido.
-- ---------------------------------------------------------------------------

DO $$
BEGIN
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

-- ---------------------------------------------------------------------------
-- B-02 · Unicidad del nombre de rol (D-03a = A, D-03b = A)
-- Índice único funcional sobre upper(nombre): la base rechaza «gestor» si ya
-- existe «GESTOR», incluso con dos peticiones simultáneas.
-- Restricción adicional: el nombre debe estar ya en mayúsculas, de modo que
-- lo almacenado coincida con lo comparado. Es el equivalente en la base a la
-- normalización que hace el servicio.
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS roles_nombre_upper_unk
  ON admin_schema.roles (upper(nombre));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'roles_nombre_en_mayusculas'
      AND connamespace = 'admin_schema'::regnamespace
  ) THEN
    ALTER TABLE admin_schema.roles
      ADD CONSTRAINT roles_nombre_en_mayusculas
      CHECK (nombre = upper(nombre));
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- B-03 y B-04 · Correo (D-04 = A)
-- Se ensancha a 254 caracteres (máximo práctico de una dirección).
-- Se añade unicidad funcional sobre lower(email); «mail_unk» se conserva
-- porque el principio 4 pide cambios aditivos y su coste es despreciable.
-- La validación de formato queda en el servicio, no en un CHECK.
-- ---------------------------------------------------------------------------

ALTER TABLE admin_schema.usuarios
  ALTER COLUMN email TYPE varchar(254);

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_lower_unk
  ON admin_schema.usuarios (lower(email));

-- ---------------------------------------------------------------------------
-- B-06 · Marcas de tiempo (D-07 = A)
-- creado_en y actualizado_en con valor por defecto; un disparador refresca
-- actualizado_en en cada UPDATE real, venga la escritura del ORM, de la
-- semilla o de psql. El patrón se aplica igual a roles por simetría.
--
-- now() devuelve la hora de inicio de la transacción: dos cambios en la misma
-- transacción comparten marca, que es el comportamiento deseado.
-- La cláusula WHEN evita tocar la fecha en actualizaciones que no cambian nada.
-- ---------------------------------------------------------------------------

ALTER TABLE admin_schema.usuarios
  ADD COLUMN IF NOT EXISTS creado_en timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS actualizado_en timestamptz NOT NULL DEFAULT now();

ALTER TABLE admin_schema.roles
  ADD COLUMN IF NOT EXISTS creado_en timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS actualizado_en timestamptz NOT NULL DEFAULT now();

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

COMMIT;
