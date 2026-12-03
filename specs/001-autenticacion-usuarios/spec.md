# Especificación — Autenticación y administración de usuarios

| Campo | Valor |
|---|---|
| Identificador | `001-autenticacion-usuarios` |
| Versión | 1.2.1 |
| Estado | Aprobada el 2026-12-02 |
| Fecha | 2026-12-02 |
| Autoridad | Subordinada a `docs/constitucion.md`; el contrato normativo es `contracts/openapi.yaml` |
| Idioma | Español |
| Cambio en 1.2.0 | Los cuatro campos de nombre sustituyen al campo único «nombre» (D-06) |
| Cambio en 1.2.1 | El bloqueo no se revela en la respuesta de inicio de sesión (PA-06 = A) |

---

## 1. Propósito

Definir el comportamiento observable de una API REST que:

- autentica usuarios administrados y emite sesiones revocables;
- permite a los administradores gestionar usuarios, roles y asignaciones;
- permite a cualquier usuario cambiar su propia contraseña y restablecerla por correo.

La API opera sobre la base PostgreSQL existente `telmasur`, esquema `admin_schema`, tablas `roles`, `usuarios` y `roles_usuario`. Solo se admiten cambios **aditivos** de esquema.

## 2. Alcance

**Dentro del alcance**

- Inicio, renovación y cierre de sesión.
- Perfil propio y cambio de contraseña.
- Restablecimiento de contraseña por correo.
- CRUD de usuarios con protección de invariantes.
- CRUD de roles y asignación de roles a usuarios.
- Creación del administrador inicial mediante comando.
- Extremos de salud.

**Fuera del alcance**

Ver sección 12.

## 3. Actores

| Actor | Descripción                                                 | Permisos |
|---|-------------------------------------------------------------|---|
| **ADMIN** | Usuario con el rol `ADMIN` asignado                         | Todo el catálogo de operaciones |
| **USUARIO** | Usuario autenticado con cualquier otro rol                  | Solo su perfil, su contraseña y su sesión |
| **Visitante** | Sin sesión                                                  | Iniciar sesión, solicitar restablecimiento, restablecer con token, salud |
| **Operador** | Persona con acceso al servidor y a las variables de entorno | Ejecutar la semilla del administrador inicial |
| **Sistema de correo** | Destinatario de los enlaces de restablecimiento             | No interactúa con la API |

No existe auto-registro: toda cuenta la crea un `ADMIN` o la semilla inicial.

## 4. Glosario

| Término | Significado |
|---|---|
| **Token de acceso** | JWT de vida corta que el cliente envía en `Authorization: Bearer` |
| **Token de renovación** | Valor opaco de un solo uso que viaja en cookie y permite obtener un token de acceso nuevo |
| **Familia de tokens** | Cadena de tokens de renovación derivados de un mismo inicio de sesión |
| **Rotación** | Emisión de un token de renovación nuevo e invalidación del anterior en cada uso |
| **Reutilización** | Uso de un token de renovación ya consumido; se interpreta como robo y revoca la familia |
| **Contraseña temporal** | Contraseña asignada por un `ADMIN` que obliga a cambiarla en el primer acceso |
| **Cambio obligatorio** | Estado en el que el usuario solo puede consultar su perfil, cambiar la contraseña o cerrar sesión |
| **Bloqueo temporal** | Suspensión del inicio de sesión tras varios fallos consecutivos |
| **Rol protegido** | Rol `ADMIN`, cuya última asignación activa no puede eliminarse |
| **Campos de nombre** | Primer nombre y primer apellido, obligatorios; segundo nombre y segundo apellido, opcionales |

## 5. Historias de usuario

| ID | Historia | Actor | Prioridad | Requisitos |
|---|---|---|---|---|
| HU-01 | Como usuario quiero iniciar sesión con correo y contraseña para obtener acceso | Visitante | Must | RF-001…RF-007 |
| HU-02 | Como usuario quiero mantener la sesión sin volver a escribir la contraseña | USUARIO | Must | RF-008…RF-011, RF-013 |
| HU-03 | Como usuario quiero cerrar sesión y que mi sesión deje de ser válida | USUARIO | Must | RF-012 |
| HU-04 | Como usuario quiero consultar mis datos y roles | USUARIO | Must | RF-014 |
| HU-05 | Como usuario quiero cambiar mi contraseña | USUARIO | Must | RF-015…RF-019 |
| HU-06 | Como usuario que olvidó su contraseña quiero restablecerla por correo | Visitante | Must | RF-020…RF-027 |
| HU-07 | Como administrador quiero gestionar usuarios | ADMIN | Must | RF-028…RF-040 |
| HU-08 | Como administrador quiero gestionar roles | ADMIN | Must | RF-041…RF-044 |
| HU-09 | Como administrador quiero asignar roles a usuarios | ADMIN | Must | RF-045…RF-049 |
| HU-10 | Como operador quiero crear el primer administrador | Operador | Must | RF-050, RF-051 |
| HU-11 | Como operador quiero comprobar el estado del servicio | Operador | Should | RF-052, RF-053 |

Los requisitos RF-054 a RF-056 son transversales y no pertenecen a una historia concreta: aplican a todas.

## 6. Requisitos funcionales

Convención: **Must** = obligatorio en v1; **Should** = esperado, puede degradarse con justificación.

### 6.1 Autenticación

| ID | Requisito                                                                                                                                                       | Prioridad |
|---|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|---|
| RF-001 | El sistema permite iniciar sesión con correo y contraseña y devuelve un token de acceso y los datos del perfil.                                                 | Must |
| RF-002 | El correo se compara sin distinguir mayúsculas ni espacios exteriores.                                                                                          | Must |
| RF-003 | Con credenciales inválidas el sistema responde con un error genérico, idéntico si el correo no existe o si la contraseña es incorrecta, sin indicar cuál falló. | Must |
| RF-004 | Una cuenta inactiva no puede iniciar sesión, aunque la contraseña sea correcta.                                                                                 | Must |
| RF-005 | Tras tres intentos fallidos consecutivos sobre una cuenta, el inicio de sesión se bloquea temporalmente durante 15 minutos; la respuesta sigue siendo el error genérico de RF-003 y no revela el bloqueo. | Must |
| RF-006 | Un inicio de sesión correcto reinicia el contador de intentos fallidos y elimina el bloqueo vigente.                                                            | Must |
| RF-007 | El sistema rechaza peticiones de inicio de sesión por encima del límite configurado por IP y por cuenta, sin revelar si la cuenta existe.                       | Must |

### 6.2 Sesión

| ID | Requisito                                                                                                                                                    | Prioridad |
|---|--------------------------------------------------------------------------------------------------------------------------------------------------------------|---|
| RF-008 | El token de acceso tiene una vida máxima de 25 minutos y declara usuario, identificador de token, roles, emisor, audiencia y fechas de emisión y expiración. | Must |
| RF-009 | El token de renovación viaja en una cookie `HttpOnly`, `Secure`, `SameSite=Strict`, limitada a la ruta de autenticación, con vida máxima de 7 días.          | Must |
| RF-010 | Cada renovación emite un token de renovación nuevo e invalida el anterior (rotación), devolviendo un token de acceso nuevo.                                  | Must |
| RF-011 | Si se usa un token de renovación ya consumido, el sistema revoca toda la familia, invalida la cookie y registra el evento como incidente de seguridad.       | Must |
| RF-012 | El cierre de sesión revoca la familia del token presentado, invalida la cookie y responde con éxito aunque el token ya no fuera válido.                      | Must |
| RF-013 | Renovar y cerrar sesión exigen que el origen de la petición esté en la lista permitida y que se presente el token CSRF correspondiente.                      | Must |
| RF-014 | El sistema permite consultar el perfil propio con identificador, correo, los cuatro campos de nombre, estado, roles y marca de cambio obligatorio. | Must |

### 6.3 Contraseña del propio usuario

| ID | Requisito | Prioridad |
|---|---|---|
| RF-015 | El usuario autenticado puede cambiar su contraseña presentando la actual y una nueva que cumpla la política. | Must |
| RF-016 | Un cambio de contraseña correcto revoca todas las sesiones del usuario excepto la actual, e invalida los tokens de restablecimiento pendientes. | Must |
| RF-017 | El sistema rechaza una contraseña nueva igual a la actual o que no cumpla la política, indicando los criterios incumplidos. | Must |
| RF-018 | Mientras el usuario tenga cambio obligatorio, solo puede consultar su perfil, cambiar la contraseña, renovar y cerrar sesión; el resto de operaciones responde 403 con un motivo distintivo. | Must |
| RF-019 | Tras un cambio de contraseña correcto, el sistema devuelve un token de acceso nuevo que refleja el fin del cambio obligatorio. | Must |

### 6.4 Restablecimiento por correo

| ID | Requisito | Prioridad |
|---|---|---|
| RF-020 | Cualquier visitante puede solicitar un restablecimiento indicando un correo; la respuesta es siempre 202, exista o no la cuenta. | Must |
| RF-021 | Si la cuenta existe y está activa, el sistema envía un correo con un enlace que contiene un token de un solo uso válido 45 minutos. | Must |
| RF-022 | El token de restablecimiento se almacena solo como resumen criptográfico; el valor en claro nunca se persiste ni se registra. | Must |
| RF-023 | Con un token válido, el sistema permite definir una contraseña nueva que cumpla la política y consume el token. | Must |
| RF-024 | Un token expirado, ya usado o inexistente produce un error genérico que no distingue el motivo. | Must |
| RF-025 | Al restablecer la contraseña se revocan todas las sesiones del usuario y se invalidan los demás tokens de restablecimiento pendientes. | Must |
| RF-026 | Las solicitudes de restablecimiento están limitadas por correo y por IP para evitar abuso y envío masivo de correo. | Must |
| RF-027 | Si el envío de correo falla, la respuesta sigue siendo 202 y el fallo se registra sin exponerlo al solicitante. | Must |

### 6.5 Gestión de usuarios

| ID | Requisito | Prioridad |
|---|---|---|
| RF-028 | Un `ADMIN` puede listar usuarios con paginación y filtros por texto sobre los campos de nombre y el correo, por estado y por rol. | Must |
| RF-029 | El listado devuelve como máximo 100 elementos por página y rechaza valores fuera de rango. | Must |
| RF-030 | Un `ADMIN` puede consultar un usuario por identificador, incluidos sus roles. | Must |
| RF-031 | Un `ADMIN` puede crear un usuario indicando correo, los cuatro campos de nombre, contraseña temporal y roles existentes; el usuario nace con cambio obligatorio. | Must |
| RF-032 | El correo de un usuario es único sin distinguir mayúsculas; un duplicado produce conflicto. | Must |
| RF-033 | Un `ADMIN` puede modificar los cuatro campos de nombre, el correo y el estado del usuario. | Must |
| RF-034 | La contraseña nunca se devuelve en ninguna respuesta, ni siquiera al crearlo o modificarlo. | Must |
| RF-035 | Desactivar un usuario revoca sus sesiones y tokens de restablecimiento, y le impide iniciar sesión. | Must |
| RF-036 | Un `ADMIN` puede eliminar físicamente un usuario; la operación borra en la misma transacción sus asignaciones de rol y sus tokens. | Should |
| RF-037 | Un usuario no puede eliminarse ni desactivarse a sí mismo. | Must |
| RF-038 | El sistema impide eliminar, desactivar o dejar sin rol `ADMIN` al último administrador activo. | Must |
| RF-039 | Un `ADMIN` puede restablecer la contraseña de otro usuario asignando una temporal con cambio obligatorio, sin enviar la contraseña por correo. | Should |
| RF-040 | Las respuestas de usuario no incluyen datos internos de seguridad (hash, intentos fallidos, bloqueo) salvo que el solicitante sea `ADMIN` y el campo esté declarado en el contrato. | Must |

### 6.6 Gestión de roles

| ID | Requisito                                                                                                                      | Prioridad |
|---|--------------------------------------------------------------------------------------------------------------------------------|---|
| RF-041 | Un `ADMIN` puede listar y consultar roles.                                                                                     | Must |
| RF-042 | Un `ADMIN` puede crear un rol con nombre único y descripción opcional.                                                         | Must |
| RF-043 | Un `ADMIN` puede modificar la descripción de un rol; el nombre del rol `ADMIN` no puede cambiarse.                             | Must |
| RF-044 | Un `ADMIN` puede eliminar un rol solo si no tiene usuarios asignados; en caso contrario se produce conflicto.                  | Must |
| RF-045 | Un `ADMIN` puede reemplazar el conjunto de roles de un usuario.                                                                | Must |
| RF-046 | Un `ADMIN` puede añadir o quitar un rol concreto a un usuario.                                                                 | Must |
| RF-047 | No se pueden asignar roles inexistentes; la operación falla completa, sin asignaciones parciales.                              | Must |
| RF-048 | Quitar el rol `ADMIN` a un usuario respeta la protección del último administrador activo.                                      | Must |
| RF-049 | Los cambios de rol surten efecto en el token de acceso siguiente; las operaciones destructivas releen los roles desde la base. | Must |

### 6.7 Administración inicial y salud

| ID | Requisito | Prioridad |
|---|---|---|
| RF-050 | El comando `npm run seed:admin` crea un administrador a partir de `ADMIN_CORREO` y `ADMIN_CONTRASENA`, con cambio obligatorio. | Must |
| RF-051 | La semilla falla con mensaje claro si faltan variables, si la contraseña no cumple la política o si ya existe un usuario con ese correo; no modifica datos existentes. | Must |
| RF-052 | `GET /health/live` responde 200 si el proceso está vivo. | Should |
| RF-053 | `GET /health/ready` responde 200 solo si la base de datos responde; en caso contrario responde 503. | Should |

### 6.8 Autorización transversal

| ID | Requisito | Prioridad |
|---|---|---|
| RF-054 | Toda ruta exige autenticación y rol de forma explícita; una ruta sin declaración de acceso es un error de arranque. | Must |
| RF-055 | Las operaciones de gestión de usuarios y roles exigen rol `ADMIN`; un usuario autenticado sin ese rol recibe 403. | Must |
| RF-056 | Sin token, con token inválido o expirado, la respuesta es 401 sin distinguir el motivo. | Must |

## 7. Requisitos no funcionales

| ID | Requisito | Criterio verificable |
|---|---|---|
| RNF-001 | Latencia | p95 ≤ 300 ms en operaciones CRUD y ≤ 500 ms en inicio de sesión, excluyendo el envío de correo |
| RNF-002 | Hash de contraseñas | Argon2id con 19 MiB, `t=2`, `p=1`, sal por contraseña; rehash al iniciar sesión si cambian los parámetros |
| RNF-003 | Vida de tokens | Acceso ≤ 25 min; renovación ≤ 7 días; restablecimiento 45 min |
| RNF-004 | Límites de abuso | Inicio de sesión y restablecimiento limitados por IP y por cuenta; bloqueo tras 3 fallos |
| RNF-005 | Formato de error | `application/problem+json` según RFC 9457, con `type`, `title`, `status`, `detail` e `instance`; contenido en español |
| RNF-006 | Registro | JSON estructurado con identificador de petición; sin contraseñas, tokens, cookies ni hash |
| RNF-007 | Cobertura | ≥ 90 % en dominio y aplicación; ≥ 80 % total |
| RNF-008 | Compatibilidad | Cambios dentro de `/api/v1` solo aditivos; ruptura exige `/api/v2` |
| RNF-009 | Transporte | TLS obligatorio fuera de desarrollo local |
| RNF-010 | Fechas | ISO 8601 en UTC |
| RNF-011 | Idioma de mensajes | Español, sin jerga técnica ni detalles internos |
| RNF-012 | Dependencias | Sin vulnerabilidades altas ni críticas conocidas en la versión fijada |
| RNF-013 | Migraciones | Solo aditivas, versionadas y reproducibles en base limpia y con datos |
| RNF-014 | Disponibilidad | El servicio arranca aunque el correo no esté disponible; el correo no bloquea el inicio de sesión |
| RNF-015 | Observabilidad | Cada petición tiene identificador correlacionable devuelto al cliente |

## 8. Criterios de aceptación

Los escenarios usan Gherkin en español (`# language: es`).

### 8.1 Inicio de sesión

```gherkin
# language: es
Característica: Inicio de sesión
  Como usuario administrado
  Quiero autenticarme con mi correo y contraseña
  Para acceder a la API según mi rol

  Antecedentes:
    Dado que existe un usuario activo con correo "ana@telmasur.example"
    Y su contraseña es "Clave-Segura-2026"

  Escenario: Credenciales válidas
    Cuando inicia sesión con el correo "ana@telmasur.example" y la contraseña "Clave-Segura-2026"
    Entonces recibe 200 con un token de acceso
    Y recibe una cookie de renovación marcada como HttpOnly y Secure
    Y la respuesta contiene su correo, sus cuatro campos de nombre y sus roles
    Y la respuesta no contiene ningún hash de contraseña

  Escenario: Contraseña incorrecta
    Cuando inicia sesión con el correo "ana@telmasur.example" y la contraseña "incorrecta"
    Entonces recibe 401
    Y el mensaje es idéntico al de un correo inexistente
    Y no recibe cookie de renovación

  Escenario: Correo inexistente
    Cuando inicia sesión con el correo "nadie@telmasur.example" y cualquier contraseña
    Entonces recibe 401
    Y el mensaje es idéntico al de una contraseña incorrecta
    Y el tiempo de respuesta no revela si la cuenta existe

  Escenario: Cuenta inactiva
    Dado que el usuario está inactivo
    Cuando inicia sesión con credenciales correctas
    Entonces recibe 401 con el mensaje genérico
    Y no recibe cookie de renovación

  Escenario: Bloqueo tras intentos fallidos
    Cuando falla el inicio de sesión tres veces consecutivas
    Entonces el cuarto intento con la contraseña correcta recibe 401
    Y el mensaje es idéntico al de una contraseña incorrecta
    Y no se revela que la cuenta está bloqueada
    Y tras 15 minutos puede iniciar sesión de nuevo

  Escenario: El contador se reinicia al acertar
    Dado que acumuló dos fallos consecutivos
    Cuando inicia sesión con la contraseña correcta
    Entonces recibe 200
    Y su contador de fallos vuelve a cero
```

### 8.2 Sesión: renovación, reutilización y cierre

```gherkin
# language: es
Característica: Ciclo de vida de la sesión
  Como usuario autenticado
  Quiero renovar y cerrar mi sesión de forma segura

  Antecedentes:
    Dado que inicié sesión correctamente
    Y tengo una cookie de renovación válida
    Y conozco el token CSRF vigente

  Escenario: Renovación correcta
    Cuando solicito renovar con la cookie y el token CSRF
    Entonces recibo 200 con un token de acceso nuevo
    Y recibo una cookie de renovación distinta de la anterior
    Y la cookie anterior deja de ser válida

  Escenario: Reutilización de un token consumido
    Dado que ya renové una vez
    Cuando solicito renovar con la cookie anterior
    Entonces recibo 401
    Y la familia completa de tokens queda revocada
    Y el siguiente intento con la cookie vigente también recibe 401

  Escenario: Renovación sin token CSRF
    Cuando solicito renovar con la cookie pero sin el token CSRF
    Entonces recibo 403
    Y la sesión no se renueva

  Escenario: Origen no permitido
    Cuando solicito renovar desde un origen que no está en la lista permitida
    Entonces recibo 403
    Y la sesión no se renueva

  Escenario: Cierre de sesión
    Cuando cierro sesión con la cookie vigente
    Entonces recibo 204
    Y la cookie se elimina
    Y el token de renovación deja de ser válido

  Escenario: Cierre de sesión idempotente
    Dado que ya cerré sesión
    Cuando cierro sesión de nuevo
    Entonces recibo 204 sin error
```

### 8.3 Perfil y cambio de contraseña

```gherkin
# language: es
Característica: Contraseña del propio usuario
  Como usuario autenticado
  Quiero gestionar mi contraseña sin depender de un administrador

  Escenario: Consultar el perfil
    Cuando consulto mi perfil con un token válido
    Entonces recibo mi identificador, correo, mis cuatro campos de nombre, estado y roles
    Y no recibo mi hash de contraseña ni mis intentos fallidos

  Escenario: Cambio de contraseña correcto
    Dado que estoy autenticado
    Cuando cambio mi contraseña indicando la actual y una nueva válida
    Entonces recibo 200 con un token de acceso nuevo
    Y mis demás sesiones quedan revocadas
    Y puedo iniciar sesión con la contraseña nueva
    Y no puedo iniciar sesión con la anterior

  Escenario: Contraseña nueva débil
    Cuando intento cambiar mi contraseña por "123456"
    Entonces recibo 422
    Y la respuesta enumera los criterios incumplidos

  Esquema del escenario: Cambio obligatorio restringe el acceso
    Dado un usuario con cambio obligatorio pendiente
    Cuando llama a "<operacion>"
    Entonces recibe "<codigo>"

    Ejemplos:
      | operacion                    | codigo |
      | GET /autenticacion/perfil    | 200    |
      | POST /autenticacion/cambiar-contrasena | 200 |
      | GET /usuarios                | 403    |
      | POST /usuarios               | 403    |
```

### 8.4 Restablecimiento por correo

```gherkin
# language: es
Característica: Restablecimiento de contraseña
  Como visitante que olvidó su contraseña
  Quiero recibir un enlace temporal para definir una nueva

  Escenario: Solicitud para una cuenta existente
    Dado que existe una cuenta activa "ana@telmasur.example"
    Cuando solicito el restablecimiento para ese correo
    Entonces recibo 202
    Y se envía un correo con un enlace de un solo uso
    Y el enlace contiene un token que no aparece en los registros

  Escenario: Solicitud para una cuenta inexistente
    Cuando solicito el restablecimiento para "nadie@telmasur.example"
    Entonces recibo 202 con el mismo cuerpo y el mismo tiempo de respuesta aproximado
    Y no se envía ningún correo

  Escenario: Restablecimiento correcto
    Dado que tengo un token de restablecimiento válido
    Cuando defino una contraseña nueva que cumple la política
    Entonces recibo 204
    Y el token queda consumido
    Y todas mis sesiones anteriores quedan revocadas
    Y puedo iniciar sesión con la contraseña nueva

  Escenario: Token expirado
    Dado un token de restablecimiento emitido hace 46 minutos
    Cuando intento restablecer la contraseña
    Entonces recibo 400 con un mensaje genérico

  Escenario: Reutilización del token
    Dado que ya usé un token de restablecimiento
    Cuando lo uso por segunda vez
    Entonces recibo 400 con el mismo mensaje genérico que un token inválido
```

### 8.5 Gestión de usuarios

```gherkin
# language: es
Característica: Administración de usuarios
  Como administrador
  Quiero crear, consultar, modificar y eliminar usuarios
  Para mantener actualizado el directorio de la organización

  Antecedentes:
    Dado que estoy autenticado como administrador

  Escenario: Listado paginado con filtros
    Dado que existen 25 usuarios activos y 5 inactivos
    Cuando solicito la primera página con límite 10 y filtro activo
    Entonces recibo 10 elementos y el total de 25
    Y cada elemento incluye sus roles

  Escenario: Límite de página inválido
    Cuando solicito el listado con límite 500
    Entonces recibo 422 con el rango permitido

  Escenario: Creación correcta
    Cuando creo un usuario con correo "nuevo@telmasur.example", sus cuatro campos de nombre y contraseña temporal válida
    Entonces recibo 201 con los datos del usuario
    Y el usuario tiene cambio obligatorio
    Y la respuesta no contiene la contraseña

  Escenario: Correo duplicado sin distinguir mayúsculas
    Dado que existe "ana@telmasur.example"
    Cuando creo un usuario con "ANA@Telmasur.Example"
    Entonces recibo 409
    Y no se crea ningún usuario

  Escenario: Eliminación con limpieza transaccional
    Dado un usuario con dos roles asignados y una sesión activa
    Cuando lo elimino
    Entonces recibo 204
    Y no quedan asignaciones de rol ni tokens asociados a su identificador

  Escenario: Un administrador no puede eliminarse a sí mismo
    Cuando intento eliminar mi propia cuenta
    Entonces recibo 409
    Y mi cuenta sigue existiendo

  Escenario: Eliminar a otro administrador cuando queda alguno
    Dado que existen dos administradores activos
    Cuando elimino la cuenta del otro administrador
    Entonces recibo 204
    Y el sistema conserva un administrador activo

  Escenario: Desactivación revoca sesiones
    Dado un usuario activo con sesión vigente
    Cuando lo desactivo
    Entonces recibo 200 con estado inactivo
    Y su token de renovación deja de funcionar
    Y no puede iniciar sesión
```

### 8.6 Gestión de roles y asignaciones

```gherkin
# language: es
Característica: Roles y asignaciones
  Como administrador
  Quiero gestionar roles y asignarlos a usuarios
  Para controlar el acceso

  Antecedentes:
    Dado que estoy autenticado como administrador

  Escenario: Crear un rol
    Cuando creo el rol "GESTOR" con descripción
    Entonces recibo 201 con el rol creado

  Escenario: Nombre de rol duplicado
    Dado que existe el rol "GESTOR"
    Cuando creo otro rol llamado "gestor"
    Entonces recibo 409

  Escenario: Eliminar un rol en uso
    Dado que el rol "GESTOR" tiene usuarios asignados
    Cuando intento eliminarlo
    Entonces recibo 409
    Y el rol sigue existiendo

  Escenario: Reemplazar roles de un usuario
    Dado un usuario con el rol "GESTOR"
    Cuando reemplazo sus roles por "AUDITOR"
    Entonces recibo 200
    Y el usuario tiene únicamente "AUDITOR"

  Escenario: Asignar un rol inexistente
    Cuando intento asignar el rol "NO-EXISTE" a un usuario
    Entonces recibo 404
    Y el usuario conserva exactamente sus roles anteriores

  Escenario: Quitar el último rol ADMIN
    Dado que soy el único administrador activo
    Cuando intento quitarme el rol "ADMIN"
    Entonces recibo 409
    Y conservo el rol "ADMIN"
```

### 8.7 Autorización y errores

```gherkin
# language: es
Característica: Control de acceso
  Como sistema
  Quiero denegar por defecto
  Para que ningún endpoint quede expuesto por descuido

  Esquema del escenario: Matriz de acceso
    Dado un cliente con "<credencial>"
    Cuando llama a "<endpoint>" con método "<metodo>"
    Entonces recibe "<codigo>"

    Ejemplos:
      | credencial        | metodo | endpoint            | codigo |
      | sin token         | GET    | /usuarios           | 401    |
      | token de USUARIO  | GET    | /usuarios           | 403    |
      | token de ADMIN    | GET    | /usuarios           | 200    |
      | token expirado    | GET    | /autenticacion/perfil | 401  |
      | token de USUARIO  | POST   | /roles              | 403    |
      | sin token         | GET    | /health/live        | 200    |

  Escenario: Ruta sin declaración de acceso
    Cuando el servicio arranca con una ruta que no declara acceso público ni rol
    Entonces el arranque falla con un mensaje que identifica la ruta

  Escenario: Error normalizado
    Cuando cualquier petición produce un error
    Entonces la respuesta usa application/problem+json
    Y contiene type, title, status, detail e instance
    Y no contiene trazas ni consultas SQL
```

## 9. Reglas de negocio transversales

| ID | Regla |
|---|---|
| RN-01 | Solo un `ADMIN` puede gestionar usuarios y roles. |
| RN-02 | Un usuario no puede eliminarse ni desactivarse a sí mismo. |
| RN-03 | Siempre debe existir al menos un administrador activo con el rol `ADMIN`. |
| RN-04 | Un rol con usuarios asignados no puede eliminarse. |
| RN-05 | Toda contraseña, temporal o definitiva, cumple la misma política. |
| RN-06 | El correo es único sin distinguir mayúsculas y se almacena normalizado. |
| RN-07 | Los errores de autenticación y de restablecimiento no revelan la existencia de cuentas. |
| RN-08 | Un usuario inactivo no puede iniciar sesión ni renovar sesión. |
| RN-09 | El borrado de usuario es físico y arrastra, en una sola transacción, roles y tokens. |
| RN-10 | Los cambios de rol surten efecto pleno en el siguiente token de acceso; las operaciones destructivas releen los roles desde la base. |

## 10. Política de contraseñas

| Regla | Valor                                                                   |
|---|-------------------------------------------------------------------------|
| Longitud mínima | 8 caracteres                                                            |
| Longitud máxima | 120 caracteres                                                          |
| Composición | Al menos una minúscula, una mayúscula y un dígito                       |
| Caracteres especiales | Recomendados, no obligatorios                                           |
| Contraseñas prohibidas | Igual al correo, a cualquiera de los campos de nombre, o presentes en una lista de las más comunes |
| Reutilización | No se permite repetir la contraseña actual                              |
| Almacenamiento | Argon2id, nunca reversible                                              |

Esta política se aplica en creación, cambio y restablecimiento.

## 11. Matriz de permisos

| Operación | Visitante | USUARIO | ADMIN |
|---|---|---|---|
| Iniciar sesión | sí | sí | sí |
| Renovar / cerrar sesión | con cookie | sí | sí |
| Solicitar restablecimiento | sí | sí | sí |
| Restablecer con token | sí | sí | sí |
| Consultar perfil propio | no | sí | sí |
| Cambiar contraseña propia | no | sí | sí |
| Listar, crear, editar, eliminar usuarios | no | no | sí |
| Listar, crear, editar, eliminar roles | no | no | sí |
| Asignar o quitar roles | no | no | sí |
| Salud | sí | sí | sí |

## 12. Fuera de alcance

| Excluido | Motivo | Consecuencia |
|---|---|---|
| Auto-registro público | Solo administradores crean cuentas | No hay verificación de correo ni captcha |
| MFA / TOTP / WebAuthn | Diferido a una versión posterior | Solo un factor |
| SSO / OIDC / SAML | No requerido | Credenciales locales |
| Auditoría en base de datos | Decisión del proyecto | Eventos de seguridad solo en registros |
| Borrado lógico | Decisión del proyecto | Borrado físico con protección de invariantes |
| Permisos granulares por acción | Solo roles | Un rol concede o no acceso completo |
| Multi-tenant | Un solo esquema | Sin aislamiento por organización |
| API keys para clientes máquina | No requerido | Solo usuarios interactivos |
| Edición del propio perfil (campos de nombre, correo) | No requerido | Solo un `ADMIN` modifica datos |
| Interfaz web | Solo API | El frontend es un proyecto aparte |
| Importación/exportación masiva | No requerido | Operaciones unitarias |
| Notificaciones al usuario | No requerido | Solo correo de restablecimiento |
| Traducción a otros idiomas | Español únicamente | Mensajes fijos |

## 13. Supuestos y dependencias

| ID | Supuesto | Impacto si no se cumple |
|---|---|---|
| SU-01 | El esquema real de `roles`, `usuarios` y `roles_usuario` permite identificar usuario, correo, los cuatro campos de nombre, estado y hash de contraseña | `modelo-datos.md` y el contrato cambian; puede requerir columnas aditivas |
| SU-02 | El correo puede normalizarse y hacerse único sin colisionar con datos existentes | Migración aditiva con informe de duplicados previos |
| SU-03 | Los hashes existentes son Argon2 o bcrypt; cualquier otro algoritmo se migra al iniciar sesión | Si es desconocido o irreversible, se fuerza restablecimiento |
| SU-04 | La API y el cliente comparten sitio (mismo dominio registrable) | Si no, la cookie pasa a `SameSite=None` y el CSRF se vuelve obligatorio en más rutas |
| SU-05 | Existe un servidor SMTP accesible; en local se usa Mailpit | Sin SMTP, el restablecimiento queda inoperativo pero el resto funciona |
| SU-06 | Se permite añadir tablas y columnas | Sin cambios aditivos no hay rotación de tokens ni bloqueo persistente |
| SU-07 | El despliegue aplica migraciones antes de arrancar la nueva versión | Ventana de incompatibilidad entre versión y esquema |

## 14. Criterios de éxito

1. Un administrador puede crear un usuario, asignarle un rol y ese usuario puede iniciar sesión y cambiar su contraseña, sin intervención manual en la base.
2. Un token de renovación robado y reutilizado invalida la sesión completa.
3. Ninguna respuesta ni registro contiene contraseñas, tokens en claro ni hash.
4. El sistema rechaza cualquier intento de dejar la instalación sin administrador activo.
5. El restablecimiento por correo funciona de extremo a extremo con un buzón de pruebas.
6. Los 56 requisitos funcionales y los 15 no funcionales tienen al menos una prueba asociada en `trazabilidad.md`.

## 15. Referencias

- `docs/constitucion.md`
- `docs/adr/0001-pila-tecnologica.md`
- `docs/adr/0002-capas-y-dependencias.md`
- `clarify.md` — decisiones y ambigüedades resueltas
- `modelo-datos.md` — entidades y mapeo al esquema real
- `contracts/openapi.yaml` — contrato normativo
- `trazabilidad.md` — RF → endpoint → prueba
