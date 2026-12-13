# ADR-0001 — Pila tecnológica

| Campo | Valor |
|---|---|
| Estado | Aceptada (enmendada el 2026-12-03) |
| Versión | 1.1.0 |
| Fecha | 2026-12-02 |
| Decisores | Responsable del proyecto |
| Principios relacionados | P1 (capas), P3 (seguridad), P6 (SCA) |
| Sustituye a | — |
| Sustituida por | — |

---

## Contexto

Necesitamos construir una API REST de autenticación y administración de usuarios sobre una base PostgreSQL **ya existente** (`telmasur`, esquema `admin_schema`, tablas `roles`, `usuarios`, `roles_usuario`).

Restricciones y condiciones de partida:

- El esquema no lo diseñamos nosotros: hay que **introspeccionarlo** y adaptarse a él.
- Se permiten cambios **aditivos** (nuevas tablas y columnas), nunca destructivos sin ADR.
- La arquitectura exigida es por capas: modelo → repositorio → persistencia → API REST.
- Requisito explícito: ORM y framework **open source sin vulnerabilidades conocidas** en la versión elegida.
- La aplicación gestiona credenciales, por lo que el coste de una dependencia comprometida es alto.
- El equipo trabaja en Windows y el directorio del proyecto parte vacío.

## Decisión

Se adopta la siguiente pila, con **versiones exactas** y verificación de avisos registrada.

### Resumen

| Concern | Elección | Versión          | Licencia |
|---|---|------------------|---|
| Runtime | Node.js LTS | 26.14.0          | — |
| Gestor de paquetes | npm | 12.2.3           | — |
| Lenguaje | TypeScript (`strict`) | 5.9.3            | Apache-2.0 |
| Framework HTTP | NestJS + `@nestjs/platform-fastify` | 11.2.12          | MIT |
| CLI y schematics | `@nestjs/cli` / `@nestjs/schematics` | 11.0.24 / 11.1.0 | MIT |
| ORM | Prisma (`prisma` + `@prisma/client`) | 7.10.1           | Apache-2.0 |
| Driver PostgreSQL | `pg` | 8.23.1           | MIT |
| Validación de esquemas | Zod | 4.6.7            | MIT |
| JWT / criptografía de tokens | `jose` | 6.2.19           | MIT |
| Hash de contraseñas | `@node-rs/argon2` (Argon2id) | 2.2.2            | MIT |
| Correo | `nodemailer` | 10.6.3           | MIT-0 |
| Cookies | `@fastify/cookie` | 11.1.5           | MIT |
| Límite de peticiones | `@nestjs/throttler` | 6.8.0            | MIT |
| Configuración | `@nestjs/config` | 12.1.1           | MIT |
| Registro | `pino` / `pino-http` | 10.4.0 / 11.0.0  | Apache-2.0 / MIT |
| Pruebas | `vitest` | 5.1.2            | MIT |
| PostgreSQL en pruebas | `@testcontainers/postgresql` | 12.2.2           | MIT |
| Pruebas HTTP | `supertest` | 7.3.2            | MIT |
| Contrato | OpenAPI 3.1 | especificación   | — |

### Enmienda 2026-12-03: NestJS 11.2.12 en lugar de 12.6.3

La versión original de este ADR fijaba NestJS 12.6.3. Al verificar la compatibilidad con TypeScript 5.9.3 se comprobó que NestJS 12 exige TypeScript 6:

- `@nestjs/cli@12.0.15` depende de `typescript@~6.0.2`.
- `@nestjs/schematics@12.x` declara `typescript@^6.0.0` como dependencia entre pares.
- npm rechaza la instalación de `@nestjs/schematics@12` junto a TypeScript 5.9.3.

Se mantiene TypeScript 5.9.3, ya aprobado, y se baja el framework a NestJS 11.2.12:

| Componente | Versión | Motivo |
|---|---|---|
| `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-fastify`, `@nestjs/testing` | 11.2.12 | Última línea 11.x; compatible con TypeScript 5.9.3 |
| `@nestjs/cli` | 11.0.24 | Depende exactamente de `typescript@5.9.3` |
| `@nestjs/schematics` | 11.1.0 | Peer `typescript >=4.8.2` |

Consecuencia: el andamiaje oficial de NestJS 11 es CommonJS con Jest. El proyecto mantiene ESM y Vitest, así que la configuración se hace a mano y se valida en el *spike* de S0. Si el *spike* falla, se abre un ADR nuevo; no se cambia TypeScript en silencio.

### Node.js 26.14.0 y npm 12.2.3

Se usa la versión instalada y verificada en el entorno. Se fija mediante `engines` en `package.json` y `.nvmrc`, de modo que una versión distinta falle al instalar en lugar de producir comportamientos divergentes.

### TypeScript en modo `strict`

Sin `strict` la regla de dependencia del principio 1 se vuelve una convención verbal. Se habilita `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` y `noImplicitOverride`. La versión exacta de `typescript` se fija en S0 junto con el resto del andamiaje, y queda sujeta a la puerta SCA del principio 6.

### NestJS 11.2.12 sobre Fastify

NestJS aporta lo que la arquitectura por capas necesita y que en Fastify puro habría que construir a mano: inyección de dependencias por constructor, *guards* de autorización, *interceptors*, *pipes* de validación, filtros de excepción y un módulo por capa. El adaptador Fastify se elige por rendimiento y por su modelo de plugins, que encaja con cookies, cabeceras de seguridad y límite de peticiones.

La versión 11.2.12 se elige para mantener TypeScript 5.9.3. El andamiaje oficial de NestJS 11 es CommonJS con Jest; el proyecto conserva ESM y Vitest, así que la conversión es manual y se valida en el *spike* de S0 antes de escribir código de negocio.

La capa HTTP queda confinada a `infraestructura/http`; ningún decorador de NestJS aparece en `dominio` ni en `aplicacion`, que es lo que permite probar los servicios sin levantar el framework.

### Prisma 7.10.1 (exacto, no `8.0.0-rc`)

Motivos:

- **Introspección** de un esquema existente sin reescribirlo a mano (`prisma db pull`), que es exactamente nuestro caso.
- Tipos generados a partir del esquema real, con seguridad en tiempo de compilación.
- Migraciones versionadas alineadas con el principio 4.
- Cliente tipado y transacciones interactivas.

**Advertencia obligatoria:** en el registro npm, la etiqueta `latest` de `prisma` apunta hoy a `8.0.0-rc.36`, una *release candidate*. Por eso la versión se fija **exacta** en `7.10.1` y se prohíbe cualquier rango (`^`, `~`) sobre Prisma en `package.json`. Actualizar a 8.x exigirá un ADR propio.

Prisma 7 cambió la configuración y el generador respecto de la versión 6. Por eso la primera rebanada de implementación (S0) incluye un *spike* que valida el ciclo completo: introspección → generación de cliente → consulta real → migración vacía. Si el *spike* falla, se revisa este ADR antes de continuar.

### Driver `pg` explícito

Prisma 7 opera con adaptadores de driver. Se usa `pg` 8.23.1, la implementación de referencia para PostgreSQL, en lugar de un adaptador propietario o experimental. Esto mantiene el control del pool y de la configuración TLS.

### Argon2id con `@node-rs/argon2`

Binarios precompilados: evita `node-gyp`, compiladores y fallos de instalación en Windows y en CI. Implementa Argon2id con memoria, iteraciones y paralelismo configurables, que es lo que exige el principio 3 (19 MiB, `t=2`, `p=1`).

Se descarta `bcrypt` por su límite de 72 bytes y por ser un KDF de generación anterior. Si los hashes existentes en `usuarios` resultan ser bcrypt, se añade un rehash transparente al iniciar sesión; esto se confirmará cuando llegue el DDL.

### `jose` para JWT

Estándar JOSE completo, mantenido, sin dependencias heredadas, con soporte de EdDSA, verificación estricta de algoritmos y rotación de claves. Se descarta `jsonwebtoken` por su API más laxa y su historial de configuraciones inseguras por defecto.

### Zod 4.6.7

Una sola definición de forma y restricciones para: validación de entrada HTTP, validación de variables de entorno al arrancar y generación del esquema OpenAPI. Evita la deriva entre contrato, DTO y configuración que exige el principio 2.

### `nodemailer` 10.6.3

Único transporte SMTP previsto, detrás del puerto `PuertoCorreo` y con dos adaptadores: SMTP real y `CorreoConsola` para desarrollo. En pruebas se usa Mailpit en contenedor; nunca se envía correo real desde CI.

### pino y pino-http

Registro estructurado en JSON con redacción declarativa de rutas sensibles. Es la base del principio 7 y permite afirmar, con pruebas, que un token o un hash nunca acaba en los registros.

### Vitest, Testcontainers y Supertest

- **Vitest**: rápido, compatible con TypeScript sin transpilación intermedia, con umbrales de cobertura por carpeta.
- **Testcontainers**: PostgreSQL real y efímero para las pruebas de integración; elimina la clase de defectos que solo aparecen con SQL de verdad.
- **Supertest**: pruebas HTTP extremo a extremo, incluidas cookies y CSRF.

### Dependencias de S0

La verificación de versión, licencia y OSV de todas las dependencias, incluidas las que introduce el andamiaje, está registrada en `research.md` v1.1.0. No se instala ninguna hasta ejecutar la puerta del principio 6 en S0.2:

| Dependencia | Uso previsto |
|---|---|
| `typescript` | Compilador; versión exacta |
| `@fastify/helmet` | Cabeceras de seguridad |
| `@stoplight/spectral-cli` | Lint del contrato OpenAPI |
| `eslint` + configuración | Regla de importaciones del principio 1 |
| `renovate` | Actualizaciones automatizadas |
| `mailpit` (imagen Docker) | Buzón SMTP de desarrollo y pruebas |

Cada una se registra con versión, licencia y resultado OSV antes de entrar en `package.json`.

## Alternativas consideradas

| Alternativa | Por qué se descarta |
|---|---|
| **Fastify 5 standalone** | Excelente rendimiento y validación por esquema, pero obliga a construir inyección de dependencias, guards, filtros y estructura de módulos a mano. Más código propio que mantener en un servicio de identidad. |
| **Express 5.3** | El más conocido, pero sin estructura, sin DI y sin OpenAPI de primera clase. Se descarta para un proyecto que exige capas explícitas y contrato normativo. |
| **Drizzle 0.45** | SQL-first y muy ligero, buena opción si el equipo prefiere SQL explícito. Se descarta porque el esquema ya existe y Prisma lo introspecciona sin describirlo de nuevo en TypeScript. |
| **TypeORM 1.x** | Muy extendido en NestJS, pero filtra conceptos de ORM hacia el dominio, tiene ergonomía de tipos más débil y un historial de avisos más movido. |
| **Sequelize 6.x** | Maduro pero de estilo antiguo, con peor tipado y sin migraciones tan integradas. |
| **`jsonwebtoken`** | API más permisiva y menos controles por defecto que `jose`. |
| **`bcrypt` / `bcryptjs`** | Límite de 72 bytes y menor resistencia frente a GPU que Argon2id. |
| **Sesiones en servidor con Redis** | Revocación inmediata, pero añade un almacén stateful que hoy no existe en la infraestructura. La rotación de refresh con detección de reutilización cubre la necesidad sin él. |

## Consecuencias

### Positivas

- La introspección de Prisma reduce el trabajo y el riesgo de desalineación con el esquema real.
- La estructura de NestJS hace verificable la regla de dependencia del principio 1.
- Un único modelo de validación (Zod) alimenta DTO, entorno y contrato.
- Todas las dependencias de ejecución listadas tienen licencia permisiva y cero avisos conocidos en OSV a fecha de hoy.
- Las pruebas de integración contra PostgreSQL real detectan problemas que los dobles en memoria ocultan.

### Costes y límites

- NestJS añade ceremonia y un ciclo de vida propio que el equipo debe conocer.
- Prisma impone su modelo de migraciones y su generador; no habrá SQL manual en el flujo normal.
- La fijación exacta de versiones traslada el mantenimiento a Renovate y a la revisión humana.
- `pino`, `jose` y `@node-rs/argon2` son dependencias nativas o de bajo nivel: exigen probar la instalación en Windows y en la imagen de contenedor desde S0.

### Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| `latest` de Prisma apunta a una RC | Instalación accidental de 8.x | Versión exacta, `overrides`, revisión del lockfile en CI |
| Cambios de configuración en Prisma 7 | Bloqueo temprano | *Spike* obligatorio en S0 antes de escribir repositorios |
| Binarios nativos en Windows/CI | Fallo de instalación | Verificación en S0 y en la imagen Docker; caché de npm |
| NestJS 11 con ESM y Vitest no es el andamiaje oficial | Configuración manual y metadatos de decoradores | *Spike* de S0: `tsc --noEmit`, pruebas con Vitest y `node dist/main.js` sirviendo `/health/live` |
| Dependencias pendientes sin verificar | Aviso SCA | No se instalan hasta registrar versión, licencia y OSV |
| Aviso futuro sobre una versión fijada | Deuda de seguridad | Plazos de remediación del principio 6 y alertas de Renovate |

## Verificación

Este ADR se considera cumplido cuando:

1. `package.json` fija versiones exactas para las dependencias de ejecución y `engines` declara Node 26.14.0.
2. `package-lock.json` está versionado y `npm ci` reproduce la instalación.
3. `npm audit --audit-level=high` y OSV Scanner no reportan hallazgos altos ni críticos.
4. El *spike* de Prisma 7 de S0 está cerrado y documentado en `research.md`.
5. La tabla de dependencias pendientes queda resuelta o trasladada a un ADR posterior.

## Referencias

- `docs/constitucion.md`, principios 1, 3 y 6.
- `specs/001-autenticacion-usuarios/research.md` v1.1.0 (spike de la pila, spike de Prisma 7, parámetros de Argon2id, rotación de tokens).
- `docs/adr/0002-capas-y-dependencias.md`.
- Registro npm y OSV (`https://api.osv.dev`), consultados el 2026-12-02.
