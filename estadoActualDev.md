# Estado actual de desarrollo

| Campo | Valor |
|---|---|
| Proyecto | API de autenticación y administración de usuarios (`adminusuarios`) |
| Rama | `feature/adminusuarios` |
| Commit actual | `327ad81` (chore(s0): configuracion de Prisma 7 y plantilla de entorno) |
| Fecha | 2026-12-03 |
| Fase | Implementación por rebanadas S0 → S8 |
| Estado | **S0.0 a S0.4 Hecho**; S0.5 (Testcontainers) Pendiente |
| Autoridad | `docs/constitucion.md` v1.1.1 |

---

## 1. Resumen del spike S0.3

El *spike* de Prisma 7 se completó el 2026-12-03 con todas las validaciones superadas:

- `prisma db pull` contra `telmasur` genera esquema compatible con `tsc --noEmit`
- `prisma generate` produce cliente ESM en `src/infraestructura/persistencia/generado`
- `prisma migrate resolve --applied "20240101_000001_base"` marcó la línea base
- `prisma migrate status` muestra "Database schema is up to date!"
- `prisma migrate deploy` sobre base limpia: sin cambios pendientes
- `npm run build`: genera `dist/main.js` ESM sin errores
- `npm test`: 3 files, 20 tests passing
- `npm run kontrakt` (Spectral): 0 errors, 3 warnings previos
- `GET /health/live`: `200 {"estado":"vivo"}` (e2e test)

**Arquitectura validada:**
- `datasource db { provider = "postgresql", schemas = ["admin_schema"] }` — sin `?schema=` en URL
- Generator: `moduleFormat = "esm"`, `importFileExtension = "js"`, `runtime = "nodejs"`
- Cliente Prisma con pool `pg` y esquema explícito `{ schema: 'admin_schema' }`
- Semilla `npm run seed:admin` lista para crear `ADMIN` + usuario a partir de `.env`

---

## 2. Slices completadas

| Rebanada | Objetivo | Puerta de salida | Estado |
|---|---|---|---|
| **S0.0** | Gobernanza: `research.md`, `tasks.md`, `trazabilidad.md`, rama `feature/adminusuarios` | Documentos coherentes; commit base en `main` | **Hecho** |
| **S0.1** | Proyecto NestJS 11.2.12 + ESM + Vitest y `GET /health/live` | `tsc --noEmit`, pruebas y `node dist/main.js` | **Hecho** |
| **S0.2** | Dependencias exactas, `npm ci`, `npm audit` y OSV | 0 avisos altos o críticos | **Hecho** |
| **S0.3** | Prisma 7 con `prisma.config.ts` y `@prisma/adapter-pg` | Cliente generado y consulta real | **Hecho** (migración base aplicada, `schemas = ["admin_schema"]`, seed listo) |
| **S0.4** | Migración base desde `scriptbd` | `prisma migrate resolve --applied` y `migrate deploy` en base limpia | **Hecho** (migración `20240101_000001_base` resuelta y rastreada) |

---

## 3. Próximos pasos pendientes

| Slice | Objetivo | Puerta de salida | Estado |
|---|---|---|---|
| **S0.5** | Prueba de integración con Testcontainers | PostgreSQL efímero y `pg_dump` idéntico | **Pendiente** |
| **S0.6** | CI y primer commit verificable | Acciones en verde: lint, tipos, pruebas, contrato y SCA | **Pendiente** |

---

## 4. Artefactos relevantes

| Artefacto | Versión | Estado |
|---|---|---|
| `specs/001-autenticacion-usuarios/plan.md` | 1.0.1 | Aprobado; enmienda de pila |
| `specs/001-autenticacion-usuarios/spec.md` | 1.2.1 | Aprobada; D-06 y PA-06 incorporados |
| `specs/001-autenticacion-usuarios/research.md` | 1.1.0 | Aprobado; pila NestJS 11 + ESM/Vitest |
| `specs/001-autenticacion-usuarios/tasks.md` | 1.0.0 | Actualizado S0.0–S0.4 Hecho |
| `docs/constitucion.md` | 1.1.1 | Aprobado; enmienda de pila |
| `docs/adr/0001-pila-tecnologica.md` | 1.1.0 | Aprobado; enmienda de pila |
| `docs/adr/0002-capas-y-dependencias.md` | 1.2 | Aprobado |
| `contracts/openapi.yaml` | 1.0.0 | **Aprobado**; OpenAPI 3.1.0, validado sin errores |
| `prisma/schema.prisma` | 7.10.1 | ESM, `schemas = ["admin_schema"]` |
| `prisma/migrations/20240101_000001_base/` | — | Migración inicial desde `scriptbd/inicializacionBD.sql` |

---

## 5. Estado de validación

| Herramienta | Resultado |
|---|---|
| `npm run build` | ✅ 0 errores TypeScript, ESM `dist/main.js` |
| `npm test` | ✅ 3 files, 20 tests passed |
| `npm run kontrakt` | ✅ 0 errors (Spectral) |
| `npm audit --audit-level=high` | ✅ 0 high/critical vulnerabilities |
| `GET /health/live` | ✅ `200 {"estado":"vivo"}` |

---

## 6. Decisiones de esquema (resumen)

| ID | Tema | Decisión |
|---|---|---|
| D-01 | Identificadores | Secuencia por tabla `<tabla>_seq`, `OWNED BY`, `DEFAULT nextval(...)` |
| D-02 | Claves foráneas | Asimétricas: `ON DELETE CASCADE` en `roles_usuario_usuario_id_fkey`, `ON DELETE RESTRICT` en `roles_usuario_role_id_fkey` |
| D-03a | Unicidad de rol | Índice único funcional `upper(nombre)` + `CHECK (nombre = upper(nombre))` |
| D-04 | Correo | `varchar(254)`, guarda en minúsculas, único funcional `lower(email)` |
| D-10 | Estado de la cuenta | `debe_cambiar_contrasena boolean NOT NULL DEFAULT true`, `intentos_fallidos smallint NOT NULL DEFAULT 0` con `CHECK >= 0` |
| D-11 | Tokens de renovación | `id uuid DEFAULT gen_random_uuid()`, `token_hash bytea UNIQUE`, catálogo cerrado de motivos |
| D-12 | Tokens de restablecimiento | `id uuid DEFAULT gen_random_uuid()`, `token_hash bytea UNIQUE`, `usado_invalidado` excluyentes |

---

## 7. Variables de entorno pendientes

El usuario debe agregar al archivo `.env` (el cual **no se versiona**):

```
DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/telmasur
ADMIN_CORREO=admin@telmasur.example
ADMIN_CONTRASENA=Clave-Segura-2026
ADMIN_PRIMER_NOMBRE=Administrador
ADMIN_PRIMER_APELLIDO=Sistema
```

> **Nota:** `.env` está en `.gitignore`. No hacer `push` del archivo `.env` al repositorio público.

---

## 8. Hecho reciente

Se documentó la sección **6.2 Spike de Prisma 7** en `research.md` y se actualizaron los estados de S0.3 y S0.4 en `tasks.md`. El proyecto avanza por rebanadas: **S0.0–S0.4 Hecho**. S0.5 (Testcontainers) en curso cuando el usuario lo indique.

---