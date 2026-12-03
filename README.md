# adminusuarios

API de autenticación y administración de usuarios de Telmasur.

## Documentación normativa

| Documento | Contenido |
|---|---|
| `docs/constitucion.md` | Principios no negociables del proyecto |
| `docs/adr/0001-pila-tecnologica.md` | Pila y versiones exactas |
| `docs/adr/0002-capas-y-dependencias.md` | Capas y regla de dependencia |
| `specs/001-autenticacion-usuarios/spec.md` | Requisitos funcionales y no funcionales |
| `specs/001-autenticacion-usuarios/plan.md` | Rebanadas S0 a S8 |
| `contracts/openapi.yaml` | Contrato normativo de la API |
| `quickstart.md` | Puesta en marcha local |

## Estado

La pila está fijada en NestJS 11.2.12, TypeScript 5.9.3, ESM y Vitest. El *spike* de la pila se superó el 2026-12-03; el proyecto se construye por rebanadas y la primera es S0.

## Comandos

```bash
npm install
npm run build
npm run start:prod
npm test
npm run lint
npm run contrato
```

`GET /health/live` responde `{ "estado": "vivo" }`.
