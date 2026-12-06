# Plan de Fases de Desarrollo: adminusuarios Front-End

## Fase 1: Setup Inicial del Proyecto
**Objeto:** Crear proyecto Next.js 14 + TypeScript + Tailwind CSS/MUI y configurar dependencias base.

### Tareas:
1. Ejecutar `create-next-app@latest` con banderas: `--typescript --app --tailwind --eslint --import-sorting --src-dir --use-import-attributes`
2. Instalar dependencias adicionales:
   - `@openapitools/openapi-generator-cli`
   - `@tanstack/react-query`
   - `@hookform/resolvers`
   - `zod`
   - `@testing-library/react`
   - `@testing-library/user-event`
   - `vitest`
   - `@types/node`
3. Instalar dependencias de UI (MUI):
   - `@mui/material`
   - `@emotion/react`
   - `@emotion/styled`
   - `@mui/icons-material`
   - `@mui/x-data-grid`
4. Verificar que el proyecto levanta: `npm run dev`
5. Confirmar estructura de carpetas `/src/components/` híbrida (ui/, forms/, data-table/, layout/, feedback/, auth/)

### Resultado Esperado:
- Proyecto Next.js operativo en `C:\localData\telmasur\admingui`
- Dependencias instaladas y tipadas
- Estructura de carpetas lista para desarrollo
- `npm run dev` sin errors de configuración

---

## Fase 2: Generación de Cliente API
**Objeto:** Generar cliente TypeScript/Axios desde el OpenAPI 3.1 spec.

### Tareas:
1. Ejecutar generador OpenAPI:
   ```
   openapi-generator-cli generate \
     -i ../adminusuarios/contracts/openapi.yaml \
     -g typescript-axios \
     -o src/api \
     --additional-property=supportsES6=true
   ```
2. Verificar generación de archivos:
   - `src/api/axiosConfig.ts` - Configuración base de Axios
   - `src/api/api-client.ts` - Cliente con todos los métodos
   - `src/types/generated.d.ts` - Tipos TypeScript
3. Revisar tipos generados contra endpoints esperados (auth, usuarios, roles, health)
4. Configurar base URL en `.env.local` apuntando al backend localhost:3000

### Resultado Esperado:
- Cliente API tipado 100% desde el spec
- Importaciones funcionando en TypeScript
- Prueba de conexión: `import { authApi } from '@/src/api/client'; authApi.health_live()`

---

## Fase 3: Implementación Módulo Auth (Sprint 1)
**Objeto:** Desarrollar flujo de autenticación completo usando componentes MUI.

### Tareas:
1. Crear `AuthProvider` en `src/components/auth/use-auth.tsx`
   - Contexto JWT con almacenamiento en localStorage
   - Hook `useAuth` para estado: isAuthenticated, user, login, logout
2. Implementar `LoginForm` en `src/components/forms/login-form.tsx`
   - Usar MUI: TextField, Button, Grid, Box
   - Validación con Zod + hookform resolvers
   - Manejo de submit: llamar `authApi.login({ json: credentials })`
3. Integrar `AuthProvider` en `app/layout.tsx`
   - `QueryClientProvider` de React Query
   - `AuthProvider` wrapping
4. Implementar routes auth:
   - `/auth/login` página de login
   - Protected routes middleware
5. Tests unitarios de auth (mínimo 3 tests):
   - Login con credenciales válidas
   - Error con credenciales inválidas
   - Logout cleanup

### Resultado Esperado:
- Flujo login/logout operativa
- Estado de auth en contexto
- LoginForm con validación visual
- Tests passing (vitest)

---

## Fase 4: Dashboard y Módulo Usuarios (Sprint 2)
**Objeto:** Implementar dashboard principal y CRUD de usuarios con MUI DataGrid.

### Tareas:
1. Crear `Sidebar` en `src/components/layout/sidebar.tsx`
   - Navegación role-based (ADMIN vs USER)
   - Colapso/expansión responsive
2. Implementar `UsersTable` en `src/components/data-table/users-table.tsx`
   - MUI DataGrid con rows del API client
   - Paginación, sorting, filtering
   - Acciones bulk (eliminar seleccionados)
3. Implementar `UserForm` en `src/components/forms/user-form.tsx`
   - Create y Edit modales/routers
   - Validación Zod integrada
4. Health monitoring components
   - `LiveHealth` - indicador siempre verde
   - `ReadyHealth` - estado BD (verde/503)
5. Rutas de dashboard:
   - `/dashboard` página principal con sidebar
   - `/usuarios` lista usuarios ADMIN
   - `/usuarios/[id]` detalle usuario

### Resultado Esperado:
- Dashboard accesible con sidebar role-based
- UsersTable con datos reales del API
- CRUD usuarios funcional (create/read/update/delete)
- Health monitoring visual

---

## Fase 5: Roles y Perfil de Usuario (Sprint 3)
**Objeto:** Completa la gestión de roles y funcionalidades de perfil/contraseña.

### Tareas:
1. Implementar `RolesTable` en `src/components/data-table/roles-table.tsx`
   - Catálogo de roles con DataGrid
   - RoleForm manage roles
2. Perfil de usuario
   - `PerfilInfo` - datos del usuario actual
   - `CambiarClaveForm` - cambiar contraseña
   - Validación 403 si `debe_cambiar_contrasena=true` → redirect
3. Errores RFC 9457
   - `ErrorBanner` componente visual problem+json
   - Manejo automático 401/403/503
4. Tests de integración
   - Flujo completo usuario -> login -> dashboard -> logout
   - Cambio de contraseña con validación 403
   - Accesos role-based

### Resultado Esperado:
- Roles management UI operativa
- Perfil usuario y cambiar clave funcional
- Manejo visual de errores RFC 9457
- Cobertura tests ≥80% components críticos

---

## Fase 6: Polishing y Despliegue (Sprint 4)
**Objeto:** Optimización, accesibilidad y despliegue final.

### Tareas:
1. Accessibility (a11y) review
   - Revisar componentes MUI para a11y compliance
   - Contrast colors, keyboard navigation
2. Performance optimization
   - Code splitting, dynamic imports para DataGrid
   - Memoization de componentes
3. Mobile responsive
   - Tailwind utilities para mobile-first
   - Sidebar colapsable en mobile
4. Documentación
   - API consumida por front documentada
   - Patrones de uso en README
5. Deploy a Vercel
   - Configurar variables de entorno producción
   - `vercel --prod` o deploy desde dashboard
6. Code review completado
- Hand-off al team de despliegue continuo

### Resultado Esperado:
- Aplicación accesible y performática
- Deploy exitoso a Vercel
- Documentación actualizada
- Proyecto listo para producción

---

## Transiciones entre Fases

| De la Fase | A la Siguiente Cuando |
|------------|----------------------|
| 1 | Proyecto levanta y estructura confirmada |
| 2 | Cliente API generado y importando sin errors |
| 3 | Auth fluido passing tests, listo dashboard |
| 4 | UsersTable CRUD funcional, listo roles/perfil |
| 5 | Perfil/roles completos, listo polishing |
| 6 | Always (fase final de delivery) |