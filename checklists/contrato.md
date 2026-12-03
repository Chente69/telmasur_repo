# Checklist de Contrato — Paridad Código ↔ OpenAPI

## Zod ↔ OpenAPI
- [ ] Cada esquema Zod se convierte con `z.toJSONSchema()` (draft 2020-12)
- [ ] La conversión compara estructura y restricciones con el componente correspondiente del contrato
- [ ] Zod emite `additionalProperties: false` — el contrato no lo declara; la comparación lo normaliza
- [ ] Los mensajes de error de Zod no se comparan, solo la estructura y las restricciones (ej. `minimum`, `maximum`, `enum`, `pattern`)
- [ ] Campos anulables: `type: [string, 'null']` en lugar de `nullable: true` (compatibilidad OpenAPI 3.1.0)

## Respuestas de error
- [ ] Cada código de estado (400/401/403/404/409/422/429/503) tiene su respuesta definida en el contrato
- [ ] `type`: URL estable (`https://telmasur.example/problemas/<slug>`)
- [ [ ] `title`: corto, en español
- [ ] `status`: código HTTP numérico
- [ ] `detail`: en español, sin trazas ni SQL
- [ ] `instance`: ruta de la petición que originó el error
- [ ] Validación añade campo `errores: [{campo, motivo}]`

## Autenticación y autorización
- [ ] 401 idéntico en los cuatro casos de fallo: correo inexistente, contraseña incorrecta, cuenta inactiva, cuenta bloqueada
- [ ] 403 cuando falta rol `ADMIN` o operación no permitida
- [ ] Cookie `renovacion` y `csrf_token` tienen la descripción exacta en el contrato

## Paginación y metadatos
- [ ] `GET /api/v1/usuarios` usa parámetros `pagina` y `por_pagina` (predeterminado 20, máximo 100)
- [ ] Respuesta incluye `meta.total` con el total de elementos

## Versionado
- [ ] Campos opcionales en JSON Schema con `type: [string, 'null']` (no `nullable: true`)
- [ ] Contrato OpenAPI 3.1.0 validado sin errores bloqueantes por Spectral