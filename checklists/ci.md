# Checklist de CI — Calidad y Seguridad

## Paquetezas y dependencias
- [ ] `npm ci` reproducible (lockfile `package-lock.json`)
- [ ] `npm audit --audit-level=high` — 0 avisos críticos ni altos
- [ ] OSV Scanner sobre versiones exactas (consultado 2026-12-02) — 0 avisos
- [ ] Todas las dependencias tienen versión exacta (ningún rango `^` o `~`)

## Pruebas y cobertura
- [ ] Vitest: ≥ 90 % líneas/branches en carpetas `dominio` y `aplicación`; ≥ 80 % global (principio 5)
- [ ] Tests por cada rebanada S_x pasan en CI
- [ ] Supertest contra instancia Fastify de Nest para extremo a extremo
- [ ] Tests de contrato: cada respuesta real válida contra OpenAPI 3.1.0

## Lint y validación de contrato
- [ ] ESLint 10.16.0 sin errores (regla de importaciones restringidas)
- [ ] Spectral 6.17.1 sobre `contracts/openapi.yaml` — sin hallazgos bloqueantes
- [ ] `tsc --noEmit` sin errores de tipo

## Contenedor y despliegue
- [ ] `Dockerfile` multietapa `node:26.14.0-bookworm-slim`, usuario no root
- [ ] `npm ci` en la etapa de construcción, cliente Prisma generado ahí
- [ ] `docker-compose` local con PostgreSQL 18 y Mailpit
- [ ] Imagen levanta sin depender del correo y `/health/ready` responde

## Gobernanza
- [ ] Licencia MIT-0 de `nodemailer` aceptada en lista permisiva (enmienda menor constitución)
- [ ] Ruta del contrato en constitución corregida (`contracts/openapi.yaml`, no `specs/.../contracts/`)