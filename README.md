# Bitácora de control de mercancía

Aplicación full-stack para registrar recepciones de mercancía, consultar órdenes de compra y dar seguimiento al ingreso de las entradas en el ERP.

## Funcionalidades

### Frontend

- Inicio de sesión con mensaje de bienvenida y redirección automática.
- Barra de navegación con acceso a Dashboard, Entradas, Usuarios, Informes, Inventario y Catálogos, nombre de usuario y cierre de sesión.
- Administración de usuarios con tabla, registro, edición, activación/desactivación y eliminación de cuentas.
- Dashboard interactivo con métricas y gráficos de estado ERP, tendencias mensuales, proveedores, cantidades por producto y detalle de cada entrada; permite cruzar filtros de mes, proveedor y producto, y restablecerlos.
- Informes exportables a Excel para proveedores y productos; las entradas se pueden filtrar por fechas, proveedor, producto y estado ERP. Los inventarios se descargan por fecha o desde cada tarjeta, con rollos consolidados por producto y kilos.
- Página de Entradas con tabla, búsqueda, filtros por rango de fechas y estado ERP, y acciones para editar o eliminar registros.
- Catálogo unificado de productos, clasificados como materia prima, rollos, insumos adicionales o bolsas; las bolsas guardan nombre y unidades por paquete, y proveedores (NIT y razón social) se administran por separado.
- Búsqueda de proveedores por NIT o razón social al registrar y editar una entrada.
- Registro de recepciones con un proveedor seleccionado y múltiples productos, cada uno con cantidad positiva de hasta tres decimales.
- Edición de entradas desde una página dedicada; al guardar, confirma el cambio y vuelve a Entradas.
- Eliminación con confirmación antes de ejecutar la acción.
- Datos de cada entrada: fecha, proveedor, productos y cantidades, hora, orden de compra, estado ERP y observaciones. Al marcar una entrada como ingresada al ERP, se solicitan el consecutivo asignado y el número o referencia de las facturas.
- La migración de facturas completa `numeroFacturas` solo cuando encuentra referencias numéricas explícitas junto a la palabra “factura” en las observaciones y el campo aún está vacío; conserva las observaciones y deja intactos los casos ambiguos.
- Los informes Excel de entradas incluyen el consecutivo ERP y las referencias de factura; las entradas históricas sin esos datos se exportan con las columnas vacías.
- Mensajes de éxito, error y confirmación con SweetAlert2.
- Modo de prueba con datos de ejemplo persistidos en el almacenamiento local del navegador (`localStorage`).
- En modo de prueba, las contraseñas de usuarios se derivan con PBKDF2 antes de guardarse en `localStorage`.
- Interfaz adaptable a móviles basada en CSS Grid y utilidades de Tailwind CSS.

### Backend

- API REST desarrollada con NestJS, con prefijo `/api`.
- Inicio de sesión con generación de JWT.
- CRUD de usuarios con contraseñas protegidas mediante scrypt y respuestas que no exponen hashes.
- Endpoints de entradas para crear, listar, consultar, actualizar y eliminar registros.
- Endpoints para consultar y administrar los catálogos de proveedores y productos.
- Los rollos, insumos adicionales y bolsas usan el mismo catálogo de productos que las entradas; las cuatro categorías aparecen en Entradas y rollos, bolsas e insumos adicionales también están disponibles en Inventario.
- Las bolsas se cuentan en paquetes en una sección independiente del inventario; el sistema calcula las unidades a partir de la cantidad por paquete y conserva el conteo separado de rollos.
- Migración automática del esquema y los catálogos existentes al iniciar el backend; los nombres de rollos ambiguos se distinguen por ancho.
- La migración inicial elimina los inventarios y sus líneas existentes, que corresponden a datos de prueba.
- Endpoint de resumen para las métricas del dashboard.
- Validación de datos de entrada con DTOs y `class-validator`.
- Protección de las rutas de entradas y dashboard con autenticación JWT.
- Persistencia con TypeORM y MySQL.

## Tecnologías

| Área | Tecnologías |
| --- | --- |
| Frontend | Angular 18, TypeScript, Ionic 9, Tailwind CSS 3.4, RxJS, SweetAlert2, SheetJS (`xlsx`) |
| Backend | NestJS 12, TypeScript, Passport, JWT, `class-validator` |
| Base de datos | MySQL, TypeORM, `mysql2` |
| Comunicación | API REST sobre HTTP/JSON |

## Estructura del proyecto

```text
bitacora/
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── components/navbar/ # Navegación y sesión del usuario
│       │   ├── guards/            # Protección de rutas
│       │   ├── interceptors/
│       │   ├── models/
│       │   ├── pages/
│       │   │   ├── bitacora/       # Registro de una entrada con varios productos
│       │   │   ├── catalogs/       # Administración de proveedores y productos
│   │   │   ├── dashboard/      # Resumen analítico y gráficos
│   │   │   ├── entries/        # Filtros y tabla CRUD de entradas
│       │   │   ├── edit-entry/     # Edición de una entrada
│       │   │   ├── login/          # Inicio de sesión
│       │   │   ├── reports/        # Filtros y exportación de informes Excel
│       │   │   ├── user-form/      # Alta y edición de usuarios
│       │   │   └── users/          # Tabla de usuarios
│       │   └── services/           # API, autenticación y datos mock
│       └── environments/
├── backend/
│   └── src/
│       ├── auth/                   # Login, contraseñas y estrategia JWT
│       ├── dashboard/              # Métricas
│       ├── catalogs/               # Catálogos de proveedores y productos
│       ├── entries/                # Entradas con múltiples líneas de producto
│       └── users/                  # CRUD de usuarios
└── README.md
```

## Requisitos

- Node.js 22.22.3+, 24.15.0+ o 26+, y npm. Las versiones compatibles están declaradas en `backend/package.json`.
- Para ejecutar el backend con persistencia, una instancia de MySQL.

## Ejecutar el frontend en modo de prueba

El entorno de desarrollo tiene `useMockData: true`. En este modo, el login y los CRUD de entradas y usuarios usan datos locales y no requieren que el backend o MySQL estén activos.

Credenciales de prueba:

- Usuario: `admin`
- Contraseña: `123456`

Desde una terminal:

```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

Los cambios de las entradas, usuarios y catálogos mock se guardan en `localStorage` con las claves `bitacora.mock.entries`, `bitacora.mock.users`, `bitacora.mock.suppliers` y `bitacora.mock.products`. Para volver a cargar los datos de muestra, elimina la clave correspondiente desde las herramientas de desarrollo del navegador y recarga la página.

## Ejecutar el backend con MySQL

1. Crea una base de datos llamada `bitacora` en MySQL.
2. Desde una terminal, instala las dependencias y copia el archivo de entorno de ejemplo:

```bash
cd backend
npm install
copy .env.example .env
```

3. Ajusta las credenciales de base de datos y el secreto JWT en `backend/.env`.
4. Inicia el servidor:

```bash
npm run start:dev
```

La API se ejecuta en `http://localhost:3000/api`.

Variables esperadas en `backend/.env`:

```env
PORT=3000
JWT_SECRET=bitacora-secret
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=root
DB_NAME=bitacora
DB_SYNCHRONIZE=true
```

> `DB_SYNCHRONIZE=true` permite a TypeORM sincronizar el esquema automáticamente durante el desarrollo. Para producción, se recomienda usar migraciones y desactivar la sincronización automática.

La migración `UnifiedProductCatalogSchema` se ejecuta automáticamente, incluso con `DB_SYNCHRONIZE=false`. En el primer inicio con esta versión elimina los inventarios existentes y sus líneas (datos de prueba). Luego, los catálogos antiguos de rollos e insumos se copian al catálogo unificado. Si hay nombres de rollos ambiguos, se agrega el ancho al nombre para distinguirlos y se dejan separados de la materia prima coincidente. Conserva una copia de seguridad de la base de datos antes del primer inicio con esta versión.

La migración `AddBagsCategory` reclasifica como bolsas los productos actuales de categoría rollo cuyo nombre contiene “bolsa”, asigna 10 unidades por paquete y traslada sus conteos históricos a líneas de bolsas, incluyendo el peso anterior solo como referencia. Las bolsas nuevas se administran desde Catálogos; en Inventario se registra la cantidad de paquetes.

La migración `AddErpEntryDetails` agrega de forma aditiva columnas anulables para el consecutivo ERP y las referencias de facturas. No actualiza ni completa registros existentes; los datos históricos permanecen sin cambios y se muestran vacíos en las nuevas columnas del Excel.

Si la tabla de usuarios está vacía, el backend crea una cuenta inicial: `admin` / `123456`. Las contraseñas de cuentas nuevas se almacenan derivadas con scrypt; el hash no forma parte de las respuestas de la API.

## Usar el frontend con la API real

Para que el frontend use el backend, establece `useMockData: false` en el entorno que vayas a ejecutar y configura `apiUrl` para que apunte al servidor, por ejemplo `http://localhost:3000/api`. La configuración de producción tiene el modo mock desactivado; reemplaza la URL de ejemplo por la dirección real de tu API antes de desplegar.

## Rutas del frontend

| Ruta | Pantalla |
| --- | --- |
| `/login` | Inicio de sesión |
| `/dashboard` | Resumen analítico y gráficos |
| `/entradas` | Búsqueda, filtros y gestión de entradas |
| `/usuarios` | Lista y gestión de usuarios |
| `/usuarios/nuevo` | Registro de usuario |
| `/usuarios/editar/:id` | Edición de usuario |
| `/informes` | Informes Excel de proveedores, productos, entradas e inventarios |
| `/catalogos` | Administración de proveedores y productos |
| `/bitacora` | Registro de una nueva entrada |
| `/editar/:id` | Edición de una entrada existente |

## Endpoints principales

Las rutas protegidas requieren el token JWT en el encabezado `Authorization: Bearer <token>`.

| Método | Endpoint | Acción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Iniciar sesión y obtener JWT |
| `GET` | `/api/users` | Listar usuarios |
| `GET` | `/api/users/:id` | Consultar un usuario |
| `POST` | `/api/users` | Registrar un usuario |
| `PATCH` | `/api/users/:id` | Actualizar un usuario |
| `DELETE` | `/api/users/:id` | Eliminar un usuario |
| `GET` | `/api/dashboard` | Obtener las métricas del mes |
| `GET` | `/api/entries` | Listar entradas |
| `GET` | `/api/entries/:id` | Consultar una entrada |
| `POST` | `/api/entries` | Registrar una entrada |
| `PATCH` | `/api/entries/:id` | Actualizar una entrada |
| `DELETE` | `/api/entries/:id` | Eliminar una entrada |
| `GET` | `/api/entries/verify-po/:ordenCompra` | Consultar una orden de compra |
| `GET` | `/api/catalogs/suppliers` | Listar proveedores |
| `POST` | `/api/catalogs/suppliers` | Crear proveedor con NIT y razón social |
| `PATCH` | `/api/catalogs/suppliers/:id` | Editar o activar/desactivar proveedor |
| `GET` | `/api/catalogs/products` | Listar productos |
| `POST` | `/api/catalogs/products` | Crear producto |
| `PATCH` | `/api/catalogs/products/:id` | Editar o activar/desactivar producto |
