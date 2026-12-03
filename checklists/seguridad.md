# Checklist de Seguridad — Autenticación y Administración de Usuarios

## Rotación y expiración de tokens
- [ ] Token de acceso: vida máxima 25 minutos, cabecera `kid` para rotación
- [ ] Token de renovación: opaco 32 bytes base64url, guarda solo `SHA-256` en `tokens_renovacion`
- [ ] Reutilización detectada: revoca familia completa, motivo `REUTILIZACION`, respuesta 401 genérico
- [ ] Sin ventana de gracia en v1: el cliente debe serializar sus renovaciones
- [ ] Purga diaria 03:00 UTC: borra tokens caducados hace > 30 días (`PA-12`)
- [ ] Cambio de contraseña: revoca todas las sesiones del usuario

## Bloqueo y abuso
- [ ] 3 intentos fallidos → bloqueo 15 min; contador nunca revelado en respuesta
- [ ] Respuesta 401 idéntico para: correo inexistente, contraseña incorrecta, cuenta inactiva, cuenta bloqueada
- [ ] Límite login: 10/min por IP, 5/min por cuenta (correo normalizado) — `@nestjs/throttler`
- [ ] Límite restablecimiento: 3/15 min por correo, 10/h por IP — 429 con `Retry-After`
- [ ] Fallo de SMTP no debe cambiar el código 202 del endpoint de restablecimiento

## CSRF y cookies
- [ ] Cookie `renovacion`: `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/autenticacion; Max-Age=604800`
- [ ] Cookie `csrf_token`: `Secure; SameSite=Strict; Path=/; Max-Age=604800`, **sin `HttpOnly`**, `Domain` condicional cuándo `COOKIE_DOMINIO` definido
- [ ] Doble envío en tiempo constante: compara cookie vs `X-CSRF-Token` header
- [ ] `Origin` contra lista explícita; 403 si falla cualquiera de las dos validaciones
- [ ] CORS: origen exacto de la SPA, `Access-Control-Allow-Credentials: true`, nunca `*`

## Política de contraseñas
- [ ] Mínimo 8, máximo 120 caracteres
- [ ] Debe contener: minúsculas, mayúsculas, dígito
- [ ] Hash Argon2id: memoria 19 MiB, `t=2`, `p=1`, sal 16 bytes, hash 32 bytes
- [ ] Rehash al iniciar sesión si los parámetros cambian

## Observabilidad
- [ ] Registro estructurado: redige `authorization`, `cookie`, `set-cookie`, `contrasena*`, `token*`
- [ ] `X-Request-Id` en cabecera de respuesta (proxy o UUID generado)
- [ ] Respuestas de error: `application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `errores`