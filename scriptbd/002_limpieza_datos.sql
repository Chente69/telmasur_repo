-- 002_limpieza_datos.sql
-- Propósito: dejar admin_schema sin filas para arrancar de cero (decisión B-00 = A).
-- Autoridad: estadoActual.md, sección 4.1.
-- Carácter: DESTRUCTIVO sobre los datos. No toca el esquema ni los objetos.
-- Ejecución: una sola vez, con respaldo previo.
--
-- Respaldo tomado antes de ejecutar este script:
--   C:\localData\telmasur\respaldos\admin_schema_2026-12-02.sql
--   (fuera del repositorio, porque contiene la credencial heredada en claro)
--
-- RESTART IDENTITY devuelve a su valor inicial las secuencias propiedad de
-- estas tablas (roles_seq y usuarios_seq), de modo que la primera cuenta
-- creada reciba el identificador 1.
--
-- roles_usuario se incluye primero por claridad de lectura, aunque sin claves
-- foráneas el orden es indiferente.

BEGIN;

TRUNCATE TABLE
  admin_schema.roles_usuario,
  admin_schema.usuarios,
  admin_schema.roles
RESTART IDENTITY;

COMMIT;
