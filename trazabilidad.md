# Trazabilidad — De requisito a artefacto

| Campo | Valor |
|---|---|
| Versión | 2.0.0 |
| Fecha | 2026-12-03 |
| Autoridad | Subordinado a `spec.md` v1.2.1 y a `contracts/openapi.yaml` v1.0.0 |
| Alcance | RF-001 a RF-056, RNF-001 a RNF-015, HU-01 a HU-11 y decisiones de contratación |

## 1. Leyenda

| Símbolo | Significado |
|---|---|
| `RF-xxx` | Requisito funcional |
| `RNF-xxx` | Requisito no funcional |
| `HU-xx` | Historia de usuario |
| `DT-xx` | Decisión técnica de `research.md` |
| `CT-xx` | Decisión de contratación entre artefactos |
| `Sx` | Rebanada de `plan.md` |

La columna **Artefactos** nombra el lugar donde el requisito nace o se verifica. `spec.md` es la fuente de todos los RF y RNF; las demás referencias añaden obligación de implementación o de prueba.

## 2. Historias de usuario

| ID | Historia | Actor | Prioridad | Requisitos |
|---|---|---|---|---|
| **HU-01** | Iniciar sesión con correo y contraseña para obtener acceso | Visitante | Must | RF-001 a RF-007 |
| **HU-02** | Mantener la sesión sin volver a escribir la contraseña | USUARIO | Must | RF-008 a RF-011, RF-013 |
| **HU-03** | Cerrar sesión y que la sesión deje de ser válida | USUARIO | Must | RF-012 |
| **HU-04** | Consultar los datos y roles propios | USUARIO | Must | RF-014 |
| **HU-05** | Cambiar la contraseña propia | USUARIO | Must | RF-015 a RF-019 |
| **HU-06** | Restablecer la contraseña olvidada por correo | Visitante | Must | RF-020 a RF-027 |
| **HU-07** | Gestionar usuarios | ADMIN | Must | RF-028 a RF-040 |
| **HU-08** | Gestionar roles | ADMIN | Must | RF-041 a RF-044 |
| **HU-09** | Asignar roles a usuarios | ADMIN | Must | RF-045 a RF-049 |
| **HU-10** | Crear el primer administrador | Operador | Must | RF-050, RF-051 |
| **HU-11** | Comprobar el estado del servicio | Operador | Should | RF-052, RF-053 |

RF-054 a RF-056 son transversales: no pertenecen a una historia concreta, aplican a todas.

## 3. Requisitos funcionales

| ID | Tipo | Descripción | Artefactos | Estado |
|---|---|---|---|---|
| **RF-001** | Funcional | Inicio de sesión con correo y contraseña; devuelve token de acceso y perfil | `spec.md` §6.1, `openapi.yaml` `iniciar-sesion`, `plan.md` S2 | Aprobado |
| **RF-002** | Funcional | El correo se compara sin distinguir mayúsculas ni espacios exteriores | `spec.md` §6.1, `modelo-datos.md` R-07, `research.md` DT-04 | Aprobado |
| **RF-003** | Funcional | Credenciales inválidas producen el mismo error genérico, sin revelar cuál falló | `spec.md` §6.1, `openapi.yaml` `iniciar-sesion`, `research.md` DT-12 | Aprobado |
| **RF-004** | Funcional | Una cuenta inactiva no puede iniciar sesión aunque la contraseña sea correcta | `spec.md` §6.1, `modelo-datos.md` `usuarios.estado`, `plan.md` S2 | Aprobado |
| **RF-005** | Funcional | Tres fallos consecutivos bloquean la cuenta 15 minutos sin revelarlo | `spec.md` §6.1, `research.md` DT-07, `modelo-datos.md` `usuarios` | Aprobado |
| **RF-006** | Funcional | Un inicio correcto reinicia el contador de fallos y elimina el bloqueo | `spec.md` §6.1, `research.md` DT-07, `plan.md` S2 | Aprobado |
| **RF-007** | Funcional | Límite de intentos por IP y por cuenta sin revelar si la cuenta existe | `spec.md` §6.1, `research.md` DT-10, `plan.md` S2 | Aprobado |
| **RF-008** | Funcional | Token de acceso de vida máxima 25 minutos con usuario, token, roles, emisor, audiencia y fechas | `spec.md` §6.2, `openapi.yaml` `TokenAcceso`, `research.md` DT-05 | Aprobado |
| **RF-009** | Funcional | Token de renovación en cookie `HttpOnly`, `Secure`, `SameSite=Strict`, ruta de autenticación y 7 días | `spec.md` §6.2, `openapi.yaml` cookies, `research.md` DT-06 y DT-09 | Aprobado |
| **RF-010** | Funcional | Cada renovación emite un token nuevo e invalida el anterior | `spec.md` §6.2, `openapi.yaml` `renovar`, `research.md` DT-06 | Aprobado |
| **RF-011** | Funcional | La reutilización de un token consumido revoca la familia y registra el incidente | `spec.md` §6.2, `openapi.yaml` `renovar`, `research.md` DT-06 | Aprobado |
| **RF-012** | Funcional | El cierre revoca la familia, invalida la cookie y es idempotente | `spec.md` §6.2, `openapi.yaml` `cerrar-sesion`, `research.md` DT-06 | Aprobado |
| **RF-013** | Funcional | Renovar y cerrar exigen `Origin` permitido y token CSRF válido | `spec.md` §6.2, `openapi.yaml` cabeceras, `research.md` DT-09 | Aprobado |
| **RF-014** | Funcional | Perfil propio con identificador, correo, cuatro campos de nombre, estado, roles y cambio obligatorio | `spec.md` §6.3, `openapi.yaml` `perfil`, `plan.md` S3 | Aprobado |
| **RF-015** | Funcional | Cambio de contraseña con la actual y una nueva que cumpla la política | `spec.md` §6.3, `openapi.yaml` `cambiar-contrasena`, `research.md` DT-04 | Aprobado |
| **RF-016** | Funcional | El cambio correcto revoca las demás sesiones e invalida los tokens de restablecimiento | `spec.md` §6.3, `research.md` DT-06 y DT-11, `plan.md` S3 | Aprobado |
| **RF-017** | Funcional | Se rechaza una contraseña igual a la actual o que no cumpla la política, indicando los criterios | `spec.md` §6.3, `openapi.yaml` `Problem`, `research.md` DT-04 | Aprobado |
| **RF-018** | Funcional | Con cambio obligatorio solo se permite perfil, cambio, renovación y cierre; el resto responde 403 distintivo | `spec.md` §6.3, `plan.md` S1, `openapi.yaml` `Problem` | Aprobado |
| **RF-019** | Funcional | El cambio correcto devuelve un token nuevo que refleja el fin del cambio obligatorio | `spec.md` §6.3, `openapi.yaml` `cambiar-contrasena`, `research.md` DT-05 | Aprobado |
| **RF-020** | Funcional | La solicitud de restablecimiento responde siempre 202, exista o no la cuenta | `spec.md` §6.4, `openapi.yaml` `solicitar-restablecimiento`, `research.md` DT-11 | Aprobado |
| **RF-021** | Funcional | Si la cuenta existe y está activa se envía un enlace con token de un solo uso válido 45 minutos | `spec.md` §6.4, `openapi.yaml` `solicitar-restablecimiento`, `research.md` DT-11 | Aprobado |
| **RF-022** | Funcional | El token de restablecimiento se guarda solo como resumen criptográfico | `spec.md` §6.4, `modelo-datos.md` `tokens_restablecimiento`, `research.md` DT-11 | Aprobado |
| **RF-023** | Funcional | Un token válido permite definir una contraseña que cumpla la política y queda consumido | `spec.md` §6.4, `openapi.yaml` `restablecer-contrasena`, `research.md` DT-11 | Aprobado |
| **RF-024** | Funcional | Token expirado, usado o inexistente produce un error genérico que no distingue el motivo | `spec.md` §6.4, `openapi.yaml` `restablecer-contrasena`, `research.md` DT-11 y DT-12 | Aprobado |
| **RF-025** | Funcional | El restablecimiento revoca todas las sesiones e invalida los demás tokens pendientes | `spec.md` §6.4, `research.md` DT-06 y DT-11, `plan.md` S4 | Aprobado |
| **RF-026** | Funcional | Las solicitudes de restablecimiento están limitadas por correo y por IP | `spec.md` §6.4, `research.md` DT-10, `plan.md` S4 | Aprobado |
| **RF-027** | Funcional | Si el envío de correo falla, la respuesta sigue siendo 202 y el fallo se registra | `spec.md` §6.4, `research.md` DT-11 y DT-13 | Aprobado |
| **RF-028** | Funcional | Listado de usuarios con paginación y filtros por texto, estado y rol | `spec.md` §6.5, `openapi.yaml` `listar-usuarios`, `plan.md` S5 | Aprobado |
| **RF-029** | Funcional | El listado devuelve como máximo 100 elementos y rechaza valores fuera de rango | `spec.md` §6.5, `openapi.yaml` `listar-usuarios`, `research.md` DT-03 | Aprobado |
| **RF-030** | Funcional | Consulta de un usuario por identificador, incluidos sus roles | `spec.md` §6.5, `openapi.yaml` `obtener-usuario`, `plan.md` S5 | Aprobado |
| **RF-031** | Funcional | Creación de usuario con correo, cuatro campos de nombre, contraseña temporal y roles; nace con cambio obligatorio | `spec.md` §6.5, `openapi.yaml` `crear-usuario`, `plan.md` S5 | Aprobado |
| **RF-032** | Funcional | El correo es único sin distinguir mayúsculas; un duplicado produce conflicto | `spec.md` §6.5, `modelo-datos.md` unicidad funcional, `openapi.yaml` `crear-usuario` | Aprobado |
| **RF-033** | Funcional | Modificación de los cuatro campos de nombre, el correo y el estado | `spec.md` §6.5, `openapi.yaml` `actualizar-usuario`, `plan.md` S5 | Aprobado |
| **RF-034** | Funcional | La contraseña nunca se devuelve en ninguna respuesta | `spec.md` §6.5, `openapi.yaml` `Usuario`, `modelo-datos.md` R-03 | Aprobado |
| **RF-035** | Funcional | Desactivar un usuario revoca sesiones y tokens de restablecimiento e impide iniciar sesión | `spec.md` §6.5, `research.md` DT-06, `plan.md` S5 | Aprobado |
| **RF-036** | Funcional | Eliminación física del usuario con sus asignaciones y tokens en la misma transacción (Should) | `spec.md` §6.5, `modelo-datos.md` claves foráneas, `plan.md` S5 | Aprobado |
| **RF-037** | Funcional | Un usuario no puede eliminarse ni desactivarse a sí mismo | `spec.md` §6.5, `plan.md` S5, `openapi.yaml` `Problem` | Aprobado |
| **RF-038** | Funcional | Se impide dejar sin administrador activo al último (eliminar, desactivar o quitar `ADMIN`) | `spec.md` §6.5, `research.md` DT-08, `plan.md` S6 | Aprobado |
| **RF-039** | Funcional | Un `ADMIN` restablece la contraseña de otro usuario con una temporal y cambio obligatorio, sin enviarla por correo (Should) | `spec.md` §6.5, `openapi.yaml` `restablecer-contrasena-admin`, `plan.md` S5 | Aprobado |
| **RF-040** | Funcional | Las respuestas no incluyen datos internos de seguridad salvo que el contrato los declare para `ADMIN` | `spec.md` §6.5, `openapi.yaml` `Usuario`, `plan.md` S5 | Aprobado |
| **RF-041** | Funcional | Listado y consulta de roles | `spec.md` §6.6, `openapi.yaml` `roles`, `plan.md` S6 | Aprobado |
| **RF-042** | Funcional | Creación de rol con nombre único y descripción opcional | `spec.md` §6.6, `openapi.yaml` `crear-rol`, `modelo-datos.md` `roles` | Aprobado |
| **RF-043** | Funcional | Se puede modificar la descripción; el nombre del rol `ADMIN` no puede cambiarse | `spec.md` §6.6, `openapi.yaml` `actualizar-rol`, `plan.md` S6 | Aprobado |
| **RF-044** | Funcional | Un rol solo se elimina si no tiene usuarios asignados; en caso contrario hay conflicto | `spec.md` §6.6, `openapi.yaml` `eliminar-rol`, `modelo-datos.md` `usuario_roles` | Aprobado |
| **RF-045** | Funcional | Reemplazo del conjunto de roles de un usuario | `spec.md` §6.6, `openapi.yaml` `reemplazar-roles-usuario`, `plan.md` S6 | Aprobado |
| **RF-046** | Funcional | Añadir o quitar un rol concreto a un usuario | `spec.md` §6.6, `openapi.yaml` `asignar-rol` y `quitar-rol`, `plan.md` S6 | Aprobado |
| **RF-047** | Funcional | Los roles inexistentes hacen fallar la operación completa, sin asignaciones parciales | `spec.md` §6.6, `plan.md` S6, `modelo-datos.md` claves foráneas | Aprobado |
| **RF-048** | Funcional | Quitar `ADMIN` respeta la protección del último administrador activo | `spec.md` §6.6, `research.md` DT-08, `plan.md` S6 | Aprobado |
| **RF-049** | Funcional | Los cambios de rol aplican al token siguiente; las operaciones destructivas releen los roles de la base | `spec.md` §6.6, `research.md` DT-05, `plan.md` S6 | Aprobado |
| **RF-050** | Funcional | `npm run seed:admin` crea un administrador desde `ADMIN_CORREO` y `ADMIN_CONTRASENA`, con cambio obligatorio | `spec.md` §6.7, `quickstart.md`, `research.md` DT-16 | Aprobado |
| **RF-051** | Funcional | La semilla falla con mensaje claro si faltan variables, la contraseña no cumple o el correo existe, sin modificar datos | `spec.md` §6.7, `quickstart.md`, `research.md` DT-16 | Aprobado |
| **RF-052** | Funcional | `GET /health/live` responde 200 si el proceso está vivo (Should) | `spec.md` §6.7, `openapi.yaml` `health-live`, `plan.md` S0.1 | Aprobado |
| **RF-053** | Funcional | `GET /health/ready` responde 200 solo si la base responde; si no, 503 (Should) | `spec.md` §6.7, `openapi.yaml` `health-ready`, `plan.md` S2 | Aprobado |
| **RF-054** | Funcional | Toda ruta declara autenticación y rol; una ruta sin declaración impide el arranque | `spec.md` §6.8, `plan.md` S1, `docs/adr/0002-capas-y-dependencias.md` | Aprobado |
| **RF-055** | Funcional | La gestión de usuarios y roles exige `ADMIN`; sin ese rol se responde 403 | `spec.md` §6.8, `plan.md` S1, `openapi.yaml` `Problem` | Aprobado |
| **RF-056** | Funcional | Sin token, con token inválido o expirado se responde 401 sin distinguir el motivo | `spec.md` §6.8, `openapi.yaml` `Problem`, `research.md` DT-05 y DT-12 | Aprobado |

## 4. Requisitos no funcionales

| ID | Tipo | Descripción | Artefactos | Estado |
|---|---|---|---|---|
| **RNF-001** | No func. | p95 ≤ 300 ms en CRUD y ≤ 500 ms en inicio de sesión, sin contar el correo | `spec.md` §7, `plan.md` S8 | Aprobado |
| **RNF-002** | No func. | Argon2id con 19 MiB, `t=2`, `p=1`, sal por contraseña y rehash si cambian los parámetros | `spec.md` §7, `research.md` DT-04 | Aprobado |
| **RNF-003** | No func. | Acceso ≤ 25 min; renovación ≤ 7 días; restablecimiento 45 min | `spec.md` §7, `research.md` DT-05, DT-06 y DT-11 | Aprobado |
| **RNF-004** | No func. | Inicio de sesión y restablecimiento limitados por IP y cuenta; bloqueo tras 3 fallos | `spec.md` §7, `research.md` DT-07 y DT-10 | Aprobado |
| **RNF-005** | No func. | Errores `application/problem+json` según RFC 9457, en español | `spec.md` §7, `openapi.yaml` `Problem`, `research.md` DT-12 | Aprobado |
| **RNF-006** | No func. | Registro JSON estructurado con identificador de petición y sin secretos | `spec.md` §7, `research.md` DT-13 | Aprobado |
| **RNF-007** | No func. | Cobertura ≥ 90 % en dominio y aplicación; ≥ 80 % total | `spec.md` §7, `plan.md` §6, `vitest.config.ts` (S0.1) | Aprobado |
| **RNF-008** | No func. | Dentro de `/api/v1` solo cambios aditivos; una ruptura exige `/api/v2` | `spec.md` §7, `docs/constitucion.md` principio 2, `openapi.yaml` | Aprobado |
| **RNF-009** | No func. | TLS obligatorio fuera de desarrollo local | `spec.md` §7, `plan.md` S8 | Aprobado |
| **RNF-010** | No func. | Fechas en ISO 8601 UTC | `spec.md` §7, `openapi.yaml` `format: date-time`, `modelo-datos.md` | Aprobado |
| **RNF-011** | No func. | Mensajes en español, sin jerga técnica ni detalles internos | `spec.md` §7, `research.md` DT-12, `plan.md` S1 | Aprobado |
| **RNF-012** | No func. | Sin vulnerabilidades altas ni críticas conocidas en las versiones fijadas | `spec.md` §7, `research.md` §5, `plan.md` S0.2 | Aprobado |
| **RNF-013** | No func. | Migraciones solo aditivas, versionadas y reproducibles en base limpia y con datos | `spec.md` §7, `research.md` DT-02, `scriptbd/inicializacionBD.sql` | Aprobado |
| **RNF-014** | No func. | El servicio arranca aunque el correo no esté disponible; el correo no bloquea el inicio de sesión | `spec.md` §7, `research.md` DT-11, `plan.md` S4 | Aprobado |
| **RNF-015** | No func. | Cada petición tiene un identificador correlacionable devuelto al cliente | `spec.md` §7, `research.md` DT-13, `plan.md` S1 | Aprobado |

## 5. Decisiones de contratación

| ID | Tipo | Decisión | Artefacto que la sustenta | Estado |
|---|---|---|---|---|
| **CT-01** | Contratación | No hay contradicciones internas en lo aprobado | `spec.md` v1.2.1, `clarify.md` v1.2.1 | Cerrado |
| **CT-02** | Contratación | Versiones exactas de todas las dependencias y licencias admitidas, incluida MIT-0 | `research.md` §5, `docs/constitucion.md` principio 6 | Cerrado |
| **CT-03** | Contratación | La ruta del contrato es `contracts/openapi.yaml`, relativa a la raíz | `docs/constitucion.md` v1.1.1, `research.md` H-05 | Cerrado |
| **CT-04** | Contratación | NestJS 11.2.12 con TypeScript 5.9.3, ESM y Vitest; NestJS 12 exige TypeScript 6 | `docs/adr/0001-pila-tecnologica.md` v1.1.0, `research.md` H-06 y 6.1 | Cerrado |

## 6. Historial de correcciones

| Fecha | Artefacto | Hallazgo | Acción |
|---|---|---|---|
| 2026-12-02 | `research.md` | H-01: la cookie `csrf_token` con `Path=/api/v1/autenticacion` no era legible desde la SPA | Corregida a `Path=/` con `Domain` condicional; contrato actualizado |
| 2026-12-02 | `openapi.yaml` | Descripciones de `csrf_token` y `renovacion` desactualizadas | `Path=/` en `csrf_token`, `Domain` en producción |
| 2026-12-03 | `trazabilidad.md` | Solo existían 11 RF y 12 RNF; las historias usaban el prefijo `PA-` en lugar de `HU-` | Matriz completa RF-001 a RF-056 y RNF-001 a RNF-015; prefijo corregido |
| 2026-12-03 | `research.md` | H-02: `nodemailer` declara MIT-0 | Cerrado: la constitución ya admite MIT-0 |
| 2026-12-03 | `docs/constitucion.md` | H-05: ruta del contrato ambigua | Cerrado en v1.1.1: relativa a la raíz del repositorio |
| 2026-12-03 | `docs/adr/0001-pila-tecnologica.md` | NestJS 12 exige TypeScript 6 | Enmienda: NestJS 11.2.12, CLI 11.0.24, schematics 11.1.0; *spike* superado |

## 7. Reglas de mantenimiento

1. Todo RF o RNF nuevo entra primero en `spec.md`; después se añade aquí con al menos un artefacto de verificación.
2. Un requisito no puede marcarse como aprobado si su artefacto de verificación no existe o está en borrador.
3. Los cambios de comportamiento del contrato se reflejan en la fila del RF correspondiente y en `openapi.yaml` en la misma entrega.
4. Las decisiones de pila y de contratación se registran como `CT-xx`, no como requisitos.
5. La matriz se revisa al cerrar cada rebanada S0 a S8.
