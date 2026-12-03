# Modelo de datos — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.1.0 |
| Estado | Borrador para revisión |
| Fecha | 2026-12-02 |
| Autoridad | Subordinado a `docs/constitucion.md` v1.1.1 y a `spec.md` v1.2.1 |
| Base de datos | PostgreSQL 18.6, base `telmasur`, esquema `admin_schema` |
| Creación desde cero | `scriptbd/inicializacionBD.sql` |

---

## 1. Propósito

Este documento fija el esquema físico que la aplicación usa. Contesta tres preguntas:

1. **Qué hay**: tablas, columnas, tipos, restricciones, índices y disparadores, tal como están en la base.
2. **Qué significa cada campo**: el diccionario de datos, con su correspondencia en el dominio.
3. **Dónde vive cada regla**: qué garantiza la base y qué decide el servicio.

No repite la especificación. Cuando una regla ya está en `spec.md`, aquí solo se dice qué objeto la soporta y con qué identificador se cita.

## 2. Convenciones

| Tema | Convención |
|---|---|
| Esquema | Todo vive en `admin_schema`. Nunca se asume en el `search_path`: los scripts lo califican siempre |
| Identificadores | Sin comillas y en minúsculas. PostgreSQL pliega mayúsculas, así que `roles_SEQ` acabaría llamándose `roles_seq` |
| Secuencias | `<tabla>_seq`, con el mismo tipo que la columna que alimentan |
| Claves primarias | `<tabla>_pkey` |
| Claves foráneas | `<tabla>_<columna>_fkey` |
| Restricciones `CHECK` | `<tabla>_<regla>` |
| Índices funcionales | `<tabla>_<columna>_<función>_unk` |
| Nombres heredados | Se conservan tal cual aunque no sigan la convención: `mail_unk` y las columnas `email` y `clave` |
| Fechas | `timestamptz`, en UTC. La conversión a ISO 8601 es del contrato (RNF-010) |
| Texto | `varchar(n)` con longitud explícita; no se usa `text` salvo justificación |

**Nomenclatura bilingüe.** Las columnas `email` y `clave` conservan su nombre original; el dominio las llama `correo` y `claveHash`. El resto de los objetos usa español; `token_hash` es la excepción, por ser un término técnico sin traducción útil. La correspondencia con los campos del contrato se fija en `contracts/openapi.yaml`; el punto abierto está en la sección 9.

## 3. Esquema

### 3.1 Relaciones

```
                    ┌─────────────┐
                    │    roles    │
                    │ id (PK)     │
                    │ nombre  uq* │
                    │ descripcion │
                    └──────┬──────┘
                           │ 1
                           │
                           │ N
                    ┌──────┴───────────┐
                    │  roles_usuario   │
                    │ usuario_id (PK)  │──┐
                    │ role_id    (PK)  │  │
                    └──────────────────┘  │
                                          │ N
                                          │
                    ┌─────────────────────┴──┐
                    │        usuarios        │
                    │ id (PK)                │
                    │ email  uq*             │
                    │ ...                    │
                    └───┬────────────────┬───┘
                        │ 1              │ 1
                        │                │
                        │ N              │ N
              ┌─────────┴────────┐  ┌────┴───────────────────┐
              │ tokens_renovacion│  │ tokens_restablecimiento│
              │ id (PK)          │  │ id (PK)                │
              │ familia_id       │  │ usado_en               │
              │ token_hash uq    │  │ invalidado_en          │
              └──────────────────┘  └────────────────────────┘

uq* = unicidad funcional sin distinguir mayúsculas
Las FK de roles_usuario y de ambas tablas de tokens apuntan a sus padres con
ON DELETE CASCADE; roles_usuario.role_id es la única con RESTRICT.
```

### 3.2 DDL

Equivalente al que produce `scriptbd/inicializacionBD.sql`. Aquí las restricciones se muestran en línea para poder leerlas de un tirón; en el script se añaden de forma condicional para que la ejecución sea idempotente.

```sql
CREATE SCHEMA admin_schema;
COMMENT ON SCHEMA admin_schema IS 'schema para administracion de usuarios';

CREATE SEQUENCE admin_schema.roles_seq    AS smallint START WITH 1;
CREATE SEQUENCE admin_schema.usuarios_seq AS integer  START WITH 1;

CREATE TABLE admin_schema.roles (
  id             smallint     NOT NULL DEFAULT nextval('admin_schema.roles_seq'),
  nombre         varchar(30)  NOT NULL,
  descripcion    varchar(255),
  creado_en      timestamptz  NOT NULL DEFAULT now(),
  actualizado_en timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT roles_pkey PRIMARY KEY (id),
  CONSTRAINT roles_nombre_en_mayusculas CHECK (nombre = upper(nombre))
);
CREATE UNIQUE INDEX roles_nombre_upper_unk ON admin_schema.roles (upper(nombre));

CREATE TABLE admin_schema.usuarios (
  id                      integer      NOT NULL DEFAULT nextval('admin_schema.usuarios_seq'),
  primer_nombre           varchar(20)  NOT NULL,
  segundo_nombre          varchar(20),
  primer_apellido         varchar(20)  NOT NULL,
  segundo_apellido        varchar(20),
  email                   varchar(254) NOT NULL,
  clave                   varchar(120) NOT NULL,
  esta_activo             boolean      NOT NULL DEFAULT true,
  creado_en               timestamptz  NOT NULL DEFAULT now(),
  actualizado_en          timestamptz  NOT NULL DEFAULT now(),
  debe_cambiar_contrasena boolean      NOT NULL DEFAULT true,
  intentos_fallidos       smallint     NOT NULL DEFAULT 0,
  bloqueado_hasta         timestamptz,
  CONSTRAINT usuarios_pkey PRIMARY KEY (id),
  CONSTRAINT usuarios_intentos_fallidos_no_negativos CHECK (intentos_fallidos >= 0),
  CONSTRAINT mail_unk UNIQUE (email)
);
CREATE UNIQUE INDEX usuarios_email_lower_unk ON admin_schema.usuarios (lower(email));

CREATE TABLE admin_schema.roles_usuario (
  usuario_id integer  NOT NULL,
  role_id    smallint NOT NULL,
  CONSTRAINT roles_usuario_pkey PRIMARY KEY (usuario_id, role_id),
  CONSTRAINT roles_usuario_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES admin_schema.usuarios (id)
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT roles_usuario_role_id_fkey
    FOREIGN KEY (role_id) REFERENCES admin_schema.roles (id)
    ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE TABLE admin_schema.tokens_renovacion (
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
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT tokens_renovacion_motivo_valido
    CHECK (motivo_revocacion IS NULL OR motivo_revocacion IN (
      'REUTILIZACION', 'CIERRE_SESION', 'CAMBIO_CONTRASENA', 'RESTABLECIMIENTO')),
  CONSTRAINT tokens_renovacion_revocado_con_motivo
    CHECK ((revocado_en IS NULL) = (motivo_revocacion IS NULL))
);
CREATE INDEX tokens_renovacion_usuario_id_idx ON admin_schema.tokens_renovacion (usuario_id);
CREATE INDEX tokens_renovacion_familia_id_idx ON admin_schema.tokens_renovacion (familia_id);
CREATE INDEX tokens_renovacion_expira_en_idx  ON admin_schema.tokens_renovacion (expira_en);

CREATE TABLE admin_schema.tokens_restablecimiento (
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
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT tokens_restablecimiento_un_solo_estado
    CHECK (NOT (usado_en IS NOT NULL AND invalidado_en IS NOT NULL))
);
CREATE INDEX tokens_restablecimiento_usuario_id_idx ON admin_schema.tokens_restablecimiento (usuario_id);
CREATE INDEX tokens_restablecimiento_expira_en_idx  ON admin_schema.tokens_restablecimiento (expira_en);
```

### 3.3 Volumen

**5 tablas**, **36 columnas**, **44 restricciones**, **15 índices**, **2 disparadores**, **2 secuencias** y **1 función** (`admin_schema.fijar_actualizado_en`, que refresca `actualizado_en` en `roles` y `usuarios`). Única extensión: `plpgsql`.

Filas: **0** en las cinco tablas. Las secuencias `roles_seq` y `usuarios_seq` están en **1** (`is_called = false`), así que la primera cuenta recibe el `id` 1.

## 4. Diccionario de datos

### 4.1 `roles`

| Columna | Tipo | Nulo | Defecto | Descripción |
|---|---|---|---|---|
| `id` | `smallint` | No | `nextval(roles_seq)` | Identificador interno |
| `nombre` | `varchar(30)` | No | — | Nombre del rol, siempre en mayúsculas |
| `descripcion` | `varchar(255)` | Sí | `NULL` | Texto libre para el administrador |
| `creado_en` | `timestamptz` | No | `now()` | Alta |
| `actualizado_en` | `timestamptz` | No | `now()` | Última modificación real |

| Restricción o índice | Definición | Para qué |
|---|---|---|
| `roles_pkey` | `PRIMARY KEY (id)` | Identidad |
| `roles_nombre_upper_unk` | `UNIQUE (upper(nombre))` | RF-042: nombre único sin distinguir mayúsculas |
| `roles_nombre_en_mayusculas` | `CHECK (nombre = upper(nombre))` | Que lo guardado coincida con lo comparado |
| `roles_fijar_actualizado_en` | `BEFORE UPDATE ... WHEN (OLD.* IS DISTINCT FROM NEW.*)` | Refrescar `actualizado_en` |

`smallint` alcanza 32 767 roles: suficiente para un catálogo de permisos.

### 4.2 `usuarios`

| Columna | Tipo | Nulo | Defecto | Descripción |
|---|---|---|---|---|
| `id` | `integer` | No | `nextval(usuarios_seq)` | Identificador interno |
| `primer_nombre` | `varchar(20)` | No | — | Primer nombre |
| `segundo_nombre` | `varchar(20)` | Sí | `NULL` | Segundo nombre |
| `primer_apellido` | `varchar(20)` | No | — | Primer apellido |
| `segundo_apellido` | `varchar(20)` | Sí | `NULL` | Segundo apellido |
| `email` | `varchar(254)` | No | — | Correo, guardado en minúsculas y sin espacios exteriores |
| `clave` | `varchar(120)` | No | — | Cadena Argon2id completa, incluidos sal y parámetros |
| `esta_activo` | `boolean` | No | `true` | Cuenta habilitada |
| `creado_en` | `timestamptz` | No | `now()` | Alta |
| `actualizado_en` | `timestamptz` | No | `now()` | Última modificación real |
| `debe_cambiar_contrasena` | `boolean` | No | `true` | Bloqueo de operaciones hasta cambiar la temporal |
| `intentos_fallidos` | `smallint` | No | `0` | Fallos consecutivos desde el último acierto |
| `bloqueado_hasta` | `timestamptz` | Sí | `NULL` | Fin del bloqueo temporal; `NULL` si no hay |

| Restricción o índice | Definición | Para qué |
|---|---|---|
| `usuarios_pkey` | `PRIMARY KEY (id)` | Identidad |
| `mail_unk` | `UNIQUE (email)` | Nombre heredado; se conserva por el principio 4 |
| `usuarios_email_lower_unk` | `UNIQUE (lower(email))` | RF-032 y RN-06 |
| `usuarios_intentos_fallidos_no_negativos` | `CHECK (intentos_fallidos >= 0)` | Integridad del contador |
| `usuarios_fijar_actualizado_en` | `BEFORE UPDATE ... WHEN (...)` | Refrescar `actualizado_en` |

`clave varchar(120)` es holgado a propósito: una cadena Argon2id con sal y parámetros ronda los 97 caracteres, así que 120 deja margen para cambiar de parámetros sin migrar la columna.

`varchar(20)` en los cuatro campos de nombre es corto para nombres compuestos. Ampliarlo es aditivo y no urgente; está anotado en la sección 9.

### 4.3 `roles_usuario`

| Columna | Tipo | Nulo | Descripción |
|---|---|---|---|
| `usuario_id` | `integer` | No | Usuario asignado |
| `role_id` | `smallint` | No | Rol asignado |

| Restricción | Definición | Para qué |
|---|---|---|
| `roles_usuario_pkey` | `PRIMARY KEY (usuario_id, role_id)` | Impide la asignación duplicada |
| `roles_usuario_usuario_id_fkey` | `FOREIGN KEY ... ON DELETE CASCADE` | RN-09 y RF-036: el borrado arrastra las asignaciones |
| `roles_usuario_role_id_fkey` | `FOREIGN KEY ... ON DELETE RESTRICT` | RF-044 y RN-04: no se borra un rol en uso |

La asimetría es deliberada. El usuario es el dueño del dato: si desaparece, sus asignaciones no significan nada. El rol es un catálogo: su borrado debe fallar mientras alguien lo use, para que el error se vea como conflicto y no como una pérdida silenciosa.

### 4.4 `tokens_renovacion`

| Columna | Tipo | Nulo | Defecto | Descripción |
|---|---|---|---|---|
| `id` | `uuid` | No | `gen_random_uuid()` | Identidad interna; nunca sale de la base |
| `usuario_id` | `integer` | No | — | Dueño del token |
| `familia_id` | `uuid` | No | — | Cadena de rotaciones de una misma sesión |
| `token_hash` | `bytea` | No | — | SHA-256 del token opaco (32 bytes) |
| `creado_en` | `timestamptz` | No | `now()` | Emisión |
| `expira_en` | `timestamptz` | No | — | Caducidad, 7 días desde la emisión (RF-009) |
| `consumido_en` | `timestamptz` | Sí | `NULL` | Momento en que se rotó |
| `revocado_en` | `timestamptz` | Sí | `NULL` | Momento en que se anuló |
| `motivo_revocacion` | `varchar(30)` | Sí | `NULL` | Uno del catálogo cerrado |

Estados posibles de una fila:

| `consumido_en` | `revocado_en` | Significado |
|---|---|---|
| `NULL` | `NULL` | Vivo y utilizable |
| fecha | `NULL` | Rotado: si reaparece, es reutilización (RF-011) |
| `NULL` | fecha | Anulado antes de usarse: cierre de sesión, cambio o restablecimiento |
| fecha | fecha | No debería ocurrir; el servicio no lo produce |

Catálogo de motivos: `REUTILIZACION`, `CIERRE_SESION`, `CAMBIO_CONTRASENA`, `RESTABLECIMIENTO`. Añadir uno nuevo exige `ALTER TABLE`; es el precio de que los registros de seguridad sean agrupables sin normalizar texto.

Índices: por `usuario_id` (revocar todas las sesiones de un usuario), por `familia_id` (revocar una cadena) y por `expira_en` (purga programada).

### 4.5 `tokens_restablecimiento`

| Columna | Tipo | Nulo | Defecto | Descripción |
|---|---|---|---|---|
| `id` | `uuid` | No | `gen_random_uuid()` | Identidad interna |
| `usuario_id` | `integer` | No | — | Dueño del token |
| `token_hash` | `bytea` | No | — | SHA-256 del token enviado por correo |
| `creado_en` | `timestamptz` | No | `now()` | Solicitud |
| `expira_en` | `timestamptz` | No | — | Caducidad, 45 minutos (RF-021) |
| `usado_en` | `timestamptz` | Sí | `NULL` | Consumido correctamente |
| `invalidado_en` | `timestamptz` | Sí | `NULL` | Anulado sin usarse |

`usado_en` e `invalidado_en` son excluyentes: un token consumido no puede además anularse. La política de un solo enlace vivo por usuario se implementa anulando los pendientes al emitir uno nuevo (D-12 = A).

Índices: por `usuario_id` y por `expira_en`.

## 5. Dónde vive cada regla

Separar lo que la base puede garantizar de lo que solo el servicio puede decidir evita dos errores: duplicar validaciones que ya son constraint y confiar en la base para reglas que necesitan leer varias filas.

### 5.1 Garantizado por la base

| Regla | Objeto |
|---|---|
| Correo único sin distinguir mayúsculas (RF-032, RN-06) | `usuarios_email_lower_unk` |
| Nombre de rol único sin distinguir mayúsculas (RF-042) | `roles_nombre_upper_unk` |
| Nombre de rol en mayúsculas (D-03b) | `roles_nombre_en_mayusculas` |
| Contador de fallos no negativo (RF-005) | `usuarios_intentos_fallidos_no_negativos` |
| Un rol en uso no se puede borrar (RF-044, RN-04) | `roles_usuario_role_id_fkey` con `RESTRICT` |
| No se asignan roles a usuarios inexistentes (RF-047) | `roles_usuario_usuario_id_fkey` |
| Borrado de usuario arrastra roles y tokens (RF-036, RN-09) | Ambas FK con `CASCADE` |
| Revocación coherente con su motivo | `tokens_renovacion_revocado_con_motivo` |
| Token de restablecimiento en un solo estado | `tokens_restablecimiento_un_solo_estado` |
| Identificadores sin colisión concurrente | Secuencias y `DEFAULT nextval(...)` |
| Fecha de modificación fiable | Disparador `fijar_actualizado_en` |

### 5.2 Garantizado por el servicio

| Regla | Por qué no puede vivir en la base |
|---|---|
| Bloqueo tras 3 fallos durante 15 minutos (RF-005, RF-006) | El umbral y la duración son política, no estructura; cambiarlos no debe exigir DDL |
| Siempre existe un administrador activo (RF-038, RN-03) | Requiere contar filas y bloquear, con `SELECT ... FOR UPDATE` dentro de la transacción |
| Un usuario no se borra ni desactiva a sí mismo (RF-037, RN-02) | Depende del solicitante, que la base no conoce |
| El nombre del rol `ADMIN` no cambia (RF-043) | Regla de negocio sobre un valor concreto |
| Contraseña distinta de la actual (RF-017) | Requiere comparar con el hash, que la base no sabe interpretar |
| Política de contraseñas (RN-05) | Validación de entrada, no de almacenamiento |
| Errores genéricos de autenticación (RF-003, RN-07) | Es una decisión de respuesta HTTP |
| Roles releídos en operaciones destructivas (RF-049, RN-10) | Depende del flujo, no del almacenamiento |
| Revocación en cascada al desactivar (RF-035) | Es una operación de negocio sobre varias filas |
| Ventana de 25 minutos del token ya emitido (C-05) | Consecuencia de un JWT sin estado, no del esquema |

## 6. Mapeo a la capa de dominio

La regla de dependencias de `ADR-0002` prohíbe que los tipos del ORM crucen los puertos. Este es el vocabulario del dominio, independiente de Prisma.

| Tabla | Entidad | Campos del dominio |
|---|---|---|
| `roles` | `Rol` | `id`, `nombre`, `descripcion`, `creadoEn`, `actualizadoEn` |
| `usuarios` | `Usuario` | `id`, `primerNombre`, `segundoNombre`, `primerApellido`, `segundoApellido`, `correo`, `claveHash`, `estaActivo`, `creadoEn`, `actualizadoEn`, `debeCambiarContrasena`, `intentosFallidos`, `bloqueadoHasta` |
| `roles_usuario` | `AsignacionRol` | `usuarioId`, `rolId` |
| `tokens_renovacion` | `TokenRenovacion` | `id`, `usuarioId`, `familiaId`, `hash`, `creadoEn`, `expiraEn`, `consumidoEn`, `revocadoEn`, `motivoRevocacion` |
| `tokens_restablecimiento` | `TokenRestablecimiento` | `id`, `usuarioId`, `hash`, `creadoEn`, `expiraEn`, `usadoEn`, `invalidadoEn` |

Renombres entre columna y dominio: `email` → `correo` y `clave` → `claveHash`. El segundo es deliberado: el nombre de la columna no debe sugerir que guarda la contraseña.

### 6.1 Tipos de Prisma previstos

| PostgreSQL | Prisma | Matiz |
|---|---|---|
| `smallint` | `Int @db.SmallInt` | El dominio lo trata como `number` |
| `integer` | `Int` | — |
| `varchar(n)` | `String @db.VarChar(n)` | La longitud se valida también en el contrato |
| `boolean` | `Boolean` | — |
| `timestamptz` | `DateTime @db.Timestamptz(6)` | Siempre UTC |
| `bytea` | `Bytes` | El servicio calcula el SHA-256; el ORM solo transporta |
| `uuid` | `String @db.Uuid` | Con `@default(dbgenerated("gen_random_uuid()"))`, porque el defecto vive en la base |

Dos advertencias para la rebanada S0, cuando se genere el cliente:

- **Prisma no representa `CHECK` ni índices funcionales.** Si se genera el esquema con `prisma db pull`, esas reglas no aparecen y un `migrate dev` posterior podría intentar eliminarlas. La fuente de verdad es `scriptbd/`; la línea base de Prisma debe crearse con `migrate diff` y marcarse como aplicada, no dejando que Prisma reescriba el esquema.
- **`mail_unk` es redundante** con `usuarios_email_lower_unk`. Se conserva a propósito; Prisma la verá como un único más.

## 7. Ciclo de vida del dato

| Situación | Efecto en la base |
|---|---|
| Inicio de sesión correcto | Se crea una familia nueva de `tokens_renovacion` y se reinician `intentos_fallidos` y `bloqueado_hasta` |
| Fallo de contraseña | `intentos_fallidos + 1`; al tercero, `bloqueado_hasta = now() + 15 min` |
| Renovación | La fila anterior recibe `consumido_en` y se inserta una nueva con la misma `familia_id` |
| Token ya consumido presentado | Toda la familia recibe `revocado_en` y `motivo_revocacion = 'REUTILIZACION'` |
| Cierre de sesión | La familia recibe `revocado_en` y `motivo_revocacion = 'CIERRE_SESION'` |
| Cambio de contraseña | Las demás familias, `'CAMBIO_CONTRASENA'`; los restablecimientos pendientes, `invalidado_en` |
| Restablecimiento | Todas las familias, `'RESTABLECIMIENTO'`; los demás tokens de restablecimiento, `invalidado_en` |
| Desactivación de usuario (RF-035) | Igual que el restablecimiento, sin tocar `esta_activo` de otros |
| Borrado de usuario (RF-036) | `ON DELETE CASCADE` arrastra asignaciones y ambos tipos de token |

**Purga (PA-12 de `clarify.md`).** Tarea diaria que elimina filas con `expira_en < now() - interval '30 days'` en ambas tablas. Los índices por `expira_en` existen para eso. No se purga nada que siga siendo útil para investigar un incidente dentro de esa ventana.

## 8. Operación

### 8.1 Creación

Una base nueva se crea con una sola ejecución de `scriptbd/inicializacionBD.sql`, que es idempotente y no inserta datos. La primera cuenta la crea `npm run seed:admin`, que además crea el rol `ADMIN`: la tabla de roles arranca vacía.

### 8.2 Verificación

```sql
-- Volumen esperado
SELECT count(*) AS columnas FROM information_schema.columns WHERE table_schema = 'admin_schema';   -- 36
SELECT count(*) AS restricciones FROM pg_constraint WHERE connamespace = 'admin_schema'::regnamespace; -- 44
SELECT count(*) AS indices FROM pg_indexes WHERE schemaname = 'admin_schema';                      -- 15
SELECT count(*) AS disparadores FROM pg_trigger t WHERE NOT t.tgisinternal
  AND t.tgrelid IN (SELECT oid FROM pg_class WHERE relnamespace = 'admin_schema'::regnamespace);    -- 2
```

Y la prueba fuerte, que no depende de contar:

```powershell
pg_dump -n admin_schema --schema-only telmasur            > a.sql
pg_dump -n admin_schema --schema-only telmasur_init_prueba > b.sql
```

Los dos volcados deben coincidir línea a línea: **180 líneas comparables, sin diferencias**.

### 8.3 Idempotencia

El script de creación puede ejecutarse dos veces sin error y sin efecto adicional: `CREATE ... IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION` y bloques `DO` que consultan el catálogo antes de añadir restricciones.

## 9. Riesgos y límites conocidos

| # | Asunto | Estado |
|---|---|---|
| R-01 | El correo no se fuerza a minúsculas en la base (D-09 = A) | Aceptado: el servicio normaliza y el índice funcional impide duplicados |
| R-02 | `mail_unk` duplica el trabajo del índice funcional | Aceptado por el principio 4 |
| R-03 | `varchar(20)` en los cuatro campos de nombre | Anotado; ampliarlo es aditivo y puede decidirse al fijar el contrato |
| R-04 | Umbral de 3 fallos y 15 minutos en el servicio | Deliberado: cambiarlos no exige DDL |
| R-05 | El token de acceso sigue válido hasta 25 minutos tras cerrar sesión (C-05) | Aceptado y documentado en la guía de seguridad |
| R-06 | `motivo_revocacion` con catálogo cerrado | Añadir un motivo exige `ALTER TABLE` |
| R-07 | `email` y `clave` conservan nombres heredados | El dominio los llama `correo` y `claveHash`; la correspondencia se fija en el contrato |
| R-08 | Prisma no modela `CHECK` ni índices funcionales | La línea base se crea desde SQL; Prisma no reescribe el esquema |

## 10. Referencias

- `docs/constitucion.md` v1.1.1
- `docs/adr/0001-pila-tecnologica.md` v1.1.0
- `docs/adr/0002-capas-y-dependencias.md` v1.2
- `specs/001-autenticacion-usuarios/spec.md` v1.2.1
- `specs/001-autenticacion-usuarios/clarify.md` v1.2.1
- `scriptbd/inicializacionBD.sql`
