/**
 * API Service for Adminguí
 *
 * Wrapper around the auto-generated OpenAPI client providing
 * simplified methods for the GUI to consume.
 *
 * Authentication:
 * - Tokens are obtained via `iniciarSesion()` and stored in memory
 * - Bearer token is added to `Authorization` header for protected routes
 * - CSRF token is required for session-affecting operations (logout, refresh)
 *
 * Base URL: http://localhost:3000 (configure via Configuration basePath)
 */

import {
  AutenticacinApi,
  AutenticacinApiAxiosParamCreator,
  Credenciales,
  SesionIniciada,
} from './api';
import { Configuration } from './configuration';
import type { AxiosInstance, AxiosPromise } from 'axios';

// ---------------------------------------------------------------------------
// Runtime configuration
// ---------------------------------------------------------------------------

const BASE_URL = 'http://localhost:3000'.replace(/\/+$/, '');

const DEFAULT_CONFIGURATION: Configuration = {
  basePath: BASE_URL,
};

/**
 * Creates a configured AutenticacinApi instance with bearer auth already set.
 * The caller is responsible for calling `setAuthToken()` before making
 * protected requests.
 */
function createApiClient(configuration?: Configuration): AutenticacinApi {
  const config = configuration || DEFAULT_CONFIGURATION;
  return new AutenticacinApi(config);
}

// ---------------------------------------------------------------------------
// Auth service – used by the GUI login form
// ---------------------------------------------------------------------------

export type { Credenciales };

export interface LoginResult {
  token_acceso: string;
  tipo_token: 'Bearer';
  expira_en: string;
  csrf_token: string;
  usuario: {
    id: number;
    correo: string;
    primer_nombre: string;
    segundo_nombre?: string | null;
    primer_apellido: string;
    segundo_apellido?: string | null;
    esta_activo: boolean;
    debe_cambiar_contrasena: boolean;
    roles: Array<{ id: number; nombre: string }>;
  };
}

/**
 * Attempts to log in with provided credentials.
 * Returns the session including token and CSRF cookie info.
 *
 * @param correo       Admin email (e.g. admin@telmasur.com)
 * @param contrasena   Admin password (e.g. whatever ADMIN_CONTRASENA is set to)
 * @param csrfToken    CSRF token from the readable cookie (required by the API)
 * @returns            LoginResult with access token and user data
 * @throws             Error if credentials are invalid or account is locked
 */
export async function iniciarSesion(
  correo: string,
  contrasena: string,
  csrfToken: string,
): Promise<LoginResult> {
  const api = createApiClient();

  const credenciales: Credenciales = { correo, contrasena };

  // The generated API returns RequestArgs; we execute them via global axios
  const result = await api.iniciarSesion(credenciales, {
    headers: {
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json,application/problem+json',
    },
  });

  // The generated function returns an AxiosPromise<SesionIniciada>;
  // we transform it into our LoginResult shape.
  const data: SesionIniciada = await result;

  return {
    token_acceso: data.token_acceso,
    tipo_token: data.tipo_token,
    expira_en: data.expira_en,
    csrf_token: data.csrf_token,
    usuario: {
      id: data.usuario.id,
      correo: data.usuario.correo,
      primer_nombre: data.usuario.primer_nombre,
      segundo_nombre: data.usuario.segundo_nombre,
      primer_apellido: data.usuario.primer_apellido,
      segundo_apellido: data.usuario.segundo_apellido,
      esta_activo: data.usuario.esta_activo,
      debe_cambiar_contrasena: data.usuario.debe_cambiar_contrasena,
      roles: data.usuario.roles.map((r) => ({ id: r.id, nombre: r.nombre })),
    },
  };
}

/**
 * Closes the current session by revoking the token family.
 * The API responds 204 even if the cookie was already expired/invalid.
 *
 * @param csrfToken  CSRF token from the readable cookie
 */
export async function cerrarSesion(csrfToken: string): Promise<void> {
  const api = createApiClient();

  await api.cerrarSesion(csrfToken, {
    headers: {
      'X-CSRF-Token': csrfToken,
      Accept: 'application/problem+json',
    },
  });
}

/**
 * Refreshes the access token using the presented refresh token (cookie `renovacion`)
 * and the CSRF token. The presented refresh token is consumed.
 *
 * @param csrfToken  CSRF token from the readable cookie
 * @returns          New TokenAcceso with fresh token_acceso and csrf_token
 */
export async function renovarSesion(csrfToken: string): Promise<{
  token_acceso: string;
  tipo_token: 'Bearer';
  expira_en: string;
  csrf_token: string;
}> {
  const api = createApiClient();

  const result = await api.renovarSesion(csrfToken, {
    headers: {
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json,application/problem+json',
    },
  });

  const data: TokenAcceso = await result;

  return {
    token_acceso: data.token_acceso,
    tipo_token: data.tipo_token,
    expira_en: data.expira_en,
    csrf_token: data.csrf_token,
  };
}

// ---------------------------------------------------------------------------
// Protected route helpers – use these after a successful login
// ---------------------------------------------------------------------------

/**
 * Adds the bearer token to request headers for protected admin routes.
 * Call once after `iniciarSesion()` succeeds; the token stays in memory.
 */
export function withAuth(token: string): {
  headers: Record<string, string>;
} {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json,application/problem+json',
    },
  };
}

/** URL base para los endpoints de admin */
export const ADMIN_BASE = '/api/v1';

/**
 * Fetches the authenticated user's profile (own data).
 * Requires a valid bearer token in the session.
 */
export async function consultarPerfil(
  axiosInstance: AxiosInstance,
  token: string,
): Promise<{
  usuario: {
    id: number;
    correo: string;
    primer_nombre: string;
    segundo_nombre?: string | null;
    primer_apellido: string;
    segundo_apellido?: string | null;
    esta_activo: boolean;
    debe_cambiar_contrasena: boolean;
    roles: Array<{ id: number; nombre: string }>;
  };
}> {
  const response = await axiosInstance.get<{
    usuario: {
      id: number;
      correo: string;
      primer_nombre: string;
      segundo_nombre?: string | null;
      primer_apellido: string;
      segundo_apellido?: string | null;
      esta_activo: boolean;
      debe_cambiar_contrasena: boolean;
      roles: Array<{ id: number; nombre: string }>;
    };
  }>(`${ADMIN_BASE}/perfil`, {
    headers: {
      ...withAuth(token).headers,
      Accept: 'application/json,application/problem+json',
    },
  });

  return { usuario: response.data.usuario };
}

/** Endpoints de usuarios (protegidos por AuthGuard + RoleGuard + ADMIN) */
export const USERS_BASE = `${ADMIN_BASE}/usuarios`;

/**
 * Lists all users – requires ADMIN role.
 */
export async function listarUsuarios(
  axiosInstance: AxiosInstance,
  token: string,
  pagina = 1,
  porPagina = 10,
) {
  const response = await axiosInstance.get<{
    datos: Array<{
      id: number;
      correo: string;
      primer_nombre: string;
      segundo_nombre?: string | null;
      primer_apellido: string;
      segundo_apellido?: string | null;
      esta_activo: boolean;
      debe_cambiar_contrasena: boolean;
      roles: Array<{ id: number; nombre: string }>;
      creado_en: string;
      actualizado_en: string;
    }>;
    meta: {
      pagina: number;
      por_pagina: number;
      total: number;
    };
  }>(USERS_BASE, {
    params: { pagina, por_pagina },
    headers: {
      ...withAuth(token).headers,
      Accept: 'application/json,application/problem+json',
    },
  });

  return response.data;
}

/** Endpoints de roles (protegidos por AuthGuard + RoleGuard + ADMIN) */
export const ROLES_BASE = `${ADMIN_BASE}/roles`;

/**
 * Lists all roles – requires ADMIN role.
 */
export async function listarRoles(
  axiosInstance: AxiosInstance,
  token: string,
) {
  const response = await axiosInstance.get<{
    datos: Array<{
      id: number;
      nombre: string;
      descripcion?: string | null;
      creado_en: string;
      actualizado_en: string;
    }>;
  }>(ROLES_BASE, {
    headers: {
      ...withAuth(token).headers,
      Accept: 'application/json,application/problem+json',
    },
  });

  return response.data;
}

/**
 * Creates a new role – requires ADMIN role.
 */
export async function crearRol(
  axiosInstance: AxiosInstance,
  token: string,
  nombre: string,
  descripcion?: string,
) {
  const response = await axiosInstance.post<{
    id: number;
    nombre: string;
    descripcion?: string | null;
    creado_en: string;
    actualizado_en: string;
  }>(ROLES_BASE, { nombre, descripcion }, {
    headers: {
      ...withAuth(token).headers,
      'Content-Type': 'application/json',
      Accept: 'application/json,application/problem+json',
    },
  });

  return response.data;
}

/**
 * Edits an existing role – requires ADMIN role.
 */
export async function editarRol(
  axiosInstance: AxiosInstance,
  token: string,
  id: number,
  nombre: string,
  descripcion?: string,
) {
  const response = await axiosInstance.put<{
    id: number;
    nombre: string;
    descripcion?: string | null;
    actualizado_en: string;
  }>(`${ROLES_BASE}/${id}`, { nombre, descripcion }, {
    headers: {
      ...withAuth(token).headers,
      'Content-Type': 'application/json',
      Accept: 'application/json,application/problem+json',
    },
  });

  return response.data;
}

// ---------------------------------------------------------------------------
// Export the generated client types for advanced usage
// ---------------------------------------------------------------------------

export type {
  AutenticacinApi,
  PerfilApi,
  RestablecimientoApi,
  RolesApi,
  Configuration,
};

// Re-export the core models the GUI likely needs
export type {
  Credenciales,
  SesionIniciada,
  TokenAcceso,
  Usuario,
  Rol,
  AltaRol,
  EdicionRol,
  AltaUsuario,
  EdicionUsuario,
  ListaRoles,
  PaginaUsuarios,
  Paginacion,
  ErrorCampo,
  Problema,
  ProblemaValidacion,
  ContrasenaTemporal,
  CambioContrasena,
  Restablecimiento,
  EstadoVivo,
  EstadoListo,
  AltaRol,
  ErrorCampo,
};

// Export the axios param creator for custom interceptors if needed
export type { RawAxiosRequestConfig } from 'axios';