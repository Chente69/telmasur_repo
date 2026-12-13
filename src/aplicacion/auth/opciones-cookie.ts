/** Opciones de cookie compartidas por las respuestas de sesión de autenticación. */
export const cookieSettings = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
