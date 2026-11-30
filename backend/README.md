# Backend de InmoGestión 360

API REST JSON con NestJS, TypeORM y PostgreSQL. Este directorio es un proyecto independiente del frontend. Configura el origen permitido en `CORS_ORIGIN`; la URL del API en Angular está en `inmobiliaria\src\environments\environment.ts`.

## Requisitos

- Node.js 20 o superior y npm.
- PostgreSQL 15+ (pgAdmin es opcional; también puede ejecutar el script con `psql`).

## Instalación y ejecución

Desde esta carpeta:

```powershell
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Antes de arrancar, crea la base `inmogestion360` en PostgreSQL, ejecuta `database\inmogestion360.sql` con pgAdmin y ajusta `.env` a las credenciales de tu equipo. Para iniciar una vez usa `npm start`; durante el desarrollo, con reinicio automático, usa:

```powershell
npm run start:dev
```

La API queda en `http://localhost:3000/api`; la interfaz Swagger/OpenAPI, en `http://localhost:3000/api/docs`. El esquema OpenAPI JSON se sirve en `http://localhost:3000/api/docs-json`; puedes guardarlo desde el navegador o importarlo directamente en Postman.
Para compilar y ejecutar en producción: `npm run build` y `npm run start:prod`.
No se sincroniza el esquema automáticamente: `synchronize` está desactivado; aplique el SQL o una migración revisada antes de iniciar la API.

### Configuración

Copie `.env.example` como `.env` y ajuste PostgreSQL, puerto, origen CORS, carpeta de cargas y tamaño máximo. Cree la base de datos y el usuario PostgreSQL indicados en el `.env` o cambie esos valores por una cuenta local existente; el script SQL necesita permiso para habilitar `btree_gist`. Los valores incluidos son ficticios y solo sirven como ejemplo local. Cambie `JWT_SECRET` por un secreto aleatorio robusto fuera del entorno de desarrollo; nunca reutilice ni publique credenciales reales. `.env` y las imágenes subidas están excluidos de Git.

El SQL crea el esquema y datos ficticios. El usuario de demostración es `admin@inmo.test` / `password`; también existen `agente1@inmo.test`, `agente2@inmo.test` y `cliente1@inmo.test` a `cliente3@inmo.test`, todos con la misma contraseña local `password`. No usar estos datos en producción.

El script incluye al menos 25 inmuebles, 10 propietarios, 5 oficinas, 15 arrendatarios, 20 contratos, 60 pagos, 20 visitas y 6 usuarios. Incluye Machala y otras ciudades de Ecuador.

## Contrato de API

- Base URL: `http://localhost:3000/api`.
- Autenticación: `POST /auth/login` con `{ "email": "...", "password": "..." }` responde `{ "accessToken": "...", "user": { ... } }`. Enviar `Authorization: Bearer <accessToken>`. `GET /auth/profile` devuelve el perfil autenticado.
- Catálogo público: `GET /catalogo/inmuebles` y `GET /catalogo/inmuebles/:id`; admite búsqueda, ciudad, cantón, zona, tipo, modalidad, disponibilidad, precios, superficie y paginación. Cada inmueble incluye oficina responsable y dato de custodia de llaves.
- CRUD para `/inmuebles`, `/propietarios`, `/oficinas`, `/arrendatarios`, `/contratos`, `/pagos`, `/garantias`, `/visitas` y `/usuarios`: `GET` colección, `GET /:id`, `POST`, `PATCH /:id`, `DELETE /:id`.
- Las colecciones responden `{ "items": [], "total": 0, "page": 1, "limit": 20 }`. Parámetros comunes: `page`, `limit` (máximo 100), `search`, `sortBy`, `sortOrder=ASC|DESC`, `ciudad`, `tipo`, `estado`, `modalidad`, `oficinaId`, `arrendatarioId`, `contratoId`, `precioMin`, `precioMax`, `desde`, `hasta`.
- Acciones: `POST /pagos/:id/abonos`, `POST /garantias/:id/movimientos`, `GET /garantias/:id/movimientos`, `POST /uploads/images` (multipart field `file`) y `DELETE /uploads/images/:filename`.
- Imágenes: cargar con `POST /uploads/images`; asociar al inmueble con `POST /inmuebles/:id/imagenes` (`{ "url": "/uploads/...", "principal": true }`); retirar de galería y disco con `DELETE /inmuebles/:id/imagenes/:filename`.
- Consultas: `GET /dashboard`; reportes en `/reportes/casas-disponibles`, `/inmuebles-alquilados`, `/contratos-proximos`, `/arrendatarios-mora`, `/ingresos`, `/historial-inmueble/:inmuebleId`, `/oficinas-contratos`, `/pagos-pendientes`, `/estado-cuenta`, `/ocupacion` y `/garantias-pendientes`. `GET /reportes/exportar` admite contratos, pagos, ingresos, casas, alquilados, vencimientos, mora, historial, oficinas, pendientes, ocupación, garantías y estado de cuenta en CSV o XLSX.

## Seguridad y reglas principales

Roles `admin`, `agente` y `arrendatario` se validan en el servidor. Administradores gestionan todos los recursos. Agentes gestionan inmuebles, arrendatarios, contratos, visitas e imágenes, y tienen lectura de propietarios, oficinas y pagos; solo administradores registran abonos, administran garantías, pagos y usuarios. Arrendatarios consultan sus propios contratos y pagos. Contraseñas con bcrypt; JWT firmado y expirado. DTO global con whitelist, rechazo de propiedades no declaradas y conversión/validación de tipos. Swagger documenta el bearer token.

Los contratos validan canon y fechas, impiden períodos ocupados/superpuestos y actualizan el estado del inmueble al activar/finalizar/cancelar. Su canon es una copia independiente del precio publicado. Los pagos son obligaciones mensuales únicas por contrato/período; `POST /pagos/:id/abonos` bloquea saldo durante la transacción y rechaza valores que lo exceden, guardando cada abono. Una garantía mantiene movimientos justificados de descuento/devolución y saldo calculado. Los contratos con pagos o garantías no se eliminan físicamente. PostgreSQL aplica claves foráneas, checks, unicidad y exclusión GiST para fechas activas. La carga acepta JPG, PNG y WebP con límite configurable.

## Integración y pruebas

El proyecto Angular consume este API con HttpClient e interceptor JWT. Su Back Office realiza CRUD, consultas, reportes, pagos parciales, movimientos de garantía y carga de imágenes. El portal del arrendatario usa endpoints filtrados por el usuario autenticado; no acepta un ID de arrendatario enviado por el cliente para limitar sus datos.

```powershell
npm run build
npm test
```
