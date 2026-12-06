# Plan de Implementación Front-End: adminusuarios - Spec-Driven Development

## 1. Contexto y Objetivos

- **Backend:** Ya implementado en NestJS 11 + Fastify, TypeScript 5.9.3, ESM + Vitest
- **Tests:** 19/19 tests unitarios validando lógica dominio ✅
- **Contract:** OpenAPI 3.1 spec en `contracts/openapi.yaml` validada por Spectral (0 errors, 3 warnings pre-existing)
- **Objetivo:** Crear front-end spec-driven conectado al backend existente

## 2. Decisiones Arquitectónicas

### 2.1 Stack Tecnológico
- **Framework:** Next.js 14 (App Router) con TypeScript
- **Razón:** Rendimiento optimizado, routing tipo-safe, API routes para mock/backend
- **HTTP Client:** Axios con cliente generado desde OpenAPI spec
- **Estado:** React Query (TanStack Query) para fetching y caching
- **Estilizado:** Tailwind CSS 3.3 con diseño consistente con directivas existentes
- **Testing:** Vitest + React Testing Library + Testing Library DOM
- **Linter/Formatter:** ESLint + Prettier con configuración del proyecto

### 2.2 Enfoque Spec-Driven
- El `contracts/openapi.yaml` sirve como fuente única de verdad para la API
- Generar cliente TypeScript/Axios automáticamente desde el spec
- Los componentes UI se desarrollan contra los tipos generados
- Mock API disponible disponible desde el día 1 usando el spec

### 2.3 Estrategia de Autenticación (alinear con backend)
- **JWT tokens** en `httpOnly` cookies (según implementación S3-S8)
- **Access token** en memoria/localStorage para llamadas API
- **Refresh token** flujo automático via interceptor Axios
- **CSRF protection** con validación criptográfica (según decisiones S1)
- **RFC 9457 problem+json** manejo de errores en UI

### 2.4 Rutas y Navegación (basadas en openapi.yaml)
Basado en la especificación S0→S8, las rutas principales son:

| Ruta | Método | Descripción |
|------|--------|-------------|
| `/health/live` | GET | Health check (siempre 200) |
| `/health/ready` | GET | Ready check (200 si BD OK, 503 si caída) |
| `/api/v1/auth/login` | POST | Autenticación de usuario |
| `/api/v1/auth/refresh` | POST | Renew access token |
| `/api/v1/auth/logout` | POST | Cerrar sesión |
| `/api/v1/auth/perfil` | GET | Perfil de usuario actual |
| `/api/v1/auth/cambiar-clave` | PUT | Cambiar contraseña (403 si `debe_cambiar_contrasena=true`) |
| `/api/v1/usuarios` | GET | Listar usuarios (ADMIN) |
| `/api/v1/usuarios` | POST | Crear usuario (ADMIN) |
| `/api/v1/usuarios/:id` | GET | Obtener usuario (ADMIN) |
| `/api/v1/usuarios/:id` | PUT | Actualizar usuario (ADMIN) |
| `/api/v1/usuarios/:id` | DELETE | Eliminar usuario (ADMIN) |
| `/api/v1/roles` | GET | Listar roles catálogo (ADMIN) |
| `/api/v1/roles/:id` | GET | Obtener rol (ADMIN) |

## 3. Estructura de Proyecto Next.js

```
/src
  /app                  (App Router)
    /layout.tsx         (Layout global con header/footer)
    /page.tsx          (Página principal/dashboard)
    /auth/
      /login/page.tsx
      /register/page.tsx
      /reset-password/page.tsx
    /dashboard/
      /page.tsx
      /perfil/page.tsx
      /cambiar-clave/page.tsx
    /usuarios/
      /page.tsx          (Lista usuarios - ADMIN)
      /[id]/
        /page.tsx        (Detalle usuario - ADMIN)
        /edit/page.tsx   (Editar usuario - ADMIN)
    /roles/
      /page.tsx          (Lista roles - ADMIN)
      /[id]/
        /page.tsx        (Detalle rol - ADMIN)
    /health/
      /live/page.tsx
      /ready/page.tsx
  /api                (API Routes para mock/proxy)
    /auth/route.tsx
    /proxy/route.tsx
  /components
    /ui                (Componentes UI base con Tailwind)
    /auth/
    /data-table/
    /form/
    /button/
    /input/
    /card/
  /lib
    /api-client.tsx     (Cliente Axios generado)
    /utils.tsx          (Utilidades diversas)
    /constants.tsx      (Constantes de URLs, roles, etc.)
  /styles
    /globals.css       (Estilos globales Tailwind)
/public
/prisma
/next.config.ml
/tailwind.config.mjs
/vitest.config.ts
/eslint.config.mjs

## 4. Generación de Cliente API

### 4.1 Instalar dependencias
```bash
npm install @openapitools/openapi-generator-cli axios @tanstack/react-query @hookform/resolvers
npm install -D @types/node @types/react @types-dom-library
```

### 4.2 Generar cliente API desde OpenAPI spec
```bash
openapi-generator-cli generate \
  -i ../adminusuarios/contracts/openapi.yaml \
  -g typescript-axios \
  -o src/api \
  --additional-property=supportsES6=true \
  --client-await-async \
  --hidden-imports=prisma.service \
  --config.openapi3=true
```

**Esto generará:**
- `src/api/axiosConfig.ts` - Configuración base de Axios con base URL
- `src/api/api-client.ts` - Cliente con todos los métodos generados
- `src/types/generated.d.ts` - Tipos TypeScript para todos los endpoints

### 4.3 Ejemplo de uso en componentes
```tsx
import { useQuery, useMutation } from '@tanstack/react-query';
import { authApi } from '@/src/api/client';

// Ejemplo: Login
const login = useMutation({
  mutationFn: async (credentials: { email: string; password: string }) => {
    const response = await authApi.login({
      json: credentials,
    });
    return response.data; // { accessToken, refreshToken }
  },
});

// Ejemplo: Obtener salud
const { data: health } = useQuery({
  queryKey: ['health', 'live'],
  queryFn: async () => {
    const response = await authApi.health_live();
    return response.data; // { estado: 'vivo' }
  },
});
```

## 5. Arquitectura de Componentes Principales

### 5.1 Auth (Autenticación)
- **LoginForm** - Formulario de login con validación Zod
- **RegisterForm** - Registro de nuevo usuario
- **LogoutButton** - Botón de logout con cleanup de tokens
- **useAuth** - Hook personalizado para estado de auth

### 5.2 Dashboard Principal
- **Sidebar** - Navegación con roles visibility (ADMIN vs USER)
- **StatsCards** - Tarjetas resumen (health status, usuarios count, etc.)
- **RecentActivity** - Actividad reciente del sistema

### 5.3 Usuarios (ADMIN only)
- **UsersTable** - Tabla con sorting, filtering, pagination
- **UserForm** - Formulario crear/editar usuario
- **UserDeleteModal** - Confirmación antes de eliminar
- **BulkActions** - Acciones masivas

### 5.4 Roles (ADMIN only)
- **RolesTable** - Tabla catálogo de roles
- **RoleForm** - Formulario manage roles

### 5.5 Perfil de Usuario
- **PerfilInfo** - Datos del usuario actual
- **CambiarClaveForm** - Formulario cambiar contraseña
- **Validación: 403 si `debe_cambiar_contrasena=true`**

### 5.6 Health Monitoring
- **LiveHealth** - Indicador visual `/health/live` (siempre verde)
- **ReadyHealth** - Indicador `/health/ready` con estado BD (verde/503)

## 6. Manejo de Autenticación en el Front

### 6.1 Configuración Axios
```tsx
// src/lib/api-client.ts
import axios, { AxiosInstance } from 'axios';

const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  withCredentials: true, // Para cookies httpOnly
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar access token a headers
apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Manejo automático de refresh token
    if (error.response?.status === 401) {
      // Intentar refresh token
      // Manejo de logout si refresh también falla
    }
    return Promise.reject(error);
  },
);

export default apiClient;
```

### 6.2 Manejo de Errores RFC 9457
```tsx
// Interceptor global de errores
import { useNavigate } from 'react-router-dom';

const useErrorHandler = () => {
  const navigate = useNavigate();

  const handleError = (error: any) => {
    const problem = error.response?.data;
    
    if (problem && problem.type === 'https://telmasur.example/problemas/servicio-no-disponible') {
      // Mostrar error específico 503
      notify.error('Servicio no disponible, intente más tarde');
    } else if (problem && problem.status === 403) {
      // Manejo de cambio de contraseña requerido
      if (problem.detail?.includes('debe_cambiar_contrasena')) {
        navigate('/auth/cambiar-clave');
      }
    }
    
    // Mostrar mensaje user-friendly
    const detail = problem?.detail || 'Error inesperado';
    notify.error(detail);
  };

  return handleError;
};
```

## 7. Estrategia de Tests Front-End

### 7.1 Cobertura Objetivo
- **80%+ coverage** de componentes principales
- **Tests de integración** para flujos de usuario críticos
- **Tests unitarios** para hooks y utilidades

### 7.2 Tests Críticos
1. **Flujo de login/logout** - Simular credenciales válidas/inválidas
2. **Cambio de contraseña** - Probar `debe_cambiar_contrasena=true` → redirect a cambiar-clave
3. **Accesos ADMIN** - Verificar que usuarios no-ADMIN no pueden acceder a rutas de usuarios/roles
4. **Health endpoints** - Verificar que `/health/live` siempre retorna 200
5. **RFC 9457 errors** - Verificar manejo visual de errores problem+json

### 7.3 Ejemplo de Test
```tsx
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/src/lib/auth-provider';
import { LoginForm } from '@/src/components/auth/login-form';

describe('Flujo de autenticación', () => {
  beforeAll(async () => {
    // Configurar mock API responses
    setupApiMocks();
  });

  it('debe iniciar sesión con credenciales válidas', async () => {
    render(
      <AuthProvider>
        <LoginForm />
      </AuthProvider>,
    );

    await userEvent.type(screen.getByLabelText('email'), 'admin@test.com');
    await userEvent.type(screen.getByLabelText('password'), 'admin123');
    await userEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
    expect(localStorage.getItem('accessToken')).toBeDefined();
  });

  it('deje mostrar error con credenciales inválidas', async () => {
    render(<LoginForm />);

    await userEvent.type(screen.getByLabelText('email'), 'invalido@test.com');
    await userEvent.type(screen.getByLabelText('password'), 'password');
    await userEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await expect(screen.getByText(/credenciales incorrectas/i)).toBeInTheDocument();
  });
});
```

## 8. Integración con Backend Existente

### 8.1 Variables de Entorno
```env
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_WS_URL=http://localhost:3000
```

### 8.2 Desarrollo Local
```bash
# Iniciar backend (NestJS)
cd C:\localData\telmasur\adminusuarios
npm run start:dev  # Cuando resuelvan el issue Node.js

# Iniciar frontend
cd C:\localData\telmasur\admingui
npm run dev
# Acceder en http://localhost:3000
```

### 8.3 Mock Development (sin backend corriendo)
```bash
# El cliente generado puede apuntar a mock server
# O usar las API routes de Next.js como proxy/mock
```

## 9. Despliegue

### 9.1 Vercel
```bash
# Configurar en Vercel Dashboard
# Variables de entorno:
# - NEXT_PUBLIC_API_URL (producción)
# - NEXT_PUBLIC_WS_URL

# Deploy
vercel --prod
```

### 9.2 Configuración de Producción
```env
NEXT_PUBLIC_API_URL=https://api.telmasur.example.com
NEXT_PUBLIC_WS_URL=wss://api.telmasur.example.com
```

## 10. Roadmap de Desarrollo (Sprints)

### Sprint 1: Setup y Auth Básico
- [] Crear proyecto Next.js 14 + TypeScript
- [] Instalar y configurar dependencias
- [] Generar cliente API desde openapi.yaml
- [] Implementar LoginForm + AuthProvider
- [] Tests unitarios de auth (3 tests mínimo)
- [] Deploy a Vercel (entorno de desarrollo)

### Sprint 2: Dashboard y Usuarios ADMIN
- [] Implementar layout principal con sidebar
- [] Desarrollar UsersTable con CRUD
- [] Implementar permisos role-based
- [] Health monitoring components
- [] Tests de integración flujo usuario

### Sprint 3: Roles y Perfil
- [] Roles management UI
- [] Perfil de usuario y cambiar clave
- [] Validación 403 debe_cambiar_contrasena
- [] Code review y refactorización
- [] Cobertura de tests ≥80%

### Sprint 4: Polishing y Produ
- [] Accessibilidad (a11y) review
- [] Performance optimization
- [] Mobile responsive
- [] Documentation
- [] Produ deployment final

## 11. Riesgos y Mitigaciones

| Riesgo | Probabilidad | Mitigación |
|--------|--------------|------------|
| **Backend no levanta** (issue Node ESM) | Alta | Desarrollo spec-driven: front avanza independiente usando mocks del spec |
| **Cambios en OpenAPI** | Media | Generar cliente desde spec versionado; mantener changelog de cambios de contrato |
| **Accesos ADMIN** | Media | Probar permisos exhaustivamente; usar guards basados en roles del spec |
| **Manejo de tokens** | Media | Interceptor Axios con refresh automático; tests de expirados tokens |
| **RFC 9457 errors visuales** | Baja | Componente de error genérico que inspecciona `problem.detail` y `problem.type` |

## 12. Checklist de Finalización

- [ ] Proyecto Next.js 14 operativo con TypeScript
- [ ] Cliente API generado y tipado 100% desde openapi.yaml
- [ ] Flujo auth (login/logout/refresh) operativa
- [ ] Dashboard con sidebar y navegación role-based
- [ ] CRUD usuarios y roles (solo ADMIN)
- [ ] Perfil usuario + cambiar contraseña con validaciones
- [ ] Health monitoring (live/ready)
- [ ] Tests: 80%+ coverage components críticos
- [ ] RFC 9457 errors manejados visualmente
- [ ] Deploy a entorno development (Vercel)
- [ ] Documentación de API consumida por front
- [ ] Code review completado
- [ ] Hand-off al team de despliegue continuo

---

## Próximos Pasos I inmediatos

1. **Crear el proyecto Next.js:**
   ```bash
   npx create-next-app@latest C:\localData\telmasur\admingui \
     --typescript \
     --app \
     --tailwind \
     --eslint \
     --import-sorting \
     --src-dir \
     --use-import-attributes
   ```

2. **Instalar dependencias adicionales:**
   ```bash
   cd C:\localData\telmasur\admingui
   npm install @openapitools/openapi-generator-cli
   npm install @tanstack/react-query @hookform/resolvers zod
   npm install -D @testing-library/react @testing-library/user-event vitest @types/node
   ```

3. **Generar cliente API:**
   ```bash
   openapi-generator-cli generate \
     -i ../adminusuarios/contracts/openapi.yaml \
     -g typescript-axios \
     -o src/api \
     --additional-property=supportsES6=true
   ```

4. **Empieza a desarrollar** el componente LoginForm y AuthProvider siguiendo el plan.