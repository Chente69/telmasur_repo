# Quickstart — Desde un clon limpio

## Prerequisitos

- Node.js **26.14.0** (advertido en `package.json`: `engines.node = 26.14.0`)
- Docker Desktop con soporte para compose
- Docker Compose levanta: PostgreSQL 18 (puerto 5432) y Mailpit (opcional, ver abajo)
- Mailpit para correo local (opcional pero recomendado; se instala manualmente o se usa el servicio SMTP en puerto 1025)

## Pasos

1. **Clonar el repositorio**

   ```bash
   git clone <url-del-repo>
   cd adminusuarios
   ```

2. **Instalar dependencias**

   ```bash
   npm ci
   # Verificar: npm audit --audit-level=high  |  OSV Scanner
   ```

   npm 12 bloquea los guiones de instalación que no estén declarados. El repositorio ya trae la lista `allowScripts` en `package.json`; no hay que aprobar nada a mano.

3. **Configurar variables de entorno**

   Copiar `.env.example` a `.env` y establecer:

   | Variable | Valor | Descripción |
   |---|---|---|
   | `DATABASE_URL` | `postgresql://postgres:adminpwd@localhost:5432/telmasur` | URL para Prisma |
   | `JWT_EMISOR` | `https://api.tu-dominio.com` | `iss` del token |
   | `JWT_AUDIENCIA` | `adminusuarios` | `aud` del token |
   | `COOKIE_DOMINIO` | `tu-dominio.com` | Dominio registrable para cookies |
   | `SMTP_HOST` | `smtp.gmail.com` | (opcional) Servidor SMTP |
   | `SMTP_USER` | `tu-usuario` | |
   | `SMTP_PASS` | `tu-password` | |
   | `MAILPIT_HOST` | `localhost` | Puerto 1080 por defecto |
   | `MAILPIT_PORT` | `1080` | |

4. **Ejecutar migraciones de base de datos**

   ```bash
   npx prisma migrate deploy
   # O sobre base nueva:
   # psql -U postgres -d telmasur -f scriptbd/inicializacionBD.sql
   ```

   Verificar que `pg_dump --schema-only` sobre la base nueva sea idéntico al respaldo.

5. **Generar cliente Prisma**

   ```bash
   npx prisma generate
   ```

6. **Semilla del administrador**

   ```bash
   ADMIN_CORREO=admin@tu-dominio.com \
   ADMIN_CONTRASENA=Str0ngP@ssw0rd! \
   npm run seed:admin
   ```

   Esto creará el rol `ADMIN` si no existe y el usuario administrador.

7. **Levantar la aplicación (con Docker Compose)**

   ```bash
   docker compose up -d
   ```

   Esto iniciará PostgreSQL 18 en `localhost:5432`. La API aún no correrá hasta el paso 9.

   ```bash
   npm run start:dev
   ```

   La API quedará en `http://localhost:3000` (Fastify por defecto).

   *Alternativa: Para correr solo con Docker y sin `npm run start:dev`, se requiere un Dockerfile multietapa (ver S8.2).*

8. **Health checks**

   ```bash
   curl http://localhost:3000/health/live
   curl http://localhost:3000/health/ready
   ```

   `/health/ready` debe fallar si PostgreSQL no responde.

9. **Probar endpoints críticos**

   ```bash
   # Inicio de sesión (responde 200 + cookies)
   curl -X POST http://localhost:3000/api/v1/autenticacion/iniciar-sesion \
     -H "Content-Type: application/json" \
     -d '{"correo":"admin@tu-dominio.com","contrasena":"Str0ngP@ssw0rd!"}'

   # Health ready
   curl http://localhost:3000/health/ready
   ```

10. **Despliegue local con Docker Compose**

    ```bash
    docker compose up -d
    # Verificar: docker logs -f adminusuarios
    ```

## Pasos siguientes

- Revisar `plan.md` para el roadmap S0→S8
- Ejecutar `npm run test` y verificar cobertura ≥ 90 %
- Validar contrato: `spectral lint contracts/openapi.yaml`