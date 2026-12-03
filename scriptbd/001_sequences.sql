-- 001_sequences.sql
-- Propósito: dotar de identificadores autogenerados a las tablas que hoy no los tienen.
-- Autoridad: specs/001-autenticacion-usuarios/modelo-datos.md (pendiente) y ADR-0001.
-- Carácter: aditivo. No borra ni renombra nada. Idempotente.
--
-- Nomenclatura: <tabla>_seq. PostgreSQL pliega a minúsculas los identificadores
-- sin comillas, de modo que «roles_SEQ» se almacena como «roles_seq».
--
-- roles_usuario no recibe secuencia: su clave primaria es compuesta
-- (usuario_id, role_id) y no existe un identificador propio que generar.

BEGIN;

-- Secuencias con el mismo tipo que la columna que alimentan.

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

-- La secuencia pertenece a la columna: si la columna desaparece, la secuencia también.

ALTER SEQUENCE admin_schema.roles_seq OWNED BY admin_schema.roles.id;
ALTER SEQUENCE admin_schema.usuarios_seq OWNED BY admin_schema.usuarios.id;

-- Valores por defecto.

ALTER TABLE admin_schema.roles
  ALTER COLUMN id SET DEFAULT nextval('admin_schema.roles_seq'::regclass);

ALTER TABLE admin_schema.usuarios
  ALTER COLUMN id SET DEFAULT nextval('admin_schema.usuarios_seq'::regclass);

-- Arranque por encima del máximo existente para no colisionar con las filas actuales.
-- El tercer argumento en false indica que el próximo nextval devuelve ese valor.

SELECT setval(
  'admin_schema.roles_seq',
  GREATEST((SELECT COALESCE(MAX(id), 0) FROM admin_schema.roles), 0) + 1,
  false
);

SELECT setval(
  'admin_schema.usuarios_seq',
  GREATEST((SELECT COALESCE(MAX(id), 0) FROM admin_schema.usuarios), 0) + 1,
  false
);

COMMIT;
