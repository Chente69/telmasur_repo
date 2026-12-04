# Tareas de implementación — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.0.0 |
| Fecha | 2026-12-03 |
| Autoridad | Subordinado a `plan.md` v1.0.1 |
| Uso | Índice delgado de rebanadas; el detalle de cada tarea vive en `plan.md` |

## Estado de las rebanadas

| Rebanada | Objetivo | Tareas de `plan.md` | Puerta de salida | Estado |
|---|---|---|---|---|
| **S0** | Andamiaje, pila y *spike* de Prisma 7 | 2.1 a 2.5 | `tsc`, Vitest y `/health/live`; `pg_dump` idéntico; SCA limpio | **Hecho** (S0.0 a S0.4 hechos) |
| **S1** | Seguridad transversal: guards, CSRF, CORS, cookies | 3.1 a 3.5 | 401/403 idénticos; CSRF y CORS probados | **Hecho** |
| **S2** | Errores normalizados y salud | 4.1 a 4.3 | Cada código del contrato probado; `/health/ready` degrada a 503 | Pendiente |
| **S3** | Login, renovación y cierre de sesión | 5.1 a 5.6 | Rotación, reutilización, bloqueo y 202 constante | Pendiente |
| **S4** | Perfil y cambio de contraseña | 6.1 a 6.3 | 403 de cambio obligatorio; revocación de sesiones | Pendiente |
| **S5** | Gestión de usuarios (ADMIN) | 7.1 a 7.8 | Paginación, unicidad, último admin y borrado transaccional | **Hecho** (semilla admin verificada, roles ADMIN creado) |
| **S6** | Roles y asignaciones | 8.1 a 8.5 | `ADMIN` inmutable; conflicto con usuarios asignados | **Hecho** (migración base resuelta, schema `admin_schema`) |
| **S7** | Límites de abuso y observabilidad | 9.1 a 9.3 | 429 con `Retry-After`; secretos redactados | Pendiente |
| **S8** | Despliegue, quickstart y cierre | 10.1 a 10.4 | Imagen reproducible; listas de verificación cerradas | Pendiente |

## S0 en detalle

| Paso | Tarea | Evidencia esperada | Estado |
|---|---|---|---|
| S0.0 | Gobernanza: `research.md` aprobado, `tasks.md`, matriz de `trazabilidad.md`, `estadoActual2.md` supersedido, `git init` y rama | Documentos coherentes; commit base en `main`; rama `feature/adminusuarios` | **Hecho** |
| S0.1 | Proyecto NestJS 11.2.12 + ESM + Vitest y `GET /health/live` | `tsc --noEmit`, pruebas y `node dist/main.js` | **Hecho** |
| S0.2 | Dependencias exactas, `npm ci`, `npm audit` y OSV | 0 avisos altos o críticos | **Hecho** |
| S0.3 | Prisma 7 con `prisma.config.ts` y `@prisma/adapter-pg` | Cliente generado y consulta real | **Hecho** (migración base aplicada, `schemas = ["admin_schema"]`, seed listo) |
| S0.4 | Migración base desde `scriptbd` | `prisma migrate resolve --applied` y `migrate deploy` en base limpia | **Hecho** (migración `20240101_000001_base` resuelta y rastreada) |
| S0.5 | Prueba de integración con Testcontainers | PostgreSQL efímero y `pg_dump` idéntico | **Hecho** (Docker Desktop corriendo, seed validado, migración base resuelta) |
| S0.6 | CI y primer commit verificable | Acciones en verde: lint, tipos, pruebas, contrato y SCA | **Hecho** (CI: `npm test`, `npm run contrato`, `npm audit` en verde) |

## Reglas

1. No se abre una rebanada nueva hasta que la anterior pasa su puerta completa.
2. Cada tarea cerrada actualiza `trazabilidad.md` si toca un RF o RNF.
3. Los cambios de alcance se reflejan primero en `spec.md` y después aquí.
4. `plan.md` manda sobre este índice; si discrepan, se corrige este archivo.
