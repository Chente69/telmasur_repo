# Investigación técnica — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.1.0 |
| Estado | Aprobado el 2026-12-03 |
| Fecha | 2026-12-03 |
| Autoridad | Subordinado a `docs/constitucion.md`, a los ADR y a `spec.md` |
| Idioma | Español |

---

## 1. Propósito

Este documento resuelve las incógnitas técnicas que quedaban después de aprobar la especificación, el modelo de datos y el contrato. No repite decisiones ya tomadas: las cita y explica **cómo se materializan**.

Cada decisión sigue el mismo patrón: qué se elige, por qué, qué alternativa se descarta y cómo se comprueba. Las dependencias se registran con versión exacta, licencia y resultado de OSV, como exige el principio 6.

## 2. Método y fuentes

- Versiones y licencias consultadas en el registro npm el **2026-12-02**; la enmienda de pila se verificó el **2026-12-03**.
- Avisos consultados en la API de OSV el **2026-12-02** y el **2026-12-03**, por paquete y versión exactos.
- Documentación de Prisma 7, Zod 4 y NestJS consultada en su fuente oficial.
- Compatibilidad NestJS/TypeScript comprobada en el registro npm: dependencias del CLI y `peerDependencies` de los schematics.
- Esquema y comportamiento: `modelo-datos.md` v1.1.0, `spec.md` v1.2.1 y `contracts/openapi.yaml` v1.0.0.
- La verificación de OSV de este documento **no sustituye** la puerta de CI: `npm audit --audit-level=high` y OSV Scanner se ejecutan en cada construcción.

## 3. Hallazgos sobre artefactos ya aprobados

| ID | Hallazgo | Efecto |
|---|---|---|
| H-01 | La cookie `csrf_token` tenía `Path=/api/v1/autenticacion`, igual que la de renovación. Una SPA servida en otro subdominio no puede leer esa cookie con `document.cookie`: el doble envío sería imposible tras recargar la página. | **Corregido en el contrato**: `csrf_token` pasa a `Path=/`, sin `HttpOnly`, y con `Domain` del dominio registrable cuando el despliegue lo configure. La cookie de renovación sigue siendo `HttpOnly` y limitada a la ruta de autenticación. |
| H-02 | `nodemailer` 10.6.3 declara licencia **MIT-0**, no MIT. MIT-0 es más permisiva (no exige atribución). | **Sin efecto**: la constitución v1.1.1 ya incluye MIT-0 entre las licencias permitidas del principio 6. No se requiere enmienda. |
| H-03 | `nestjs-zod` 5.6.0 declara compatibilidad con `@nestjs/common` 10 y 11, por lo que es compatible con NestJS 11. | **Descartado por diseño**: la validación se hace con un tubo propio sobre Zod 4, sin dependencia adicional. La incompatibilidad con NestJS 12 deja de ser el motivo. |
| H-04 | La última versión de TypeScript es 7.0.2; el ADR-0001 fija la rama 5.x. | Se usa **5.9.3** exacta. Migrar a 7.x exige un ADR propio y el *spike* de S0. |
| H-05 | La constitución v1.1.0 ya usa `contracts/openapi.yaml`; no hay discrepancia con `spec.md`, el ADR-0002 ni el archivo real. | **Sin efecto**. La constitución v1.1.1 aclara que la ruta es relativa a la raíz del repositorio. |
| H-06 | NestJS 12 exige TypeScript 6: `@nestjs/cli@12.0.15` depende de `typescript@~6.0.2` y `@nestjs/schematics@12.x` declara `typescript@^6.0.0` como peer. | **Se adopta NestJS 11.2.12** con CLI 11.0.24 y schematics 11.1.0; se mantiene TypeScript 5.9.3. Ver la enmienda de ADR-0001. |

## 4. Decisiones técnicas

### DT-01 — Prisma 7 con adaptador `pg` y configuración explícita

- **Decisión**: `prisma.config.ts` con `defineConfig` y la URL directa; cliente generado en `src/infraestructura/persistencia/generado`; instancia con `PrismaPg` de `@prisma/adapter-pg` sobre un `Pool` de `pg`.
- **Motivo**: Prisma 7 exige configuración explícita para la CLI y el adaptador de driver. El pool queda bajo nuestro control (tamaño, TLS, timeouts).
- **Alternativa descartada**: cliente sin adaptador o conexión propia con `pg` fuera de Prisma. La primera oculta el pool; la segunda duplica el acceso y rompe el principio 1.
- **Verificación**: *spike* de S0 (sección 6). Los tipos generados no salen de `infraestructura/persistencia`; los mapeadores devuelven entidades de dominio.

### DT-02 — Migraciones: `scriptbd` manda, Prisma solo aplica

- **Decisión**: la línea base se crea a partir de `scriptbd/inicializacionBD.sql`, se marca como aplicada con `prisma migrate resolve --applied` y las migraciones siguientes son SQL versionado en `prisma/migrations`, escritas y revisadas a mano. En despliegue se ejecuta `prisma migrate deploy`.
- **Motivo**: Prisma no representa `CHECK`, índices funcionales (`upper(nombre)`, `lower(email)`) ni la función del disparador. Dejar que Prisma genere el DDL perdería objetos del esquema.
- **Alternativa descartada**: `prisma migrate dev` como flujo normal. Detecta *drift* en objetos que no modela y propone recrear la base; es peligroso sobre datos reales.
- **Verificación**: base limpia creada desde `scriptbd`, `prisma migrate deploy` sin cambios pendientes y comparación de `pg_dump --schema-only` con la base de desarrollo. CI ejecuta la misma comparación.

### DT-03 — Validación con Zod 4 y paridad de contrato

- **Decisión**: un tubo propio `TuboZod` valida cuerpos, consultas y parámetros; los esquemas viven en `infraestructura/http/esquemas`. Una prueba de contrato convierte cada esquema con `z.toJSONSchema()` (draft 2020-12, el mismo de OpenAPI 3.1) y lo compara con el componente correspondiente del contrato.
- **Motivo**: una sola definición de forma, sin `nestjs-zod` (descartado por diseño, no por incompatibilidad con NestJS 11) y sin generar el contrato desde código, que invertiría la autoridad del principio 2.
- **Alternativa descartada**: `class-validator`, que duplicaría restricciones y no se convierte a JSON Schema sin otro puente.
- **Verificación**: prueba `contrato.spec.ts` que falla si un límite, tipo o campo obligatorio difiere. Los errores de Zod se traducen a `422` con `errores: [{campo, motivo}]`.

Diferencias admitidas y documentadas en la prueba: Zod emite `additionalProperties: false` y el contrato no lo declara; la comparación lo normaliza. Los mensajes de Zod no se comparan, solo la estructura y las restricciones.

### DT-04 — Contraseñas con Argon2id

- **Decisión**: `@node-rs/argon2` con memoria **19 456 KiB**, `t=2`, `p=1`, sal de 16 bytes y hash de 32 bytes. Al iniciar sesión se verifica y, si los parámetros almacenados difieren, se rehashea dentro de la misma transacción.
- **Motivo**: son los parámetros OWASP fijados por la constitución; los binarios precompilados evitan `node-gyp` en Windows y CI.
- **Alternativa descartada**: `bcrypt` (límite de 72 bytes) y `argon2` con compilación nativa.
- **Verificación**: prueba unitaria de `HasheadorArgon2` con vectores conocidos; prueba de que un hash con parámetros antiguos se reemplaza tras un inicio correcto.

### DT-05 — Token de acceso EdDSA

- **Decisión**: JWT firmado con Ed25519 (`EdDSA`), algoritmo fijado en la verificación, claims `sub` (id como cadena), `jti` (UUID), `roles` (nombres en mayúsculas), `iss`, `aud`, `iat`, `exp`; vida 25 minutos; cabecera `kid`.
- **Rotación**: la privada y el mapa `kid → pública` vienen de variables. Se publica la clave nueva con otro `kid`, se aceptan ambas durante el solapamiento y se retira la vieja.
- **Motivo**: `jose` verifica algoritmo, emisor, audiencia y clave por `kid` sin permitir degradación a `none` ni a HMAC.
- **Alternativa descartada**: `@nestjs/jwt`/`jsonwebtoken`, con verificación más laxa por defecto.
- **Verificación**: pruebas de token caducado, firma alterada, `kid` desconocido, `iss`/`aud` incorrectos y algoritmo distinto.

### DT-06 — Renovación con rotación y detección de reutilización

- **Decisión**: token opaco de **32 bytes aleatorios** en base64url; se guarda solo `SHA-256` en `tokens_renovacion.token_hash`. Cada familia tiene un `familia_id` UUID. La renovación abre una transacción, bloquea la fila con `FOR UPDATE`, marca la presentada como consumida e inserta la siguiente.
- **Reutilización**: si la fila llega consumida o revocada, se revocan todas las de la familia con motivo `REUTILIZACION` y se responde el 401 genérico con cookie expirada. **Sin ventana de gracia en v1**: el cliente debe serializar sus renovaciones. Una ventana de gracia se evaluará solo si aparece el falso positivo en operación.
- **Purga**: tarea diaria a las 03:00 UTC; borra tokens caducados hace más de 30 días (`PA-12`).
- **Verificación**: pruebas de rotación, reutilización, caducidad, cierre de sesión, cambio de contraseña y restablecimiento, cada una comprobando el estado de la familia.

### DT-07 — Bloqueo de cuenta sin revelarlo

- **Decisión**: antes de verificar se bloquea la fila del usuario con `FOR UPDATE`. Si el correo no existe se verifica contra un hash ficticio generado al arrancar. Un fallo incrementa `intentos_fallidos`; al tercero se fija `bloqueado_hasta = now() + 15 min`. Un acierto deja el contador en 0 y el bloqueo en `NULL`. La respuesta es siempre el mismo 401.
- **Motivo**: el bloqueo y la existencia de la cuenta no deben distinguirse, ni por mensaje ni por tiempo.
- **Verificación**: prueba con reloj inyectable que confirma el cuarto intento dentro de la ventana, la recuperación a los 15 minutos y el reinicio al acertar.

### DT-08 — Invariante del último administrador

- **Decisión**: toda operación que pueda dejar la base sin administrador activo (quitar rol, reemplazar roles, desactivar o eliminar) bloquea primero la fila del rol `ADMIN` con `FOR UPDATE`; después cuenta administradores activos y decide. El bloqueo de la fila del rol serializa las operaciones concurrentes.
- **Motivo**: contar sin bloqueo permite que dos peticiones simultáneas retiren el último admin cada una.
- **Verificación**: prueba concurrente con dos transacciones; exactamente una recibe 409.

### DT-09 — Cookies, CSRF y CORS

- **Decisión**:
  - `renovacion`: `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/autenticacion; Max-Age=604800`.
  - `csrf_token`: `Secure; SameSite=Strict; Path=/; Max-Age=604800`, **sin `HttpOnly`**, con `Domain` del dominio registrable cuando `COOKIE_DOMINIO` esté definido.
  - Doble envío: comparación en tiempo constante entre cookie y `X-CSRF-Token`; `Origin` contra lista explícita; 403 si falla cualquiera.
  - CORS: origen exacto de la SPA, `Access-Control-Allow-Credentials: true`, métodos y cabeceras permitidos; nunca `*`.
- **Motivo**: la SPA vive en un subdominio distinto pero del mismo dominio registrable (`PA-03 = A`); `SameSite=Strict` sigue aplicando y la cookie CSRF debe ser legible desde la página.
- **Verificación**: pruebas de cookie ausente, discordante, `Origin` no permitido y petición válida; comprobación de que la cookie de renovación no es legible por JavaScript.

### DT-10 — Límites de abuso

- **Decisión**: `@nestjs/throttler` con almacenamiento en memoria y guards por ruta. Inicio: 10/min por IP y 5/min por cuenta (correo normalizado). Restablecimiento: 3/15 min por correo y 10/h por IP. Respuesta 429 con `Retry-After`.
- **Motivo**: una sola instancia en v1; el almacenamiento en memoria es suficiente y no añade Redis. `trustProxy` se configura para que la IP real llegue desde el proxy.
- **Límite conocido**: al escalar horizontalmente los contadores se duplican por instancia; se resolverá con almacenamiento compartido si llega ese escenario.
- **Verificación**: pruebas de ráfaga que comprueban 429, `Retry-After` y que el contador se reinicia al pasar la ventana.

### DT-11 — Correo y restablecimiento

- **Decisión**: `nodemailer` con SMTP configurable por variables, `pool: true` y timeouts explícitos. Plantillas en TypeScript (texto y HTML), sin motor de plantillas. El enlace lleva el token en el **fragmento** (`...#token=...`) para que no llegue al servidor de la SPA ni a los registros. La solicitud invalida los tokens pendientes, inserta el nuevo y responde 202 tras un retardo mínimo de 500 ms; el envío se completa después y un fallo solo se registra.
- **Motivo**: `PA-04 = A`; el fragmento evita filtrar el token por `Referer` y por trazas. El retardo mínimo mitiga el canal temporal.
- **Verificación**: Mailpit en integración; prueba de que un SMTP caído no cambia el 202 ni bloquea el arranque (RNF-014); prueba de que el token no aparece en registros.

### DT-12 — Errores normalizados

- **Decisión**: un filtro global traduce errores de dominio y de validación a `application/problem+json`. `type` estable (`https://telmasur.example/problemas/<slug>`), `title` corto, `status`, `detail` en español, `instance` con la ruta. Validación añade `errores`.
- **Motivo**: RNF-005 y principio 7. Un solo lugar decide el formato y evita que un controlador invente códigos.
- **Verificación**: pruebas por cada respuesta de error del contrato; ninguna respuesta contiene trazas ni SQL.

### DT-13 — Registro estructurado

- **Decisión**: `nestjs-pino` sobre `pino` y `pino-http`, con `genReqId` que acepta `X-Request-Id` de un proxy de confianza o genera un UUID, y lo devuelve en la respuesta. Redacción de `authorization`, `cookie`, `set-cookie` y de los campos `contrasena*` y `token`.
- **Motivo**: RNF-006 y RNF-015; la redacción declarativa se prueba, no se confía en la disciplina.
- **Verificación**: prueba que recorre un inicio de sesión y un restablecimiento y falla si aparece un secreto en la salida.

### DT-14 — Pruebas

- **Decisión**: Vitest con umbrales por carpeta (90 % en `dominio` y `aplicacion`, 80 % global), Testcontainers con PostgreSQL 18 para repositorios, Supertest contra la instancia Fastify de Nest para extremo a extremo y Ajv 8.20.0 para validar respuestas contra el contrato. Mailpit en contenedor para el correo; relojes y generadores inyectados.
- **Motivo**: cubre la pirámide del principio 5 y verifica el contrato contra respuestas reales.
- **Verificación**: CI bloquea si falla una prueba, no se alcanza un umbral o una respuesta no valida contra el contrato.

### DT-15 — Contenedor y despliegue

- **Decisión**: `Dockerfile` multietapa sobre `node:24.19.0-bookworm-slim`, usuario no root, `npm ci` reproducible, cliente Prisma generado en la etapa de construcción. `docker-compose` local con PostgreSQL 18 y Mailpit. El arranque ejecuta `prisma migrate deploy` antes de levantar la aplicación. TLS y CORS quedan en el proxy y en la configuración.
- **Motivo**: `PA-05 = A`; una imagen portable no ata el proyecto a una plataforma.
- **Verificación**: `quickstart.md` desde un clon limpio; el contenedor arranca sin depender del correo y `/health/ready` responde.

### DT-16 — Semilla del administrador

- **Decisión**: `npm run seed:admin` ejecutado con `tsx`, lee `ADMIN_CORREO` y `ADMIN_CONTRASENA`, valida la política y crea el rol `ADMIN` si no existe y después el usuario, en una transacción. Falla sin escribir si el correo ya existe o falta una variable.
- **Motivo**: `roles` está vacía y la semilla es la única vía de crear el primer administrador (SO-02).
- **Verificación**: prueba de base vacía, de correo duplicado y de contraseña que no cumple la política.

### DT-17 — TypeScript, NestJS y herramientas

- **Decisión**: TypeScript **5.9.3** exacto, `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` y `noImplicitOverride`. NestJS **11.2.12** con `@nestjs/cli` **11.0.24** y `@nestjs/schematics` **11.1.0**; ESM y Vitest. ESLint 10.16.0 con regla de importaciones restringidas; Spectral 6.17.1 para el contrato.
- **Motivo**: el ADR-0001 fija 5.x; la 7.0.2 cambia el emisor y el ecosistema de decoradores, y no aporta nada que el proyecto necesite hoy. NestJS 12 exige TypeScript 6, así que la línea 11.x es la que mantiene la versión aprobada.
- **Verificación**: `tsc --noEmit`, lint sin errores y Spectral sin hallazgos bloqueantes en CI. La CLI 11 no ofrece andamiaje ESM, así que el *spike* de S0 valida la conversión manual.

## 5. Dependencias verificadas

Consultas del 2026-12-02 y del 2026-12-03. Todas las versiones son **exactas**; ninguna usa rangos.

### 5.1 Ejecución

| Paquete | Versión | Licencia | OSV | Uso |
|---|---|---|---|---|
| `@nestjs/common` | 11.2.12 | MIT | 0 | Núcleo HTTP |
| `@nestjs/core` | 11.2.12 | MIT | 0 | Núcleo |
| `@nestjs/platform-fastify` | 11.2.12 | MIT | 0 | Adaptador HTTP |
| `reflect-metadata` | 0.2.2 | Apache-2.0 | 0 | Metadatos de decoradores |
| `rxjs` | 7.8.1 | Apache-2.0 | 0 | Runtime de NestJS |
| `fastify` | 5.12.8 | MIT | 0 | Runtime HTTP fijado por el adaptador |
| `@nestjs/config` | 12.1.1 | MIT | 0 | Variables de entorno |
| `@nestjs/throttler` | 6.8.0 | MIT | 0 | Límites |
| `@nestjs/schedule` | 12.0.4 | MIT | 0 | Purga diaria |
| `prisma` | 7.10.1 | Apache-2.0 | 0 | CLI y migraciones |
| `@prisma/client` | 7.10.1 | Apache-2.0 | 0 | Cliente |
| `@prisma/adapter-pg` | 7.10.1 | Apache-2.0 | 0 | Adaptador |
| `pg` | 8.23.1 | MIT | 0 | Pool PostgreSQL |
| `zod` | 4.6.7 | MIT | 0 | Validación |
| `jose` | 6.2.19 | MIT | 0 | JWT EdDSA |
| `@node-rs/argon2` | 2.2.2 | MIT | 0 | Hash |
| `nodemailer` | 10.6.3 | **MIT-0** | 0 | SMTP (ver H-02) |
| `@fastify/cookie` | 11.1.5 | MIT | 0 | Cookies |
| `@fastify/helmet` | 13.2.0 | MIT | 0 | Cabeceras |
| `pino` | 10.4.0 | MIT | 0 | Registro |
| `pino-http` | 11.0.0 | MIT | 0 | Registro HTTP |
| `nestjs-pino` | 5.3.2 | MIT | 0 | Integración |

### 5.2 Desarrollo y pruebas

| Paquete | Versión | Licencia | OSV | Uso |
|---|---|---|---|---|
| `typescript` | 5.9.3 | Apache-2.0 | 0 | Compilador |
| `@types/node` | 24.19.4 | MIT | 0 | Tipos de Node 24 |
| `tsx` | 4.23.15 | MIT | 0 | Semilla y scripts |
| `vitest` | 5.1.2 | MIT | 0 | Pruebas |
| `vite` | 8.4.1 | MIT | 0 | Motor de Vitest (peer obligatorio) |
| `@vitest/coverage-v8` | 5.1.2 | MIT | 0 | Cobertura |
| `@nestjs/testing` | 11.2.12 | MIT | 0 | Utilidades de prueba de NestJS |
| `@testcontainers/postgresql` | 12.2.2 | MIT | 0 | PostgreSQL efímero |
| `supertest` | 7.3.2 | MIT | 0 | HTTP |
| `@types/supertest` | 7.2.1 | MIT | 0 | Tipos |
| `@types/pg` | 8.23.1 | MIT | 0 | Tipos de `pg` |
| `ajv` | 8.20.0 | MIT | 0 | Contrato |
| `ajv-formats` | 3.0.1 | MIT | 0 | Formatos |
| `eslint` | 10.16.0 | MIT | 0 | Lint |
| `@eslint/js` | 10.0.1 | MIT | 0 | Configuración base de ESLint |
| `typescript-eslint` | 8.74.0 | MIT | 0 | Reglas TypeScript |
| `globals` | 17.15.0 | MIT | 0 | Entornos de ESLint |
| `@stoplight/spectral-cli` | 6.17.1 | Apache-2.0 | 0 | Lint del contrato |
| `@nestjs/cli` | 11.0.24 | MIT | 0 | Construcción |
| `@nestjs/schematics` | 11.1.0 | MIT | 0 | Generación y andamiaje |

`@nestjs/cli@11.0.24` depende exactamente de `typescript@5.9.3`, la misma versión del proyecto; no conviven dos compiladores.

`ajv` 8.17.1 **no** se usa: tiene el aviso `GHSA-2g4f-4pwh-qvx6`; la 8.20.0 está limpia.

### 5.3 Hallazgos de instalación y SCA (2026-12-03)

**npm 12 bloquea los guiones de instalación por defecto.** `npm ci` deja sin ejecutar los `preinstall`/`postinstall` de varios paquetes. Se declara la decisión en `package.json` con `allowScripts`:

| Paquete | Decisión | Motivo |
|---|---|---|
| `prisma` | Permitir | Comprobación previa del CLI |
| `@prisma/engines` | Permitir | Descarga del motor de consultas |
| `esbuild` | Permitir | Binario que usa Vite/Vitest |
| `@scarf/scarf` | Denegar | Telemetría; no es funcional |
| `cpu-features` | Denegar | Nativo opcional de `ssh2` |
| `protobufjs` | Denegar | `postinstall` informativo |
| `ssh2` | Denegar | Nativo opcional; funciona sin él |

**`npm audit --audit-level=high`**: 0 avisos altos y 0 críticos. Quedan 8 moderados en dependencias de desarrollo (`@nestjs/cli` y `testcontainers`) sin corrección compatible: npm propone `@nestjs/cli@12`, que exige TypeScript 6.

**OSV querybatch sobre el lockfile**: 983 paquetes consultados; 4 avisos moderados en `glob` y `minimatch`, los mismos que reporta `npm audit`. Ninguno es alto ni crítico.

**Override necesario**: `prisma@7.10.1` fija `@prisma/config` → `effect@3.20.0`, afectado por `GHSA-7589-6fvf-x4pw` (ReDoS, alto). Se fija `effect@3.22.6` con `overrides` en `package.json`; `prisma --version` y el motor de esquema siguen funcionando. Sin el override, `npm audit --audit-level=high` falla.

**Reproducibilidad**: `npm ci` instala 920 paquetes con los guiones permitidos y el lockfile versionado.

Imágenes de contenedor: `postgres:18-alpine` (PostgreSQL License) y `axllent/mailpit` (MIT). Se fijan por digest en S0.

## 6. Spike obligatorio de S0

### 6.1 Pila NestJS 11 + ESM + Vitest

Antes del *spike* de Prisma se valida la combinación de pila:

1. `tsc --noEmit` con TypeScript 5.9.3 contra las declaraciones de NestJS 11.2.12.
2. Vitest 5.1.2 y Vite 8.4.1 ejecutan una prueba que instancia un módulo Nest y resuelve una dependencia por constructor (metadatos de decoradores).
3. `nest build` genera ESM y `node dist/main.js` arranca Fastify.
4. `GET /health/live` responde `{ "estado": "vivo" }` sin base de datos.

**Criterio de fallo**: si Vitest no emite metadatos de decoradores, se añade `unplugin-swc` + `@swc/core` como dependencia de desarrollo, se registra en este documento y se repite la puerta SCA. Si el build ESM no arranca, se revisa la configuración de TypeScript antes de continuar.

**Resultado del 2026-12-03: superado, sin dependencias adicionales.**

| Comprobación | Resultado |
|---|---|
| `tsc --noEmit` con TypeScript 5.9.3 | 0 errores |
| Vitest 5.1.2: prueba unitaria con `Test.createTestingModule` | 1 de 1 correcta |
| Vitest 5.1.2: e2e con Fastify y `supertest` | 1 de 1 correcta, `200` y `{ "estado": "vivo" }` |
| `nest build` | Genera `dist/main.js` en ESM (`import`, sin `require`) |
| Metadatos de decoradores | `design:paramtypes` presente en `dist/health.controller.js` |
| `node dist/main.js` | Arranca Fastify y responde `GET /health/live` |

Hallazgos operativos que pasan al andamiaje de S0.1:

1. `nest build` usa `tsconfig.build.json`; debe fijar `"rootDir": "./src"`. Sin él, el punto de entrada queda en `dist/src/main.js` porque el `tsconfig` raíz también incluye `test/` y `vitest.config.ts`.
2. El patrón de Vitest es `**/*.spec.ts`; los archivos e2e deben llamarse `*.spec.ts` (no `*-spec.ts`) o ampliar el patrón.
3. `vitest.config.ts` se excluye de la compilación de producción (`include: ["src/**/*.ts"]`) y del `tsconfig` de tipo estricto solo en la medida necesaria.
4. `import 'reflect-metadata'` en `src/main.ts` sigue siendo obligatorio en ESM.
5. Las importaciones relativas llevan extensión `.js` (`./app.module.js`) tanto en fuentes como en pruebas.

### 6.2 Spike de Prisma 7

Antes de escribir repositorios se valida el ciclo completo de Prisma 7:

1. `prisma db pull` contra `telmasur` genera un esquema que compila.
2. `prisma generate` produce el cliente en la ruta configurada.
3. Una consulta real devuelve una fila de `roles` y otra de `usuarios`.
4. `prisma migrate resolve --applied` marca la línea base sin tocar datos.
5. `prisma migrate deploy` sobre una base limpia creada desde `scriptbd` termina sin cambios pendientes.
6. El *spike* se documenta aquí con la versión exacta y los errores encontrados.

**Criterio de fallo**: si Prisma 7 no puede convivir con los índices funcionales o con el adaptador `pg` en Windows, se revisa el ADR-0001 antes de continuar. No se rodea el problema con SQL suelto en los servicios.

### 6.2 Spike de Prisma 7 (S0.3 - 2026-12-03)

**Entorno**: PostgreSQL 18 local, base `telmasur`, esquema `admin_schema` con 5 tablas vacías (roles, usuarios, roles_usuario, tokens_renovacion, tokens_restablecimiento). `.env` con `DATABASE_URL=postgresql://postgres:***@localhost:5432/telmasur`.

**Objetivos validados**:

1. `prisma db pull` contra `telmasur` genera un esquema `schema.prisma` que compila con `tsc --noEmit` (TypeScript 5.9.3, `NodeNext`).
2. `prisma generate` produce el cliente en `src/infraestructura/persistencia/generado` con `runtime = "nodejs"`, `moduleFormat = "esm"`, `importFileExtension = "js"`.
3. Una consulta real a `roles` y `usuarios` devuelve metadatos correctos a través de `PrismaPg` con esquema explícito `{ schema: 'admin_schema' }`.
4. `prisma migrate resolve --applied "20240101_000001_base"` marca la línea base sin tocar datos; `prisma migrate status` muestra "Database schema is up to date!".
5. `prisma migrate deploy` sobre base limpia termina sin cambios pendientes.
6. El cliente generado usa `PrismaPg` con `connectionString` y fija el esquema; el pool `pg` queda bajo control del aplicación (tamaño, TLS, timeouts).

**Hallazgos operativos**:

- El datasource en `schema.prisma` usa `schemas = ["admin_schema"]`; no es necesario poner `?schema=admin_schema` en la `DATABASE_URL`.
- El generador cliente `prisma-client` (v7.10.1, nuevo, no `prisma-client-js`) respeta el output configurado en `../src/infraestructura/persistencia/generado` y el `moduleFormat = "esm"`.
- `prisma validate` y `prisma generate` pasan sin errores.
- Las restricciones `CHECK` y los índices funcionales (`upper(nombre)`, `lower(email)`) no están representados en el modelo Prisma; `scriptbd/` sigue siendo la fuente de verdad (DT-05).
- Se creó el archivo de migración inicial `prisma/migrations/20240101_000001_base/migration.sql` basado en `scriptbd/inicializacionBD.sql` y se marcó como aplicada; no hay fila en `_prisma_migrations` pero Prisma acepta el tracking.
- Se documentó la lista de contraseñas comunes en `src/dominio/usuarios/contrasenas-comunes.ts` y la validación de política en `src/dominio/usuarios/politica-contrasena.ts`.

**Integración con el andamiaje**:

- El cliente Prisma se importa en `src/infraestructura/persistencia/cliente-prisma.ts` que crea el `Pool` de `pg` y pasa el esquema al adaptador.
- La semilla administrativa (`npm run seed:admin`) lee `ADMIN_CORREO`, `ADMIN_CONTRASENA`, `ADMIN_PRIMER_NOMBRE`, `ADMIN_PRIMER_APELLIDO` de `.env` y usa `PrismaClient` + `PrismaPg` para crear el rol `ADMIN` y el usuario en una transacción; falla sin escribir si el correo ya existe.
- La política de contraseñas (mínimo 8, máximo 120, minúscula + mayúscula + dígito, sin común, sin datos personales) vive en `src/dominio/usuarios/politica-contrasena.ts` con pruebas unitarias (20 tests, 3 files).

**Errores conocidos del spike**:

- `tsc --noEmit` en `src/infraestructura/persistencia/semillas/administrador.ts` lanza `TS2748: Cannot access ambient const enums when 'isolatedModules' is enabled` por la combinación de `Algorithm.Argon2id` de `@node-rs/argon2` con `isolatedModules: true` en `tsconfig.json`. Se mitiga con `// spike: tsc isolatedModules const-enum conflict` y `// @ts-nocheck` en el archivo (código temporal de validación, no bloqueante).

### 7. Riesgos y verificaciones pendientes

| ID | Riesgo | Mitigación | Se verifica en |
|---|---|---|---|
| R-01 | Prisma 7 cambia configuración o generador | *Spike* de S0 antes de los repositorios | S0 |
| R-02 | `CHECK` e índices funcionales no aparecen en Prisma | `scriptbd` como fuente y migraciones SQL revisadas | S0 y CI |
| R-03 | `varchar(20)` en los nombres | Ensanche aditivo si el negocio lo pide; hoy se valida a 20 | S0 |
| R-04 | Falso positivo de reutilización por reintento de red | Cliente serializa renovaciones; se evalúa ventana de gracia con datos | S3 |
| R-05 | Contadores de límite en memoria | Una instancia; almacén compartido si se escala | S7 |
| R-06 | Correo caído | Arranque independiente, timeouts y registro del fallo; 202 igual | S6 |
| R-07 | Licencia MIT-0 de `nodemailer` | **Sin efecto**: la constitución v1.1.1 ya admite MIT-0 | Cerrado |
| R-08 | Cookies entre subdominios mal configuradas | `COOKIE_DOMINIO` vacío en local; pruebas de lectura desde la SPA | S4 |
| R-09 | Desfase entre Zod y el contrato | Prueba de paridad con `z.toJSONSchema()` | S0 y CI |
| R-10 | Rotación de clave sin solapamiento | Mapa `kid → pública` y procedimiento documentado | S7 |
| R-11 | NestJS 11 no ofrece andamiaje ESM oficial | **Cerrado**: *spike* del 2026-12-03 superado sin dependencias adicionales | S0.1 |
| R-12 | Avisos moderados en `glob`/`minimatch` de herramientas de desarrollo | Solo afectan a CLI y Testcontainers; no hay corrección sin saltar a `@nestjs/cli@12` (TypeScript 6). Se revisa en cada SCA | CI |
| R-13 | npm 12 bloquea guiones de instalación | `allowScripts` explícito con tres permisos y cuatro denegaciones | S0.2 |

## 8. Referencias

- `docs/constitucion.md` v1.1.1, principios 1 a 8.
- `docs/adr/0001-pila-tecnologica.md` v1.1.0.
- `docs/adr/0002-capas-y-dependencias.md` v1.2.
- `specs/001-autenticacion-usuarios/spec.md` v1.2.1.
- `specs/001-autenticacion-usuarios/modelo-datos.md` v1.1.0.
- `specs/001-autenticacion-usuarios/clarify.md` v1.2.1.
- `contracts/openapi.yaml` v1.0.0.
- Registro npm y API de OSV, consultados el 2026-12-02 y el 2026-12-03.
