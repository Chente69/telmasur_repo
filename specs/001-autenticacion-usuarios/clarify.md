# Clarificación — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.2.1 |
| Estado | Cerrado; decisiones de esquema, contrato y pila incorporadas |
| Fecha | 2026-12-02 |
| Autoridad | Subordinado a `docs/constitucion.md` y a `spec.md`; no introduce requisitos nuevos |
| Idioma | Español |

---

## 1. Propósito

Este documento no repite la especificación. Registra dos cosas que `spec.md` no puede contener sin perder claridad:

1. **Qué se decidió** y por qué, para que ninguna decisión se reabra por olvido.
2. **Qué sigue abierto**, con su impacto y una recomendación, para que el diseño no invente respuestas.

Regla de convivencia con los demás artefactos: si una decisión ya vive en `docs/constitucion.md`, en un ADR o en `spec.md`, aquí solo se cita con su identificador. La duplicación se limita a la tabla de la sección 3, que existe para tener una vista única.

## 2. Método

- Solo se registran decisiones que **cambian el código, el contrato o el esquema**. Las preferencias de estilo no entran.
- Cada pregunta abierta declara qué artefacto bloquea. Si no bloquea nada, no es una pregunta: es una nota.
- Las recomendaciones son mías, no decisiones. Se marcan como tales hasta que las apruebes.
- Una pregunta se cierra cuando la respuesta queda escrita en el artefacto que le corresponde y aquí se anota el destino.

## 3. Decisiones cerradas

| ID | Tema | Decisión | Se fija en |
|---|---|---|---|
| DC-01 | Framework | NestJS 11.2.12 con `@nestjs/platform-fastify` 11.2.12, CLI 11.0.24 y schematics 11.1.0; TypeScript 5.9.3, ESM y Vitest | ADR-0001 |
| DC-02 | ORM | Prisma 7.10.1 exacto (`prisma` + `@prisma/client`); spike obligatorio en S0 antes de comprometerse | ADR-0001 |
| DC-03 | Runtime | Node.js 24.19.0, npm 12.0.2, driver `pg` 8.23.1 | ADR-0001 |
| DC-04 | Hash de contraseñas | Argon2id, 19 MiB, `t=2`, `p=1`, sal por contraseña; rehash al iniciar sesión si cambian los parámetros | Constitución P3, RNF-002 |
| DC-05 | Token de acceso | JWT EdDSA, **25 minutos**, claims `sub`, `jti`, `roles`, `iss`, `aud`, `iat`, `exp` | Constitución P3 v1.1.0, RF-008 |
| DC-06 | Token de renovación | Opaco de 256 bits, guardado solo como SHA-256, 7 días, rotación en cada uso | Constitución P3, RF-009, RF-010 |
| DC-07 | Reutilización | Un token de renovación ya consumido revoca la familia completa y se registra como incidente | RF-011 |
| DC-08 | Transporte del refresco | Cookie `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/v1/autenticacion` | Constitución P3, RF-009 |
| DC-09 | Transporte del acceso | En el cuerpo de la respuesta; el cliente lo mantiene en memoria, nunca en `localStorage` | Constitución P3 |
| DC-10 | CSRF | Doble envío más verificación de `Origin` en `renovar` y `cerrar-sesion` | RF-013 |
| DC-11 | Tipo de cuentas | Usuarios administrados; no hay auto-registro; solo un `ADMIN` o la semilla crean cuentas | Spec §3 |
| DC-12 | Contraseña temporal | La define el `ADMIN` al crear el usuario; el sistema no la genera ni la envía por correo | RF-031 |
| DC-13 | Cambio obligatorio | Restringe a perfil, cambio de contraseña, renovación y cierre; el cambio devuelve **200 con token nuevo** | RF-018, RF-019 |
| DC-14 | Política de contraseñas | Mínimo 8, máximo 120, minúscula + mayúscula + dígito, sin repetir la actual, sin triviales | Spec §10 |
| DC-15 | Bloqueo por fallos | **3 intentos** fallidos consecutivos, bloqueo de 15 minutos, reinicio al acertar | Constitución P3 v1.1.0, RF-005, RF-006 |
| DC-16 | Restablecimiento | Respuesta 202 siempre; token de un solo uso de 45 minutos, guardado como resumen; correo si la cuenta existe y está activa | RF-020 a RF-023 |
| DC-17 | Borrado de usuario | Físico, en una transacción que arrastra roles y tokens; sin borrado lógico | RN-09, RF-036 |
| DC-18 | Auditoría | Sin tabla de auditoría; los eventos de seguridad solo van a registros estructurados | Spec §12 |
| DC-19 | MFA | Fuera de alcance en v1 | Spec §12 |
| DC-20 | Autorización | Dos niveles: guardias para rol de ruta con denegación por defecto; servicios para invariantes con estado | ADR-0002 R7 (D9) |
| DC-21 | Errores | `application/problem+json` (RFC 9457); claves del protocolo en inglés, contenido en español | RNF-005 |
| DC-22 | Idioma | Español en documentación, rutas, campos JSON, mensajes e identificadores; nombres de archivo en inglés | Spec, convenciones |
| DC-23 | Prioridad de alcance | RF-036 (borrado de usuario) y RF-039 (reset por un `ADMIN`) quedan en **Should** | Spec 1.1.0 |
| DC-24 | Semilla inicial | `npm run seed:admin` con `ADMIN_CORREO` y `ADMIN_CONTRASENA`; falla sin modificar datos si hay conflicto | RF-050, RF-051 |
| DC-25 | Salud | `GET /health/live` y `GET /health/ready`, públicos | RF-052, RF-053 |
| DC-26 | Bloqueo invisible | La respuesta al inicio bloqueado es el 401 genérico; el bloqueo se registra, no se anuncia | RF-005 v1.2.1, C-08 |
| DC-27 | Paginación | `pagina` y `por_pagina` (20 por defecto, 100 máximo), orden por correo ascendente, total en `meta` | C-09 |
| DC-28 | Transporte del CSRF | Cookie legible `csrf_token` más cabecera `X-CSRF-Token`; el inicio de sesión devuelve el valor en el cuerpo | C-10 |
| DC-29 | Límites de abuso | Inicio 10/min por IP y 5/min por cuenta; restablecimiento 3/15 min por correo y 10/h por IP; 429 con `Retry-After` | C-11 |
| DC-30 | Nombre del usuario | Cuatro campos; los segundos son opcionales en toda cuenta, incluida la de `ADMIN` | D-06, C-06, `spec.md` 1.2.0 |
| DC-31 | Edición de usuario | `PUT` con reemplazo completo de los cuatro campos de nombre, correo y estado; los roles van por su endpoint | C-07 |
| DC-32 | Nombres de campo en JSON | `snake_case` en español, igual que las columnas: `primer_nombre`, `debe_cambiar_contrasena` | DC-22, contrato |
| DC-33 | Asignación de roles | `PUT` reemplaza el conjunto; `POST` y `DELETE` sobre `/usuarios/{id}/roles/{rol_id}` añaden o quitan uno | RF-045, RF-046, contrato |
| DC-34 | Despliegue de la SPA | Mismo dominio registrable en subdominios distintos: `SameSite=Strict`, CORS con lista explícita y credenciales, CSRF solo en renovar y cerrar sesión | PA-03 = A; C-14 |
| DC-35 | Transporte de correo | SMTP genérico configurable por variables; Mailpit en local; plantilla propia en español, sin SDK de proveedor | PA-04 = A |
| DC-36 | Repositorio y despliegue | Git con GitHub Actions, imagen Docker multietapa y `docker-compose` local con PostgreSQL y Mailpit; destino final por decidir | PA-05 = A |
| DC-37 | Identidad del token | `iss` configurable con la URL pública de la API, `aud` fijo `adminusuarios`, clave EdDSA con `kid` y solapamiento durante la rotación | PA-11 = A |

### 3.1 Decisiones que no se reabren en v1

Auto-registro, MFA, SSO, permisos granulares por acción, multi-tenant, API keys, edición del propio perfil, interfaz web, importación masiva, notificaciones al usuario y traducción. Están en la sección 12 de `spec.md` con su motivo; traerlas de vuelta exige cambiar la especificación, no este documento.

## 4. Preguntas

### 4.1 Resueltas

| ID | Pregunta | Decisión | Se fija en |
|---|---|---|---|
| PA-01 | DDL exacto de `roles`, `usuarios` y `roles_usuario` | Introspección completa; el DDL vigente está documentado | `modelo-datos.md` §3 |
| PA-02 | Algoritmo de los hashes heredados | No hay hashes heredados: las filas se descartaron (B-00 = A). Toda cuenta nueva usa Argon2id | `modelo-datos.md`; CT-03 no aplica |
| PA-06 | Mensaje de bloqueo frente a mensaje genérico | **A**: el bloqueo no se revela; 401 idéntico al de credenciales inválidas | `spec.md` 1.2.1 (RF-005 y 8.1); C-08 |
| PA-07 | Unicidad del nombre de rol | Índice único funcional `upper(nombre)` más `CHECK` en mayúsculas | `modelo-datos.md` §4.1 |
| PA-08 | Forma de la paginación | **A**: `pagina` y `por_pagina` (defecto 20, máximo 100), orden por correo ascendente, `meta.total` | Contrato; C-09 |
| PA-09 | Transporte del token CSRF | **A**: cookie legible `csrf_token` más cabecera `X-CSRF-Token`; también en el cuerpo del inicio de sesión | Contrato; C-10 |
| PA-10 | Límites numéricos de abuso | **A**: inicio 10/min por IP y 5/min por cuenta; restablecimiento 3/15 min por correo y 10/h por IP; 429 con `Retry-After` | Contrato; C-11 |
| PA-12 | Purga de tokens | Tarea diaria; se borra lo vencido hace más de 30 días | `modelo-datos.md` §7 |
| PA-03 | Relación entre la SPA y la API | **A**: mismo dominio registrable, subdominios distintos; `SameSite=Strict`, CORS con lista explícita y credenciales, CSRF solo en renovar y cerrar sesión | Contrato (CORS); C-14 |
| PA-04 | Servidor de correo en producción | **A**: SMTP genérico por variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_SECURE`), Mailpit en local y plantilla propia en español | `research.md`, `plan.md`, `.env.example`; DC-35 |
| PA-05 | Control de versiones, CI y despliegue | **A**: git desde S0, GitHub Actions, `Dockerfile` multietapa y `docker-compose` con PostgreSQL y Mailpit; destino de despliegue por decidir, imagen portable | `plan.md`, `quickstart.md`; DC-36 |
| PA-11 | Valores de `iss`/`aud` y rotación de la clave EdDSA | **A**: `JWT_EMISOR` = URL pública de la API, `JWT_AUDIENCIA` = `adminusuarios`, clave con `kid` y solapamiento de claves públicas durante la rotación | Contrato; `plan.md`; DC-37 |

### 4.2 Abiertas

| ID | Pregunta | Por qué importa | Recomendación | Bloquea |
|---|---|---|---|---|
| PA-11 | ¿Qué valores toman `iss` y `aud`, y cómo se rota la clave EdDSA? | El contrato los declara y la verificación los exige | `iss` con la URL base de la API, `aud` fijo `adminusuarios`, clave con `kid` y rotación manual documentada | Contrato, rebanadas S3 y S7 |

## 5. Conflictos y tensiones detectadas en lo aprobado

| ID | Dónde | Tensión | Estado |
|---|---|---|---|
| CT-01 | `spec.md` 8.1 frente a RF-003 y RN-07 | Mensaje de bloqueo frente a mensaje genérico | **Resuelta** por PA-06 = A: `spec.md` 1.2.1 |
| CT-02 | RF-036 en `Should` frente a RN-09 y los dos escenarios de borrado de 8.5 | Si el borrado se difiere, la regla y los escenarios quedan condicionales; RF-037 y RF-038 pierden parte de su sentido | Aceptado como deuda condicional; se marca en `trazabilidad.md` |
| CT-03 | Máximo de 120 caracteres frente a SU-03 (posibles hashes bcrypt) | Bcrypt trunca a 72 bytes | **No aplica**: no quedan hashes heredados (PA-02) |

## 6. Supuestos operativos provisionales

| ID | Supuesto | Si no se cumple |
|---|---|---|
| SO-01 | El esquema existente admite columnas y tablas nuevas sin conflicto de nombres | Cambia el plan de migraciones |
| SO-02 | **Decidido**: `roles` arranca vacía y la semilla crea el rol `ADMIN` antes del usuario | — |
| SO-03 | **No aplica**: no hay filas que normalizar | — |
| SO-04 | El despliegue aplica migraciones antes de arrancar la versión nueva | Ventana de incompatibilidad entre esquema y código |
| SO-05 | El entorno local puede ejecutar contenedores (PostgreSQL y Mailpit) | Las pruebas de integración pasan a una base compartida |

## 7. Cómo se cierra una pregunta

1. Se responde aquí, en la fila correspondiente, con el identificador de la decisión.
2. Se escribe la respuesta en el artefacto dueño: esquema en `modelo-datos.md`, forma en `contracts/openapi.yaml`, orden de trabajo en `tasks.md`.
3. Si la respuesta contradice `spec.md`, se enmienda la especificación y se sube su versión. Este documento nunca es la autoridad final.

## 8. Criterio de cierre de este documento

- **PA-01, PA-02 y PA-06 a PA-10** respondidas: `modelo-datos.md` y el contrato tienen todo lo que necesitan.
- **PA-03** respondida: CORS y alcance del CSRF fijados (C-14).
- **PA-04** respondida: SMTP genérico y Mailpit, sin SDK de proveedor (DC-35).
- **PA-05** respondida: git, GitHub Actions y contenedor único; destino final por decidir (DC-36).
- **PA-11** respondida: `iss` por entorno, `aud` fijo y rotación con `kid` (DC-37).
- **PA-12** adoptada en `modelo-datos.md`.
- **CT-01 resuelta** y **CT-03 sin efecto**: no queda ninguna contradicción interna en lo aprobado.

No quedan preguntas abiertas. Las decisiones de esta sección están incorporadas en la especificación, el modelo de datos o el contrato; las de despliegue se materializan en `plan.md` y `quickstart.md`.

## 9. Referencias

- `docs/constitucion.md` v1.1.1
- `docs/adr/0001-pila-tecnologica.md` v1.1.0
- `docs/adr/0002-capas-y-dependencias.md` v1.2
- `specs/001-autenticacion-usuarios/spec.md` v1.2.1
- `specs/001-autenticacion-usuarios/modelo-datos.md` v1.1.0
