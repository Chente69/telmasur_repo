# Estado actual del proyecto

| Campo | Valor |
|---|---|
| Proyecto | API de autenticación y administración de usuarios (`adminusuarios`) |
| Fecha | 2026-12-03 |
| Fase | Implementación por rebanadas S0 → S8 |
| Estado | **S0 en curso**; S0.0 a S0.2 hechos (gobernanza, pila ESM/Vitest, dependencias y SCA). S0.3 espera `DATABASE_URL`. |
| Autoridad | `docs/constitucion.md` v1.1.1 |

---

## 1. Resumen

La especificación (`spec.md` v1.2.1), la constitución y los dos ADR están aprobados. El proyecto ya existe: NestJS 11.2.12, TypeScript 5.9.3, ESM, Vitest y `GET /health/live` funcionando. El *spike* de la pila se superó el 2026-12-03 y `npm ci` es reproducible.

El esquema `admin_schema` está completo: las tres tablas heredadas corregidas más las dos tablas de tokens, con el estado de bloqueo y el cambio obligatorio de contraseña ya en `usuarios`. Todo está verificado con pruebas de comportamiento y con una base nueva creada desde cero.

| Script | Efecto |
|---|---|
| `001_sequences.sql` | Secuencias e identificadores autogenerados |
| `002_limpieza_datos.sql` | Borrado de todas las filas, con respaldo previo |
| `003_cambios_esquema.sql` | Claves foráneas, unicidad funcional, ensanche del correo y marcas de tiempo |
| `004_tokens_y_bloqueo.sql` | Columnas de bloqueo y cambio obligatorio; tablas `tokens_renovacion` y `tokens_restablecimiento` |
| `005_roles_descripcion.sql` | `roles.descripcion`, que exigen RF-042 y RF-043 |
| `inicializacionBD.sql` | Línea base que crea todo lo anterior desde cero |

## 2. Punto de reanudación

**No queda ninguna decisión abierta que bloquee el contrato.** `clarify.md` v1.2.1 tiene cerradas PA-01, PA-02 y PA-06 a PA-10, además de SO-02 y CT-01; el contrato incorpora también C-12 y C-13.

Lo que falta:

1. **S0.0, S0.1 y S0.2**: hechos. Gobernanza, `git init`, rama `feature/adminusuarios`, andamiaje ESM/Vitest y dependencias verificadas.
2. **S0.3**: Prisma 7 con `prisma.config.ts` y `@prisma/adapter-pg`; requiere `DATABASE_URL` real en `.env`.
3. **S0.4 a S0.6**: migración base, prueba de integración con Testcontainers y CI.

## 3. Artefactos

| Artefacto | Versión | Estado |
|---|---|---|
| `docs/constitucion.md` | 1.1.1 | Aprobado; enmienda de pila |
| `docs/adr/0001-pila-tecnologica.md` | 1.1.0 | Aprobado; enmienda de pila |
| `docs/adr/0002-capas-y-dependencias.md` | 1.2 | Aprobado |
| `specs/001-autenticacion-usuarios/plan.md` | 1.0.1 | Aprobado; enmienda de pila |
| `specs/001-autenticacion-usuarios/spec.md` | 1.2.1 | Aprobada; D-06 y PA-06 incorporados |
| `specs/001-autenticacion-usuarios/clarify.md` | 1.2.1 | Cerrado; no quedan preguntas abiertas |
| `specs/001-autenticacion-usuarios/modelo-datos.md` | 1.1.0 | Borrador para revisión; solo esquema vigente |
| `contracts/openapi.yaml` | 1.0.0 | **Aprobado**; OpenAPI 3.1.0, validado sin errores |
| `specs/001-autenticacion-usuarios/research.md` | 1.1.0 | Aprobado; pila NestJS 11 + ESM/Vitest |
| `scriptbd/001_sequences.sql` | — | Ejecutado y verificado |
| `scriptbd/002_limpieza_datos.sql` | — | Ejecutado y verificado |
| `scriptbd/003_cambios_esquema.sql` | — | Ejecutado y verificado con pruebas |
| `scriptbd/004_tokens_y_bloqueo.sql` | — | Ejecutado y verificado con pruebas |
| `scriptbd/005_roles_descripcion.sql` | — | Ejecutado y verificado |
| `scriptbd/inicializacionBD.sql` | — | Verificado contra base vacía: esquema idéntico |

Pendientes de crear: `tasks.md`, la matriz completa de `trazabilidad.md` y las listas de comprobación de seguridad y de contrato.

## 4. Decisiones de esquema tomadas

| ID | Tema | Decisión |
|---|---|---|
| D-01 | Identificadores | Una secuencia por tabla con identificador propio, nombrada `<tabla>_seq`, `OWNED BY` la columna y `DEFAULT nextval(...)`. `roles_seq` (`smallint`) y `usuarios_seq` (`integer`); `roles_usuario` no lleva secuencia porque su clave es compuesta |
| D-02 | Claves foráneas | Asimétricas: `usuario_id` con `ON DELETE CASCADE` (limpieza transaccional de RN-09) y `role_id` con `ON DELETE RESTRICT` (refuerza RF-044) |
| D-03a | Unicidad de rol | Índice único funcional sobre `upper(nombre)`: la base rechaza el duplicado aunque las peticiones sean simultáneas |
| D-03b | Formato del rol | Se guarda y se devuelve en mayúsculas, con `CHECK (nombre = upper(nombre))` |
| D-04 | Correo | `varchar(254)`, se guarda en minúsculas, índice único funcional sobre `lower(email)`; `mail_unk` se conserva por el principio 4 |
| D-05 | Contraseña heredada | **Sin efecto**: las filas se borraron, no hay contraseña que invalidar. La cuenta la creará `seed:admin` |
| D-06 | Nombre del usuario | Se exponen los cuatro campos de la base; incorporado en `spec.md` 1.2.0 |
| D-07 | Marcas de tiempo | `creado_en` y `actualizado_en` en `usuarios` y `roles`, con función y disparador que refrescan la segunda |
| D-08 | Otros consumidores | **A**: ninguna otra aplicación, servicio ni script lee o escribe `admin_schema` |
| D-09 | Formato del correo | El servicio guarda en minúsculas y el índice `lower(email)` impide duplicados; **no** se añade `CHECK`, para no rechazar direcciones heredadas ni un `ADMIN_CORREO` en mayúsculas |
| D-10 | Estado de la cuenta | `debe_cambiar_contrasena boolean NOT NULL DEFAULT true`, `intentos_fallidos smallint NOT NULL DEFAULT 0` con `CHECK >= 0`, `bloqueado_hasta timestamptz NULL`. El umbral de 3 y los 15 minutos viven en el servicio |
| D-11 | Tokens de renovación | `id uuid`, `token_hash bytea UNIQUE`, `familia_id uuid`, `consumido_en`, `revocado_en`, `motivo_revocacion` con catálogo cerrado (`REUTILIZACION`, `CIERRE_SESION`, `CAMBIO_CONTRASENA`, `RESTABLECIMIENTO`); FK en cascada e índices por usuario, familia y caducidad |
| D-12 | Tokens de restablecimiento | `id uuid`, `token_hash bytea UNIQUE`, `expira_en`, `usado_en`, `invalidado_en` excluyentes; FK en cascada. Pedir uno nuevo invalida los anteriores no usados |
| B-00 | Alcance del borrado | **A**: filas borradas con respaldo previo; el esquema no se tocó |

### 4.1 Pendientes de respuesta

No quedan preguntas abiertas: PA-01 a PA-12 están resueltas y reflejadas en el contrato, el modelo de datos o la especificación.

### 4.2 Comportamientos que el contrato debe documentar

Decididos en la ronda de contrato de `tokens_renovacion`; no cambian ninguna firma salvo las que se indican.

| # | Comportamiento | Efecto en `openapi.yaml` |
|---|---|---|
| C-01 | Varias sesiones simultáneas por usuario; `cerrar-sesion` revoca solo la familia de la cookie que llega | Nota en la descripción de `POST /cerrar-sesion` |
| C-02 | Cambiar contraseña revoca las demás familias y mantiene la actual | Nota en `POST /cambiar-contrasena`; las demás sesiones reciben 401 al renovar |
| C-03 | Restablecer contraseña revoca todas las familias | Nota en `POST /restablecer-contrasena`; el 204 no cambia |
| C-04 | Token de refresco reutilizado: **401** genérico, cookie expirada y familia revocada | Una respuesta 401 más, con el mismo esquema de problema que las demás |
| C-05 | Cerrar sesión no invalida el token de acceso ya emitido: sigue válido hasta 25 minutos | Nota en `cerrar-sesion` y línea en la lista de comprobación de seguridad |
| C-06 | `segundo_nombre` y `segundo_apellido` son opcionales en todas las cuentas, incluidas las de rol `ADMIN` y la semilla | Campos anulables en el contrato; ni la creación ni la edición los exigen |
| C-07 | La edición es `PUT /usuarios/{id}` con reemplazo completo de los cuatro campos de nombre, el correo y el estado | Cuerpo con seis claves; los segundos admiten `null`; falta de un obligatorio, 422 |
| C-08 | El bloqueo no se revela: la respuesta es el 401 genérico de credenciales inválidas (PA-06 = A) | `spec.md` 1.2.1 corrige RF-005 y el escenario 8.1; el contrato reutiliza el mismo esquema de error |
| C-09 | Paginación por `pagina` (desde 1) y `por_pagina` (defecto 20, máximo 100); orden por correo ascendente y `meta.total` (PA-08 = A) | Parámetros y `meta` en `GET /usuarios`; 422 fuera de rango |
| C-10 | Doble envío: token CSRF en el cuerpo del inicio de sesión y en cookie legible `csrf_token`, reenviado en `X-CSRF-Token` (PA-09 = A) | Cookie sin `HttpOnly`, con `Path=/` y `Domain` del dominio registrable cuando se configure, para que la SPA la lea desde su subdominio; 403 si falta o no coincide (H-01) |
| C-11 | Límites: inicio 10/min por IP y 5/min por cuenta; restablecimiento 3/15 min por correo y 10/hora por IP (PA-10 = A) | 429 con `Retry-After` y `problem+json`; cifras declaradas en el contrato |
| C-12 | Los campos JSON van en `snake_case` español, igual que las columnas | Todo el contrato: `primer_nombre`, `esta_activo`, `por_pagina` |
| C-13 | Asignación de roles en tres operaciones: `PUT` del conjunto, `POST` de uno y `DELETE` de uno (RF-045 y RF-046) | `PUT` responde 200 con los roles; `POST` y `DELETE`, 204 |
| C-14 | SPA en un subdominio del mismo dominio registrable que la API (PA-03 = A) | CORS con lista explícita, credenciales permitidas y `SameSite=Strict`; CSRF solo en renovar y cerrar sesión |

## 5. Esquema actual

```
roles          id             smallint    PK, DEFAULT nextval(roles_seq)
               nombre         varchar(30) NOT NULL, CHECK en mayúsculas
               descripcion    varchar(255) NULL
               creado_en      timestamptz NOT NULL DEFAULT now()
               actualizado_en timestamptz NOT NULL DEFAULT now()
               UNIQUE funcional upper(nombre)

usuarios       id                      integer      PK, DEFAULT nextval(usuarios_seq)
               primer_nombre           varchar(20)  NOT NULL
               segundo_nombre          varchar(20)  NULL
               primer_apellido         varchar(20)  NOT NULL
               segundo_apellido        varchar(20)  NULL
               email                   varchar(254) NOT NULL
               clave                   varchar(120) NOT NULL
               esta_activo             boolean      NOT NULL DEFAULT true
               creado_en               timestamptz  NOT NULL DEFAULT now()
               actualizado_en          timestamptz  NOT NULL DEFAULT now()
               debe_cambiar_contrasena boolean      NOT NULL DEFAULT true
               intentos_fallidos       smallint     NOT NULL DEFAULT 0, CHECK >= 0
               bloqueado_hasta         timestamptz  NULL
               UNIQUE email (mail_unk)  +  UNIQUE funcional lower(email)

roles_usuario  usuario_id integer  NOT NULL  FK usuarios(id) ON DELETE CASCADE
               role_id    smallint NOT NULL  FK roles(id)    ON DELETE RESTRICT
               PK (usuario_id, role_id)

tokens_renovacion
               id                uuid        PK, DEFAULT gen_random_uuid()
               usuario_id        integer     NOT NULL  FK usuarios(id) ON DELETE CASCADE
               familia_id        uuid        NOT NULL
               token_hash        bytea       NOT NULL UNIQUE
               creado_en         timestamptz NOT NULL DEFAULT now()
               expira_en         timestamptz NOT NULL
               consumido_en      timestamptz NULL
               revocado_en       timestamptz NULL
               motivo_revocacion varchar(30) NULL, catálogo cerrado
               CHECK: revocado_en y motivo_revocacion van juntos o faltan ambos

tokens_restablecimiento
               id            uuid        PK, DEFAULT gen_random_uuid()
               usuario_id    integer     NOT NULL  FK usuarios(id) ON DELETE CASCADE
               token_hash    bytea       NOT NULL UNIQUE
               creado_en     timestamptz NOT NULL DEFAULT now()
               expira_en     timestamptz NOT NULL
               usado_en      timestamptz NULL
               invalidado_en timestamptz NULL
               CHECK: usado_en e invalidado_en son excluyentes
```

Objetos: **36 columnas**, **44 restricciones**, **15 índices**, **2 disparadores**, **2 secuencias** y **1 función** (`admin_schema.fijar_actualizado_en`). Única extensión: `plpgsql`.

Filas: **0** en las cinco tablas. Secuencias `roles_seq` y `usuarios_seq` en **1** (`is_called = false`), así que la primera cuenta recibe el `id` 1.

### 5.1 Diferencias respecto del esquema original (I0)

| # | Antes | Ahora |
|---|---|---|
| B-01 | Sin claves foráneas en `roles_usuario` | Dos claves foráneas, con acciones asimétricas |
| B-02 | `roles.nombre` sin unicidad | Índice único funcional y `CHECK` en mayúsculas |
| B-03 | Único `mail_unk` sensible a mayúsculas | Se conserva y se añade único funcional sobre `lower(email)` |
| B-04 | `email varchar(50)` | `varchar(254)` |
| B-05 | `id` sin secuencia ni default | Secuencia por tabla y `DEFAULT nextval(...)` |
| B-06 | Sin marcas de tiempo | `creado_en` y `actualizado_en` con disparador |
| B-07 | Sin estado de bloqueo | Tres columnas en `usuarios` (D-10) |
| B-08 | Sin persistencia de tokens | Dos tablas nuevas con FK en cascada (D-11 y D-12) |
| B-09 | `roles` sin descripción, exigida por RF-042 y RF-043 | `descripcion varchar(255) NULL` |

Nada se renombró ni se eliminó. El respaldo del estado anterior sigue en `C:\localData\telmasur\respaldos\admin_schema_2026-12-02.sql`, fuera del repositorio.

## 6. Lo ejecutado en la base

### 6.1 `scriptbd/001_sequences.sql`

Aditivo e idempotente, dentro de una transacción.

| Objeto | Resultado |
|---|---|
| `admin_schema.roles_seq` | `smallint`, `START 1`, `OWNED BY roles.id` |
| `admin_schema.usuarios_seq` | `integer`, `START 1`, `OWNED BY usuarios.id` |
| `roles.id` | `DEFAULT nextval('admin_schema.roles_seq')` |
| `usuarios.id` | `DEFAULT nextval('admin_schema.usuarios_seq')` |

### 6.2 `scriptbd/002_limpieza_datos.sql`

`TRUNCATE ... RESTART IDENTITY` sobre las tres tablas, ejecutado una sola vez con el respaldo ya verificado.

| Comprobación | Resultado |
|---|---|
| Filas en `roles`, `usuarios`, `roles_usuario` | 0, 0, 0 |
| Próximo `nextval` | `roles` = 1, `usuarios` = 1 |

Consecuencia para la semilla: al no quedar filas, `npm run seed:admin` debe **crear el rol `ADMIN` antes del usuario**. El supuesto SO-02 de `clarify.md` deja de ser válido.

### 6.3 `scriptbd/003_cambios_esquema.sql`

Idempotente, dentro de una transacción. Ensancha un tipo y añade lo demás; no borra filas ni renombra nada.

| Comprobación | Resultado |
|---|---|
| Columnas | 16 en ese momento; `email` pasó a `varchar(254)`; cuatro columnas de fecha nuevas |
| Claves foráneas | `usuario_id` → `usuarios` en cascada; `role_id` → `roles` en restricción |
| Índices únicos | `roles_nombre_upper_unk`, `usuarios_email_lower_unk` |
| Restricción `CHECK` | `roles_nombre_en_mayusculas` |
| Disparadores | `usuarios_fijar_actualizado_en`, `roles_fijar_actualizado_en` |

Pruebas de comportamiento ejecutadas y superadas (con limpieza posterior):

| Prueba | Esperado | Obtenido |
|---|---|---|
| Alta de rol `GESTOR` | Entra | `INSERT 0 1` |
| Alta de rol `gestor` | Rechazada | `CHECK roles_nombre_en_mayusculas` |
| Alta de rol `GESTOR` repetido | Rechazada | `unique roles_nombre_upper_unk` |
| Alta de usuario con `Ana@Example.COM` | Entra | `INSERT 0 1` |
| Alta de usuario con `ana@example.com` | Rechazada | `unique usuarios_email_lower_unk` |
| Asignar rol al usuario | Entra | `INSERT 0 1` |
| Borrar el rol asignado | Rechazado | `FK RESTRICT roles_usuario_role_id_fkey` |
| `UPDATE` del usuario | `actualizado_en` avanza | `refrescado = true` |
| Borrar el usuario | Arrastra su asignación | 0 asignaciones restantes |
| Borrar el rol ya libre | Entra | `DELETE 1` |

### 6.4 `scriptbd/004_tokens_y_bloqueo.sql`

Idempotente y aditivo. Añade tres columnas y dos tablas con sus índices, restricciones y comentarios.

| Prueba | Esperado | Obtenido |
|---|---|---|
| Alta de usuario | Entra, con `debe_cambiar_contrasena = true`, `intentos_fallidos = 0` y sin bloqueo | `t`, `0`, sin bloqueo |
| Token de refresco válido | Entra | `INSERT 0 1` |
| Revocado sin motivo | Rechazado | `tokens_renovacion_revocado_con_motivo` |
| Motivo fuera del catálogo | Rechazado | `tokens_renovacion_motivo_valido` |
| Token de restablecimiento válido | Entra | `INSERT 0 1` |
| Usado e invalidado a la vez | Rechazado | `tokens_restablecimiento_un_solo_estado` |
| `intentos_fallidos = -1` | Rechazado | `usuarios_intentos_fallidos_no_negativos` |
| Borrar el usuario | Arrastra ambos tipos de token | 0 y 0 restantes |

La prueba terminó con `TRUNCATE ... RESTART IDENTITY` sobre las cinco tablas: 0 filas y secuencias en 1.

### 6.5 `scriptbd/005_roles_descripcion.sql`

Brecha B-09: `spec.md` RF-042 da por hecho que un rol tiene «descripción opcional», y la tabla heredada no la tenía. Una columna anulable, sin defecto y sin relleno; nada que migrar.

| Comprobación | Resultado |
|---|---|
| Columna en `telmasur` | `roles.descripcion varchar(255) NULL` |
| Linea base reejecutada sobre base nueva | 36 columnas, esquema idéntico |
| Volcados comparados | **180 líneas, cero diferencias** |

### 6.6 `scriptbd/inicializacionBD.sql`

Línea base para bases nuevas: crea el esquema `admin_schema` completo en una sola ejecución, sin datos. Es idempotente y no sustituye el historial de 001 a 005.

| Prueba | Resultado |
|---|---|
| Ejecución sobre `telmasur` ya migrada | Sin error; 36 columnas, 44 restricciones, 15 índices, 2 disparadores, 2 secuencias, 0 filas |
| Base nueva `telmasur_init_prueba` desde `template0` | Mismos totales |
| `pg_dump --schema-only -n admin_schema` de ambas bases | **180 líneas comparables, sin diferencias** |
| Base de prueba | Eliminada tras la verificación |

La comparación se hizo sobre los volcados de esquema, no sobre impresiones: nombres de restricción, definiciones de índice, disparadores, comentarios y tipos coinciden.

## 7. Reglas de trabajo acordadas

- **Una pregunta por mensaje.** Se responde antes de formular la siguiente.
- Nada de implementación hasta que el plan esté acordado.
- **Español** en documentación, identificadores, rutas, campos JSON y mensajes; nombres de archivo en inglés salvo indicación expresa.
- Todos los scripts SQL viven en `scriptbd/`, numerados (`001_`, `002_`…), salvo la línea base `inicializacionBD.sql`, que lleva el nombre que indicaste.
- Cambios de esquema **aditivos**: no renombrar ni borrar nada existente, salvo decisión explícita.
- Los tipos del ORM no cruzan los puertos.
- Sin tabla de auditoría; los eventos de seguridad solo van a registros estructurados.

## 8. Entorno

| Elemento | Dato |
|---|---|
| Servidor | PostgreSQL 18.6, servicio de Windows `postgresql-x64-18` |
| Directorio de datos | `C:\Program Files\PostgreSQL\18\data` |
| Cliente `psql` | `C:\Program Files\PostgreSQL\18\bin\psql.exe` (**no** está en el PATH) |
| Base y esquema | `telmasur` / `admin_schema` |
| Usuario de conexión | `postgres` (superusuario local de desarrollo) |
| Docker | Instalado, daemon **apagado** |
| Repositorio git | No inicializado |

La contraseña de la base **no se escribe en ningún archivo del repositorio**.

## 9. Próximos pasos, en orden

1. S0.3: Prisma 7 con `prisma.config.ts` y `@prisma/adapter-pg` (requiere `.env`).
2. S0.4: migración base desde `scriptbd` y comparación con `pg_dump`.
3. S0.5 y S0.6: Testcontainers y CI.

## 10. Cómo retomar

El punto de reanudación es la sección 2: la pila está montada y verificada, `spec.md`, `modelo-datos.md`, `clarify.md`, el contrato y `trazabilidad.md` están al día, y lo siguiente es S0.3 (Prisma 7) en cuanto exista `.env` con la `DATABASE_URL` real. Cualquier sesión nueva que lea este documento puede continuar sin reabrir lo ya decidido.

---

**Nota sobre el nombre del archivo.** Se llama `estadoActual.md` por indicación expresa. No sigue la convención de nombres de archivo en inglés del resto del repositorio; el equivalente sería `status.md`.
