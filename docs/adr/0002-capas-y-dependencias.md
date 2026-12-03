# ADR-0002 — Capas y regla de dependencia

| Campo | Valor |
|---|---|
| Estado | Aceptada |
| Versión | 1.2 — incluye la ampliación de R7 (v1.1) y actualiza la vida del token de acceso a 25 minutos |
| Fecha | 2026-12-02 |
| Decisores | Responsable del proyecto |
| Principios relacionados | P1 (capas), P2 (API-first), P5 (pruebas) |
| Complementa a | ADR-0001 (pila tecnológica) |
| Sustituida por | — |

---

## Contexto

El requisito de partida es explícito: **modelo, repositorio, persistencia y servicio REST CRUD**, en ese orden. Eso no basta como diseño: sin una regla de dependencia escrita y verificable, esas cuatro palabras se convierten en cuatro carpetas cuyos imports apuntan en todas direcciones en la tercera semana.

Restricciones que condicionan la decisión:

- El ORM (Prisma) genera tipos a partir del esquema SQL. Si esos tipos se filtran hacia arriba, el dominio queda acoplado al esquema y cualquier migración arrastra cambios en cascada.
- La lógica de seguridad (rotación de tokens, bloqueo, último administrador, borrado transaccional) debe poder probarse **sin** base de datos ni servidor HTTP.
- NestJS favorece el acoplamiento por decoradores; hay que impedir que ese acoplamiento alcance las capas interiores.
- El equipo es pequeño y el proyecto parte vacío: la estructura debe ser obvia, no ingeniería de plataformas.

## Decisión

Se adopta una arquitectura de **cuatro capas concéntricas** con una única dirección de dependencia, empaquetada por capa, no por funcionalidad.

```
                    ┌──────────────────────────────┐
   Petición HTTP ──▶│  4. HTTP (REST)              │  NestJS · Fastify
                    │  controladores · DTO · guards│  filtros · OpenAPI
                    └──────────────┬───────────────┘
                                   │ depende de
                    ┌──────────────▼───────────────┐
                    │  3. Aplicación (servicios)   │  casos de uso
                    │  servicios · puertos · DTO   │  transacciones
                    └──────────────┬───────────────┘
                                   │ depende de
                    ┌──────────────▼───────────────┐
                    │  2. Repositorio (puertos)    │  contratos
                    │  interfaces · filtros        │  sin SQL, sin ORM
                    └──────────────▲───────────────┘
                                   │ implementado por
                    ┌──────────────┴───────────────┐
                    │  1. Persistencia (adaptadores)│ Prisma · mapeadores
                    │  repositorios · migraciones   │ transacciones
                    └──────────────┬───────────────┘
                                   ▼
                        PostgreSQL `telmasur`
                        esquema `admin_schema`

        ┌──────────────────────────────────────────────┐
        │  0. Modelo (dominio)                         │  no depende de nada
        │  entidades · objetos de valor · errores      │
        └──────────────────────────────────────────────┘
```

La regla, en una línea:

```
http → aplicacion → puertos ← persistencia → Prisma → PostgreSQL
                       ↑
                    dominio (importado por todos, no importa a nadie)
```

La flecha `persistencia → puertos` apunta **hacia dentro**: los adaptadores dependen de las interfaces, no al contrario. Eso es lo que permite sustituir Prisma sin tocar un solo servicio.

## Catálogo de capas

| # | Capa | Responsabilidad | Puede importar | Tiene prohibido importar |
|---|---|---|---|---|
| 0 | `dominio` | Entidades, objetos de valor, invariantes, errores de negocio | solo `dominio` y librerías puras (ninguna de E/S) | NestJS, Prisma, Fastify, `pg`, `nodemailer`, `pino`, `infraestructura`, `aplicacion` |
| 2 | `aplicacion` | Casos de uso, orquestación, decisiones de autorización con estado, contratos de repositorio | `dominio` | Prisma, Fastify, `pg`, `infraestructura/http`, decoradores de NestJS en servicios |
| 2 | `puertos` (dentro de `aplicacion`) | Interfaces de repositorio, unidad de trabajo, correo, reloj, generador de identificadores | `dominio` | cualquier tipo de Prisma o de HTTP |
| 1 | `infraestructura/persistencia` | Implementación de puertos con Prisma, mapeadores, migraciones, semillas | `dominio`, `aplicacion`, Prisma, `pg` | `infraestructura/http` |
| 1 | `infraestructura/seguridad` | Hash Argon2id, emisión y verificación de JWT, generación de tokens opacos | `dominio`, `aplicacion`, `jose`, `@node-rs/argon2` | `infraestructura/http`, Prisma |
| 4 | `infraestructura/http` | Controladores, DTO de transporte, guards, filtros, OpenAPI | todo lo anterior | nada de lo anterior (es la capa más externa) |
| — | `configuracion` | Esquema de entorno validado con Zod, valores tipados | Zod | lógica de negocio |
| — | `main.ts` / `app.module.ts` | Raíz de composición: elige adaptadores y los inyecta | todas | — |

## Estructura de directorios

```
src/
├── dominio/
│   ├── entidades/
│   │   ├── usuario.ts
│   │   ├── rol.ts
│   │   └── asignacion-rol.ts
│   ├── objetos-valor/
│   │   ├── correo.ts
│   │   ├── identificador-usuario.ts
│   │   └── contrasena-en-claro.ts
│   └── errores/
│       ├── error-dominio.ts
│       ├── no-encontrado.ts
│       ├── conflicto.ts
│       └── regla-violada.ts
├── aplicacion/
│   ├── puertos/
│   │   ├── repositorio-usuarios.ts
│   │   ├── repositorio-roles.ts
│   │   ├── repositorio-tokens-renovacion.ts
│   │   ├── repositorio-tokens-restablecimiento.ts
│   │   ├── unidad-de-trabajo.ts
│   │   ├── servicio-hash.ts
│   │   ├── emisor-tokens.ts
│   │   ├── puerto-correo.ts
│   │   └── reloj.ts
│   ├── servicios/
│   │   ├── servicio-autenticacion.ts
│   │   ├── servicio-usuarios.ts
│   │   ├── servicio-roles.ts
│   │   └── servicio-restablecimiento.ts
│   └── dtos/
│       ├── crear-usuario.entrada.ts
│       ├── usuario.salida.ts
│       └── sesion.salida.ts
├── infraestructura/
│   ├── persistencia/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── cliente.ts
│   │   │   ├── migrations/
│   │   │   └── seed/
│   │   ├── mapeadores/
│   │   │   ├── mapeador-usuario.ts
│   │   │   └── mapeador-rol.ts
│   │   ├── repositorios/
│   │   │   ├── repositorio-usuarios-prisma.ts
│   │   │   ├── repositorio-roles-prisma.ts
│   │   │   └── unidad-de-trabajo-prisma.ts
│   │   └── salud/
│   │       └── verificador-base-datos.ts
│   ├── seguridad/
│   │   ├── hash-argon2.ts
│   │   ├── emisor-jwt-jose.ts
│   │   ├── generador-token-opaco.ts
│   │   └── reloj-sistema.ts
│   ├── correo/
│   │   ├── correo-smtp.ts
│   │   └── correo-consola.ts
│   └── http/
│       ├── controladores/
│       │   ├── autenticacion.controlador.ts
│       │   ├── usuarios.controlador.ts
│       │   ├── roles.controlador.ts
│       │   └── salud.controlador.ts
│       ├── dto/
│       ├── guardias/
│       │   ├── guardia-jwt.ts
│       │   └── guardia-roles.ts
│       ├── filtros/
│       │   └── filtro-problema.ts
│       └── openapi/
├── configuracion/
│   ├── esquema-entorno.ts
│   └── configuracion.ts
├── app.module.ts
└── main.ts

pruebas/
├── unitarias/
│   ├── dominio/
│   ├── aplicacion/
│   └── dobles/            # repositorios en memoria que implementan los puertos
├── integracion/
│   └── persistencia/
├── e2e/
└── contrato/
```

Se empaqueta **por capa** y no por funcionalidad porque las cuatro capas son un requisito explícito del proyecto y el número de módulos es reducido (autenticación, usuarios, roles). Si el proyecto creciera hasta decenas de casos de uso, se valoraría pasar a empaquetado por funcionalidad con las mismas reglas; sería un ADR nuevo, no un cambio silencioso.

## Reglas concretas

### R1 — El dominio no importa nada del sistema

`dominio` puede importar módulos nativos de JavaScript sin E/S y otros archivos de `dominio`. Nada más. Un `import { Injectable } from '@nestjs/common'` dentro de `dominio/entidades/usuario.ts` es un defecto de revisión, no un matiz de estilo.

### R2 — Los puertos viven en la aplicación y usan solo tipos del dominio

Una interfaz de repositorio devuelve entidades y acepta filtros definidos en `aplicacion`. Nunca devuelve `Usuario` de Prisma, ni `Prisma.UsuarioWhereInput`, ni un `any` que los disimule.

```ts
// aplicacion/puertos/repositorio-usuarios.ts
import type { Usuario } from '../../dominio/entidades/usuario'

export interface FiltroListadoUsuarios {
  pagina: number
  limite: number
  busqueda?: string
  activo?: boolean
  rol?: string
}

export interface RepositorioUsuarios {
  buscarPorId(id: string): Promise<Usuario | null>
  buscarPorCorreo(correo: string): Promise<Usuario | null>
  listar(filtro: FiltroListadoUsuarios): Promise<{ elementos: Usuario[]; total: number }>
  crear(usuario: Usuario): Promise<Usuario>
  actualizar(usuario: Usuario): Promise<Usuario>
  eliminar(id: string): Promise<void>
  contarAdministradoresActivos(): Promise<number>
}
```

### R3 — La persistencia traduce, no expone

Los mapeadores convierten fila de Prisma ⇄ entidad de dominio. Es código aburrido y es exactamente lo que compra la independencia del esquema. El mapeador es también el lugar donde se normaliza (por ejemplo, correo a minúsculas) si el esquema no lo garantiza.

### R4 — La transacción es una unidad de trabajo

Los servicios no conocen `prisma.$transaction`. Reciben una `UnidadDeTrabajo` y declaran el límite transaccional, de modo que un borrado de usuario elimine `roles_usuario` y tokens en el mismo átomo:

```ts
await this.unidadDeTrabajo.ejecutar(async (repos) => {
  await repos.tokensRenovacion.revocarTodosDe(usuarioId)
  await repos.usuarios.eliminar(usuarioId)
})
```

### R5 — La validación de forma ocurre en el borde

Los DTO de `infraestructura/http/dto` validan con Zod el cuerpo, los parámetros y la consulta. Un servicio recibe datos ya validados y solo aplica reglas de negocio. La validación **no** se duplica dentro del servicio.

### R6 — Los errores de dominio no conocen HTTP

El dominio lanza `NoEncontrado`, `Conflicto`, `ReglaViolada`. Un filtro global en `infraestructura/http/filtros` los traduce a `application/problem+json` con el código adecuado. Ningún servicio importa `HttpException` ni conoce el número 404.

### R7 — Modelo de autorización en dos niveles (D9)

Un solo mecanismo no cubre dos preguntas distintas:

| Pregunta | Depende de | Se responde en |
|---|---|---|
| ¿Puede este usuario llamar a este endpoint? | Su rol, que viaja en el token | Guardia, antes del controlador |
| ¿Puede ejecutarse **esta** operación sobre **este** dato ahora? | Estado de la base (¿queda otro `ADMIN`?, ¿es su propia cuenta?) | Servicio, dentro de la transacción |

Llevar la segunda al guardia obliga a consultar la base fuera de la transacción; llevar la primera al servicio duplica la matriz de permisos en cada método. De ahí la división en dos niveles.

#### Nivel 1 — Guardias: rol de ruta, denegación por defecto

Dos metadatos y dos guardias globales:

```ts
// infraestructura/http/decoradores/publico.decorador.ts
export const CLAVE_PUBLICO = 'esPublico'
export const Publico = () => SetMetadata(CLAVE_PUBLICO, true)

// infraestructura/http/decoradores/roles.decorador.ts
export const CLAVE_ROLES = 'rolesRequeridos'
export const Roles = (...roles: string[]) => SetMetadata(CLAVE_ROLES, roles)
```

```ts
@Injectable()
export class GuardiaJwt implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly emisor: EmisorTokens,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const esPublico = this.reflector.getAllAndOverride<boolean>(CLAVE_PUBLICO, [
      ctx.getHandler(),
      ctx.getClass(),
    ])
    if (esPublico) return true

    const peticion = ctx.switchToHttp().getRequest()
    const token = extraerPortador(peticion.headers.authorization)
    if (!token) throw new NoAutenticado()                    // → 401

    peticion.principal = await this.emisor.verificar(token)  // lanza TokenInvalido → 401
    return true
  }
}
```

```ts
@Injectable()
export class GuardiaRoles implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<string[]>(CLAVE_ROLES, [
      ctx.getHandler(),
      ctx.getClass(),
    ])

    // Denegación por defecto: una ruta sin @Publico ni @Roles es un error de programación.
    if (!requeridos?.length) {
      throw new Error('Ruta sin @Publico ni @Roles: la autorización es obligatoria')
    }

    const { roles } = ctx.switchToHttp().getRequest().principal
    if (!requeridos.some((rol) => roles.includes(rol))) throw new SinPermiso() // → 403
    return true
  }
}
```

Registro en `AppModule` con `APP_GUARD` en este orden: **throttler → JWT → roles**. Una petición sin token no debe consumir el presupuesto de roles.

`@Roles('ADMIN', 'GESTOR')` tiene semántica **OR**. En v1 no se necesita AND; si apareciera, se añade un `@RolesTodos` explícito en lugar de sobrecargar el decorador.

#### Nivel 2 — Servicios: invariantes con estado

Estas comprobaciones no pueden vivir en el guardia porque deben leer y escribir en la misma transacción:

- No eliminar ni desactivar la propia cuenta.
- No dejar el sistema sin ningún administrador activo.
- No quitarse a sí mismo el último rol `ADMIN`.
- No eliminar un rol con usuarios asignados.
- No asignar un rol inexistente.

El caso con carrera real:

```ts
async quitarRol(usuarioId: string, rolId: string, actorId: string): Promise<void> {
  await this.unidadDeTrabajo.ejecutar(async (repos) => {
    const rol = await repos.roles.bloquearPorId(rolId)      // SELECT ... FOR UPDATE
    if (!rol) throw new NoEncontrado('Rol')

    if (rol.nombre === 'ADMIN') {
      const admins = await repos.usuarios.contarAdministradoresActivos()
      if (admins <= 1) throw new ReglaViolada('No se puede quitar el último administrador')
    }

    await repos.usuarios.quitarRol(usuarioId, rolId)
  })
}
```

El `FOR UPDATE` sobre la fila del rol serializa dos peticiones concurrentes de "quitar ADMIN". Sin él, ambas cuentan 2, ambas restan 1 y el sistema queda sin administradores. Es el motivo exacto por el que la comprobación pertenece al servicio: **comprobación y escritura comparten transacción**.

#### Reparto por endpoint

| Endpoint | Acceso | Invariante en servicio |
|---|---|---|
| `POST /autenticacion/iniciar-sesion` | público (con límite) | credenciales, `activo`, bloqueo |
| `POST /autenticacion/renovar` | público + cookie + CSRF | rotación, reutilización, expiración |
| `POST /autenticacion/cerrar-sesion` | autenticado | revocar familia |
| `GET /autenticacion/perfil` | autenticado | — |
| `POST /autenticacion/cambiar-contrasena` | autenticado | política, invalidar tokens de restablecimiento |
| `POST /autenticacion/solicitar-restablecimiento` | público (con límite) | `202` siempre |
| `POST /autenticacion/restablecer-contrasena` | público + token | token válido, un solo uso, no expirado |
| `GET /usuarios` | `ADMIN` | — |
| `POST /usuarios` | `ADMIN` | correo único, roles existentes |
| `PATCH /usuarios/:id` | `ADMIN` | no desactivarse a sí mismo, último admin |
| `DELETE /usuarios/:id` | `ADMIN` | no auto-borrado, último admin, borrado transaccional |
| `PUT /usuarios/:id/roles` | `ADMIN` | último admin, roles existentes |
| `POST` y `DELETE` de `/usuarios/:id/roles/:rolId` | `ADMIN` | último admin |
| CRUD `/roles` | `ADMIN` | nombre único; rol en uso no se elimina |
| `/health/*` | público | — |

#### Códigos de error

| Situación | Código | Cuerpo |
|---|---|---|
| Sin token, token inválido o expirado | **401** | problem+json, `detail` genérico |
| Token válido, rol insuficiente | **403** | problem+json |
| Invariante de negocio violada (último admin, auto-borrado) | **409** | problem+json con `detail` específico |
| Recurso inexistente | **404** | problem+json |
| Cuerpo inválido | **422** | problem+json con campos |

El 401 no revela si el usuario existe y el 403 no revela qué rol hacía falta.

#### Puntos débiles y mitigación

1. **Roles obsoletos en el token.** El JWT lleva `roles` y dura 25 minutos, así que retirar un rol no surte efecto inmediato en endpoints normales. Se acepta esa ventana; las operaciones destructivas (borrado, asignación de roles) **releen el rol desde la base** dentro del servicio. Revocar el token de renovación acorta la ventana al siguiente renovado.
2. **`debe_cambiar_contrasena`.** Si viaja como claim, tras cambiarla el token anterior seguiría bloqueando. Solución: `cambiar-contrasena` devuelve un **token de acceso nuevo** con el claim ya en `false` y el cliente lo reemplaza en memoria. Mientras sea `true`, el guardia de cambio obligatorio solo permite `perfil`, `cambiar-contrasena`, `renovar` y `cerrar-sesion`.

#### Fuera de alcance de R7

- MFA (fuera de alcance v1).
- Permisos por propiedad del recurso ("solo mis datos"): en v1 todo lo sensible es solo `ADMIN`.
- Permisos granulares por acción (`usuarios:leer`, `usuarios:escribir`): no hay tabla de permisos, solo roles.

#### Cómo se prueba

- **Unitarias de servicio**: cada invariante con dobles en memoria (último admin, auto-borrado, rol en uso).
- **E2E por matriz**: para cada endpoint protegido, sin token → 401, token de `USUARIO` → 403, token de `ADMIN` → 2xx.
- **Prueba de arranque**: recorre las rutas registradas y falla si alguna no declara `@Publico` o `@Roles`.
- **Concurrencia**: dos peticiones simultáneas de quitar `ADMIN` con dos administradores en base → una 204, una 409, y queda exactamente un administrador.

### R8 — Sin dependencias circulares

Ningún módulo importa a quien lo importa. Si dos servicios necesitan colaborar, se extrae un tercero o se invierte la dependencia mediante un puerto. El lint de imports y la revisión lo detectan.

### R9 — La raíz de composición es el único lugar que elige implementaciones

`main.ts` y `app.module.ts` deciden que `RepositorioUsuarios` se implementa con Prisma, que `ServicioHash` es Argon2id y que `PuertoCorreo` es SMTP o consola. En pruebas se sustituyen exactamente ahí, con dobles en memoria.

## Recorrido de una petición

`POST /api/v1/autenticacion/iniciar-sesion` con `{ correo, contrasena }`:

1. **HTTP**: el controlador valida el cuerpo con Zod; si falla, el filtro responde 422 en problem+json. No se toca la base de datos.
2. **HTTP → aplicación**: el controlador llama a `ServicioAutenticacion.iniciarSesion({ correo, contrasena })`.
3. **Aplicación**: normaliza el correo, consulta `RepositorioUsuarios.buscarPorCorreo`, verifica el bloqueo, compara con `ServicioHash.verificar` (o hash ficticio si no existe la cuenta), evalúa `activo` y `debe_cambiar_contrasena`.
4. **Aplicación → puertos**: emite el JWT con `EmisorTokens`, genera el token opaco con `GeneradorTokenOpaco`, guarda su SHA-256 mediante `RepositorioTokensRenovacion` y registra los intentos fallidos si corresponde.
5. **Persistencia**: el repositorio Prisma traduce la entidad a fila y ejecuta la escritura. El servicio nunca vio `PrismaClient`.
6. **HTTP**: el controlador devuelve el token de acceso y los datos del perfil, y coloca la cookie de renovación. El hash de contraseña no aparece en la respuesta porque la entidad de dominio ni siquiera lo expone como propiedad pública.

## Alternativas consideradas

| Alternativa | Por qué se descarta |
|---|---|
| **MVC en tres capas clásico** (controlador → servicio → ORM) | Es lo más rápido de arrancar, pero el servicio termina importando Prisma y los tests exigen base de datos. Incumple P1 y P5. |
| **Arquitectura hexagonal con paquetes npm separados** | Aísla de verdad, pero añade workspaces, versionado interno y fricción de compilación para un equipo pequeño. La misma regla se consigue con carpetas y lint. |
| **Clean Architecture con casos de uso por clase** | Un archivo y una interfaz por operación. Rigor alto, ceremonia alta; con ~30 operaciones se vuelve ruido. Se conserva la esencia (puertos + dependencia hacia dentro) sin la multiplicación de archivos. |
| **Empaquetado por funcionalidad** (`usuarios/`, `autenticacion/`) | Mejor para equipos grandes con dominio amplio. Aquí las capas son requisito explícito y el dominio es pequeño. Se puede migrar después con un ADR. |
| **DTO compartidos entre HTTP y aplicación** | Menos archivos, pero acopla el contrato de transporte con el caso de uso y hace que un cambio de campo JSON altere la lógica. Se mantienen separados. |

## Consecuencias

### Positivas

- Los servicios se prueban con dobles en memoria, sin PostgreSQL ni Fastify, lo que hace alcanzable el 90 % de cobertura en `dominio` y `aplicacion`.
- Cambiar Prisma por otro acceso a datos afecta solo a `infraestructura/persistencia`.
- El contrato OpenAPI describe exactamente lo que la capa HTTP expone, sin filtrar detalles del esquema.
- Los defectos de acoplamiento se detectan en lint y en revisión, no en producción.

### Costes

- Más archivos y más mapeo manual que un MVC directo.
- Dos representaciones del mismo dato (entidad y fila) que hay que mantener sincronizadas cuando el esquema cambie.
- El equipo debe respetar la regla; el lint ayuda, pero no sustituye la revisión.

### Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Fuga de tipos de Prisma hacia puertos | Pérdida de independencia y tests acoplados | Revisión obligatoria + prohibición de `@prisma/*` fuera de `infraestructura/persistencia` |
| Servicios que se convierten en "god services" | Baja cohesión | Un servicio por agregado (`autenticación`, `usuarios`, `roles`, `restablecimiento`) y revisión de tamaño |
| Mapeo manual con defectos | Datos incorrectos entre capas | Pruebas de integración de ida y vuelta por repositorio |
| Reglas de autorización duplicadas | Contradicciones de permisos | R7 explícita y pruebas de autorización por rol y endpoint |
| Ceremonia excesiva para operaciones triviales | Velocidad | Se acepta: la inversión se recupera en pruebas y en cambios de esquema |

## Aplicación y verificación

Se configura ESLint con `no-restricted-imports` mediante bloques `overrides` por ruta:

| Ruta | Importaciones prohibidas |
|---|---|
| `src/dominio/**` | `@nestjs/*`, `@prisma/*`, `fastify`, `pg`, `nodemailer`, `pino`, `src/aplicacion/*`, `src/infraestructura/*` |
| `src/aplicacion/**` | `@prisma/*`, `fastify`, `pg`, `src/infraestructura/*` |
| `src/infraestructura/persistencia/**` | `src/infraestructura/http/*` |
| `src/infraestructura/http/**` | (ninguna restricción adicional) |

Además:

1. Una prueba de arquitectura recorre los archivos de `dominio` y `aplicacion` y falla si aparece un import prohibido; se ejecuta en CI junto con las unitarias.
2. Las pruebas unitarias de `aplicacion` no levantan contenedores ni framework; si lo necesitan, la dependencia está mal dirigida.
3. No se añade una herramienta externa de análisis de grafo en v1: `no-restricted-imports` y la prueba de arquitectura cubren la regla. Incorporar otra exigiría pasar la puerta SCA del principio 6.
4. La revisión de código usa la tabla del catálogo de capas como lista de comprobación.

Este ADR se considera cumplido cuando existe al menos un repositorio real, un puerto, un servicio y un controlador que respetan la regla, y la prueba de arquitectura pasa en CI (rebanadas S1 y S2).

## Fronteras de este ADR

Este documento decide **estructura y dirección de dependencias**. Lo siguiente queda deliberadamente fuera y tiene otro dueño:

| Contenido | Vive en | Motivo |
|---|---|---|
| Rol exigido por endpoint, códigos HTTP, payloads y esquemas | `contracts/openapi.yaml` | Contrato normativo y verificable; duplicarlo aquí lo haría envejecer |
| Criterios de aceptación y reglas de negocio observables | `spec.md` | Comportamiento, no arquitectura |
| Entidades concretas, campos y mapeo al esquema real | `modelo-datos.md` | Depende del DDL |
| Implementación detallada de guardias, filtros y validadores | `plan.md` y código | Detalle técnico que evoluciona con la implementación |
| Transacciones y orden de trabajo por caso de uso | `tasks.md` | Ejecución |
| Matriz endpoint → rol → prueba | `trazabilidad.md` | Verificación de cobertura |
| Estrategia de tokens, rotación y cookies | `adr/0003-estrategia-de-tokens.md` | Decisión independiente |
| Política de registro, CORS, cabeceras y límites | `plan.md`, en el marco de la constitución | Configuración operativa |

Regla de mantenimiento: si un dato aparece en dos de estos artefactos, uno de los dos es un error. Este ADR cede siempre ante el contrato y ante el esquema.

## Referencias

- `docs/constitucion.md`, principio 1 y principio 5.
- `docs/adr/0001-pila-tecnologica.md`.
- `specs/001-autenticacion-usuarios/plan.md` (despliegue de esta estructura en rebanadas).
- `specs/001-autenticacion-usuarios/modelo-datos.md` (entidades y mapeo al esquema real).

## Registro de cambios

| Versión | Fecha | Descripción |
|---|---|---|
| 1.0 | 2026-12-02 | Decisión inicial: capas, regla de dependencia, puertos y verificación. |
| 1.1 | 2026-12-02 | R7 ampliada en un modelo de autorización en dos niveles (D9) con guardias, invariantes, reparto por endpoint, códigos y pruebas. Se añade la sección «Fronteras de este ADR». |
| 1.2 | 2026-12-02 | Se actualiza la ventana de obsolescencia de roles en el token: la vida del token de acceso pasa de 15 a 25 minutos, alineada con `constitucion.md` 1.1.0. |
