# Plan de implementación — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.0.1 |
| Fecha | 2026-12-03 |
| Autoridad | Subordinado a `docs/constitucion.md`, a `specs/001-autenticacion-usuarios/spec.md` y al contrato `contracts/openapi.yaml` |
| Estado | **Aprobado**; pasar a S0 de inmediato |

> **Enmienda 1.0.1 (2026-12-03).** La pila se ajusta a NestJS 11.2.12 y `@nestjs/cli` 11.0.24 para mantener TypeScript 5.9.3. NestJS 12 exige TypeScript 6. Ver ADR-0001 (enmienda) y `research.md` v1.1.0. ESM y Vitest se conservan, pero la conversión desde el andamiaje CommonJS de NestJS 11 es manual y se valida en el *spike* de S0.

---

## 1. Contexto

- El esquema `admin_schema` está cerrado y verificado (`modelo-datos.md` v1.1.0).
- `spec.md` v1.2.1 ya incluye todos los requisitos funcionales (`RF-xxx`) y los escenarios de aceptación (`GH-8.x`).
- `clarify.md` 1.2.1 no deja preguntas abiertas: decisiones de esquema, contrato y pila están tomadas.
- `contracts/openapi.yaml` v1.0.0 es la fuente normativa de la API v1 y ya valida OpenAPI 3.1.0.
- `research.md` 1.1.0 resuelve las incógnitas técnicas (H-01 a H-06) y corrige un defecto real en el contrato.
- El principio 4 exige migraciones aditivas y versionadas; el principio 8 exige pruebas y checklist.
- No existe código de implementación; el punto de partida es S0 (andamiaje y *spike*).

## 2. Rebanadas de implementación (S0 → S8)

Cada rebanada es entregable independiente y tiene su propio *spike* de validación. No se empieza la siguiente hasta que la anterior pasa CI (pruebas + contrato + SCA).

### S0 — Andamiaje y *spike* de Prisma 7

| Tarea | Propósito | Comando | Validación |
|---|---|---|---|
| 2.1 | Crear proyecto NestJS 11.2.12 con TypeScript 5.9.3 exacto | `npx --yes @nestjs/cli@11.0.24 new adminusuarios-scaffold --strict --package-manager npm --skip-git --skip-install`; fusionar en la raíz y convertir a ESM + Vitest | `tsc --noEmit` sin errores; Vitest resuelve metadatos de decoradores; `node dist/main.js` sirve `GET /health/live` |
| 2.2 | Instalar y verificar dependencias | `npm ci` + `npm audit --audit-level=high` + OSV Scanner | 0 avisos críticos ni altos |
| 2.3 | Configurar Prisma 7 con `prisma.config.ts` y `@prisma/adapter-pg` | Importar `PrismaPg`, punto DIRECT_URL, pool `pg` | *spike* de S0 cerrado (ver `research.md` DT-01) |
| 2.4 | Introspección y migración base | `prisma db pull` → compila; `prisma migrate resolve --applied` sobre base de `scriptbd` | `pg_dump --schema-only` idéntico |
| 2.5 | Generar cliente Prisma y primeros repositorios | `prisma generate`; `ServicioUsuarios` y `RepositorioUsuarios` | Tipos generados no salen de `infraestructura/persistencia` |

La CLI 11 no tiene `--type esm`: genera CommonJS con Jest. La conversión a ESM + Vitest y la comprobación de metadatos de decoradores son la primera puerta de S0.1. El *spike* del 2026-12-03 ya la superó sin dependencias adicionales (ver `research.md` 6.1): `tsconfig.build.json` debe fijar `"rootDir": "./src"` y `"include": ["src/**/*.ts"]`, y las pruebas e2e deben terminar en `.spec.ts`. Si Vitest no resolviera la inyección de dependencias, se añade `unplugin-swc` + `@swc/core` como dependencia de desarrollo, se registra en `research.md` y se repite la puerta SCA.

### S1 — Seguridad transversal: autenticación, CSRF, CORS

| Tarea | Propósito | Validación |
|---|---|---|
| 3.1 | Guard `Auth` que exige `bearerAuth` y verifica `iss`/`aud`/`kid` | 401 idéntico en los cuatro casos de fallo (RF-005/PA-06 = A) |
| 3.2 | Guard `Roles` que bloquea operaciones no `ADMIN` | 403 cuando falta el rol |
| 3.3 | Middleware CSRF: tiempo constante, `Origin` vs lista, cookie legible vs `X-CSRF-Token` | 403 si falta o no coincide; también se exige `Origin` permitido |
| 3.4 | CORS: origen exacto de la SPA, `Access-Control-Allow-Credentials: true`, nunca `*` | Prueba con `Origin` distinto al de la lista |
| 3.5 | Configuración de cookies: `renovacion` con `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/autenticacion`; `csrf_token` sin `HttpOnly`, `Path=/`, `Domain` condicional | Integración: crear cookie y leerla con `document.cookie` desde la SPA |

### S2 — Registro y salud

| Tarea | Propósito | Validación |
|---|---|---|
| 4.1 | Filtro de excepción global → `application/problem+json` con `type`, `title`, `status`, `detail`, `instance` y `errores` para validación | Cada código 400/401/403/404/409/422/429/503 tiene su *response* en el contrato |
| 4.2 | Health checks `/health/live` y `/health/ready` con respuestas normalizadas | `/health/ready` falla cuando PostgreSQL no responde |
| 4.3 | Registro estructurado con `pino`/`pino-http`, generación de `X-Request-Id` y redacción de secretos | Prueba que ningún hash/token aparece en la salida |

### S3 — Login, renovación y cierre de sesión

| Tarea | Propósito | Validación |
|---|---|---|
| 5.1 | `POST /api/v1/autenticacion/iniciar-sesion` con credenciales | 200 + token + cookies; 401 idéntico para todos los casos de fallo |
| 5.2 | `POST /api/v1/autenticacion/renovar` con rotación y reutilización detectada | 200 nuevo token y cookie rotada; 401 genérico si la familia ya estaba consumida |
| 5.3 | `POST /api/v1/autenticacion/cerrar-sesion` revoca la familia y expide ambas cookies expiradas | 204 aun cuando la cookie ya no fuera válida; idempotente |
| 5.4 | Bloqueo: 3 intentos fallidos → 15 min; contador nunca revelado | 401 genérico también si la cuenta está bloqueada |
| 5.5 | `POST /api/v1/autenticacion/solicitar-restablecimiento` siempre 202, envío mínimo constante | 429 con `Retry-After`; fallo de SMTP no cambia el 202 |
| 5.6 | `POST /api/v1/autenticacion/restablecer-contrasena` consume token, define nueva contraseña, revoca todas las sesiones | 204; 400 token inválido o expirado; 429 con `Retry-After` |

### S4 — Perfil y cambio de contraseña

| Tarea | Propósito | Validación |
|---|---|---|
| 6.1 | `GET /api/v1/autenticacion/perfil` devuelve el propio perfil con 4 name fields, roles, `esta_activo`, `debe_cambiar_contrasena` | Nunca incluye hash ni intentos fallidos |
| 6.2 | `POST /api/v1/autenticacion/cambiar-contrasena` con contraseña actual y nueva | 200 nuevo token + fin de cambio obligatorio; 401 si la actual es incorrecta (422 si no cumple política) |
| 6.3 | Mientras cambio obligatorio: solo perfil, cambio, renovar y cerrar sesión son 403 | 403 con mensaje distintivo cuando `debe_cambiar_contrasena = true` |

### S5 — Gestión de usuarios (solo `ADMIN`)

| Tarea | Propósito | Validación |
|---|---|---|
| 7.1 | `GET /api/v1/usuarios` con paginación (`pagina`, `por_pagina` defecto 20, máximo 100), orden por correo ascendente y `meta.total` | Filtros de texto sobre nombre y correo; 401/403 |
| 7.2 | `GET /api/v1/usuarios/{id}` con roles | 404 si no existe |
| 7.3 | `POST /api/v1/usuarios` crea usuario activo, con cambio obligatorio y roles opcionales (`[]` permitido) | Si un rol no existe, 404 y nada se crea |
| 7.4 | `PUT /api/v1/usuarios/{id}` reemplazo completo de 6 claves; segundos admiten `null` | 422 si falta obligatorio; 409 duplicado; protección último admin |
| 7.5 | `DELETE /api/v1/usuarios/{id}` eliminación física con limpieza transaccional | 409 si se intenta borrar al propio usuario o al último admin |
| 7.6 | `PUT /api/v1/usuarios/{id}/roles` reemplaza el conjunto | 200 con usuario actualizado; vacío deja sin roles |
| 7.7 | `POST /api/v1/usuarios/{id}/roles/{rol_id}` y `DELETE /api/v1/usuarios/{id}/roles/{rol_id}` añaden/quitan uno | 204 idempotente; 409 si quitar dejaría sin admin; 404 rol inexistente |
| 7.8 | `POST /api/v1/usuarios/{id}/restablecer-contrasena` asigna contraseña temporal al otro usuario | 204; revoca todas sus sesiones |

### S6 — Roles y catálogo

| Tarea | Propósito | Validación |
|---|---|---|
| 8.1 | `GET /api/v1/roles` lista corta sin paginar, orden ascendente | 401/403 |
| 8.2 | `POST /api/v1/roles` crea rol; nombre normalizado a mayúsculas, único funcional `upper(nombre)` | 409 nombre duplicado; 409 si intentas renombrar `ADMIN` |
| 8.3 | `GET /api/v1/roles/{id}` consulta rol | 404 |
| 8.4 | `PUT /api/v1/roles/{id}` reemplaza nombre y descripción (ambos obligatorios) | 409 si intentas cambiar el nombre de `ADMIN` |
| 8.5 | `DELETE /api/v1/roles/{id}` elimina solo si no tiene usuarios asignados | 409 si tiene usuarios; `RESTRICT` en FK |

### S7 — Límites de abuso y observabilidad

| Tarea | Propósito | Validación |
|---|---|---|
| 9.1 | `@nestjs/throttler` guards: login 10/min por IP y 5/min por cuenta; restablecimiento 3/15 min por correo y 10/h por IP | 429 con `Retry-After` |
| 9.2 | Filtro de registro que redige `authorization`, `cookie`, `set-cookie`, `contrasena*` y `token*` | Prueba de redacción |
| 9.3 | Identificador de petición correlacionable (header y respuesta) | `X-Request-Id` |

### S8 — Despliegue y quickstart

| Tarea | Propósito | Validación |
|---|---|---|
| 10.1 | `docker-compose` con PostgreSQL 18 y Mailpit; `Dockerfile` multietapa, `npm ci` reproducible | Imagen levanta sin correo y `/health/ready` responde |
| 10.2 | `quickstart.md` desde un clon limpio: `npm ci`, `prisma migrate deploy`, arranque, primera seed | Documento aprobado como salida de S8 |
| 10.3 | SCA: todas las dependencias tienen licencia permisiva, versión exacta y 0 avisos OSV | CI bloquea si falla |
| 10.4 | Constitución: ruta del contrato (`contracts/openapi.yaml`) y `nodemailer` MIT-0 corregidos | Revisión de coherencia |

## 3. Dependencias de las rebanadas

| Slice | Bloquea | Comentario |
|---|---|---|
| S0 | Ninguna | Andamiaje puro |
| S1 | S0 | Necesita cliente Prisma y tipos generados |
| S2 | S1 | Depende de los guards y del módulo de registro |
| S3 | S1+S2 | Login/renovar/cerrar requieren los tres |
| S4 | S1 | Perfil y cambio de contraseña requieren autenticación y guard |
| S5 | S4+S1 | Gestión de usuarios requiere autenticación y guard ADMIN |
| S6 | S1 | Roles requieren autenticación y guard ADMIN |
| S7 | S1+S6 | Límites requieren guards + throttle; roles ya están hechos |
| S8 | S7 | Despliegue necesita todo el anterior |

## 4. Listas de verificación pendientes

- `checklists/seguridad.md` — rotación, expiración, bloqueo, CSRF, enumeración, tiempo de respuesta mínimo.
- `checklists/contrato.md` — paridad Zod ↔ OpenAPI, respuestas de error, esquemas anulables.
- `checklists/ci.md` — `npm ci`, `npm audit`, OSV, cobertura, Spectral, tests por rebanada.

## 5. Criterios de aceptación de cada rebanada

Cada rebanada S_x pasa CI cuando:

1. **Pruebas**: todos los tests de la rebanada pasan, incluyendo los de contrato.
2. **Cobertura**: ≥ 90 % líneas/branches en `dominio` y `aplicación`; ≥ 80 % global (principio 5).
3. **Contrato**: Spectral sin errores bloqueantes; cada respuesta real contra el contrato OpenAPI válido.
4. **SCA**: `npm audit --audit-level=high` y OSV Scanner sin hallazgos críticos.
5. **Documentación**: `quickstart.md` o `trazabilidad.md` actualizados para la rebanada.

## 6. Orden de trabajo recomendado

| Semana | Objetivo |
|---|---|
| 1 | S0: andamiaje, Prisma 7, *spike*, base nueva, migración base |
| 2 | S1: seguridad transversal, CORS, cookies, guards |
| 3 | S2: registro y health checks |
| 4 | S3: login, renovar, cerrar sesión, bloqueo |
| 5 | S4: perfil, cambio de contraseña |
| 6 | S5: gestión de usuarios (ADMIN) |
| 7 | S6: roles y catálogo |
| 8 | S7: límites de abuso |
| 9 | S8: despliegue, quickstart, listas, cierre de gobernanza |

## 7. Referencias

- `docs/constitucion.md` v1.1.1, principios 1 a 8.
- `docs/adr/0001-pila-tecnologica.md` v1.1.0.
- `docs/adr/0002-capas-y-dependencias.md` v1.2.
- `specs/001-autenticacion-usuarios/spec.md` v1.2.1.
- `specs/001-autenticacion-usuarios/modelo-datos.md` v1.1.0.
- `specs/001-autenticacion-usuarios/clarify.md` 1.2.1.
- `specs/001-autenticacion-usuarios/research.md` 1.1.0.
- `contracts/openapi.yaml` v1.0.0.
- `scriptbd/` — migraciones baseline y aditivas.

---

**Fin del plan.** Cada rebanada se entrega, prueba y aprobará antes de pasar a la siguiente. No hay implementación sin documento de aceptación firmado.
