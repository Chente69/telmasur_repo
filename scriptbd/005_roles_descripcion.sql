-- 005_roles_descripcion.sql
-- Propósito: cubrir RF-042 y RF-043, que exigen una descripción opcional del rol.
-- Autoridad: spec.md v1.1.0, requisitos RF-042 y RF-043.
-- Carácter: aditivo. Columna anulable, sin valor por defecto y sin relleno.
-- Idempotente.
--
-- La longitud de 255 es una elección de diseño, no una imposición de la
-- especificación: el contrato la fijará y, si se prefiere otra, cambiarla es
-- un ALTER trivial.

BEGIN;

ALTER TABLE admin_schema.roles
  ADD COLUMN IF NOT EXISTS descripcion varchar(255) NULL;

COMMENT ON COLUMN admin_schema.roles.descripcion IS
  'descripcion opcional del rol; el nombre del rol ADMIN no es modificable';

COMMIT;
