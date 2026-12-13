/**
 * Contrato mínimo de la petición que consume la capa de aplicación.
 *
 * `AuthGuard`/`SesionGuard` adjuntan `user` a la petición de Fastify; aquí solo
 * se declara la superficie que la aplicación necesita, sin acoplarla a Fastify.
 */
export interface UsuarioAutenticado {
  id: number;
  email: string;
  role: string | undefined;
  roles: string[];
  debe_cambiar_contrasena: boolean;
}

export interface PeticionSesion {
  user: UsuarioAutenticado;
  cookies?: Record<string, string | undefined>;
}

/** Petición tal como la ve el guard: todavía no tiene `user` asignado. */
export interface PeticionEntrante {
  headers: { authorization?: string };
  cookies?: Record<string, string | undefined>;
  user?: UsuarioAutenticado;
}

/**
 * Superficie de respuesta necesaria para gestionar cookies.
 *
 * La implementación real es el `FastifyReply` decorado por `@fastify/cookie`.
 */
export interface RespuestaCookies {
  cookie(
    nombre: string,
    valor: string,
    opciones?: Record<string, unknown>,
  ): unknown;
  clearCookie(nombre: string, opciones?: Record<string, unknown>): unknown;
}
