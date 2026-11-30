# InmoGestión 360

Aplicación inmobiliaria con Angular standalone 22 y un backend REST independiente con NestJS, TypeORM y PostgreSQL. Son dos proyectos separados y no comparten imports ni dependencias. En este workspace, el backend está en `..\backend`, fuera de la carpeta Angular; el frontend se conecta mediante HTTP a la URL configurada en `src/environments/environment.ts`.

## Estructura

```text
PM/
├── inmobiliaria/               # Proyecto Angular
│   ├── src/app/core/            # Modelos y servicios
│   ├── src/app/features/        # Funciones Angular y Back Office
│   └── src/app/shared/          # Componentes reutilizables
└── backend/                    # Proyecto NestJS independiente
    ├── src/                    # Módulos, controladores, servicios, DTO y entidades
    └── database/inmogestion360.sql
```

## Requisitos

- Node.js 20+ y npm.
- PostgreSQL 15+ y pgAdmin 4 (o `psql`).

## 1. Crear la base en pgAdmin

1. En pgAdmin, conecta tu servidor PostgreSQL y crea una base llamada `inmogestion360`.
2. Selecciona esa base y abre **Tools → Query Tool**.
3. Abre `C:\ruta\backend\database\inmogestion360.sql` con el botón **Open File**, o copia el contenido del archivo en el Query Tool.
4. Ejecuta con **F5** y confirma que la transacción finalice sin errores. El script crea las tablas y datos ficticios. Requiere permiso para habilitar la extensión `btree_gist`.

También se puede crear la base desde Query Tool conectado a `postgres`:

```sql
CREATE DATABASE inmogestion360;
```

Luego conecta pgAdmin a la base nueva y ejecuta el script sobre ella. El SQL está preparado para una base vacía y agrega las nuevas columnas si se vuelve a aplicar; los datos iniciales usan `ON CONFLICT DO NOTHING`.

## 2. Ejecutar backend (NestJS)

Abre una terminal en la carpeta independiente del backend:

```powershell
cd C:\ruta\backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edita `.env` con el usuario y contraseña de PostgreSQL de tu equipo. Para desarrollo local, el origen CORS predeterminado es `http://localhost:4200`. Cambia `JWT_SECRET` por un valor aleatorio privado si vas a desplegar la aplicación.

```powershell
npm run start:dev
```

La API estará en `http://localhost:3000/api` y la interfaz Swagger en `http://localhost:3000/api/docs`. Para obtener la especificación OpenAPI en JSON (descargarla o importarla en Postman), abre `http://localhost:3000/api/docs-json` con el backend activo. El backend no sincroniza ni modifica el esquema automáticamente: primero ejecuta el SQL de pgAdmin. Consulta [README del backend](../backend/README.md) para endpoints, seguridad y configuración.

La ubicación de la carpeta backend no cambia la integración HTTP. Si cambia el host o puerto de la API, actualiza la base URL en `src/environments/environment.ts` y ajusta `CORS_ORIGIN` en el `.env` del backend.

## 3. Ejecutar frontend (Angular)

En una segunda terminal, desde la raíz de Angular:

```powershell
cd C:\ruta\inmobiliaria
npm install
npm start
```

Abre `http://localhost:4200/`. Al iniciar, el Back Office solicita inicio de sesión. Usuarios ficticios incluidos para desarrollo:

- Administrador: `admin@inmo.test` / `password`
- Agente: `agente1@inmo.test` / `password`
- Arrendatario: `cliente1@inmo.test` / `password`

Son credenciales públicas de demostración, no las uses en producción. Para compilar:

```powershell
npm run build
```

## Back Office y funciones conectadas

“Back Office” es el panel administrativo para el personal de la agencia: menú lateral, dashboard, formularios y tablas conectados a la API, gestión de inmuebles, propietarios, oficinas, arrendatarios, visitas, contratos, pagos, garantías, imágenes y usuarios (solo administrador). El dashboard consulta indicadores y gráficos al backend; reportes y consultas avanzadas se ejecutan en PostgreSQL y pueden exportarse a Excel. El arrendatario se autentica y accede únicamente a sus propios contratos y pagos.

Angular usa HttpClient, interceptor JWT, guards por rol, formularios reactivos y URL API configurable. Los roles y permisos también se aplican en NestJS; ocultar una opción del menú no sustituye la autorización del servidor.

## Justificación tecnológica

- **Angular 22, TypeScript y componentes standalone** organizan la interfaz por funcionalidades y mantienen los contratos de datos tipados. HttpClient consume la API; los guards e interceptores gestionan navegación autenticada y JWT.
- **Angular Material** proporciona componentes accesibles y responsive para el Back Office: navegación, tablas, formularios, selectores, diálogos y notificaciones.
- **NestJS** estructura la API por módulos, controladores, servicios y DTO, con inyección de dependencias y validación centralizada.
- **PostgreSQL y TypeORM** almacenan el dominio relacional con claves foráneas, restricciones y transacciones para contratos, pagos y garantías.
- **JWT y bcrypt** protegen la autenticación y los permisos por rol. **Swagger/OpenAPI** documenta la API y ExcelJS genera reportes XLSX.

## Arquitectura

```text
Proyecto Angular 22 + Material
          │ HTTP/JSON + JWT
          ▼
Proyecto NestJS (controladores, servicios, DTO, Swagger)
          │ TypeORM
          ▼
PostgreSQL
```

El catálogo público obtiene inmuebles desde el backend; no usa `localStorage` como persistencia principal. Son dos proyectos ejecutables por separado: inicia PostgreSQL, luego el backend y finalmente Angular. Ejecuta los comandos de npm desde la carpeta correspondiente a cada proyecto.
