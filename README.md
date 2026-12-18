# 🛒 EliasCms — Una base para muchas tiendas 🐧

![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![Estado: En desarrollo](https://img.shields.io/badge/Estado-En%20desarrollo-yellow)

> **Un mismo punto de partida, una tienda propia para cada cliente.** 🐣

## 🚀 La idea

EliasCms es una base de e-commerce hecha con Laravel. Cuando llegue un cliente que necesite una tienda web, podemos partir de este repo y adaptar una copia a su negocio.

- 🏪 **Una tienda por cliente.** Cada instancia tiene su propio dominio, configuración, base de datos y despliegue.
- 🎨 **A la medida del negocio.** La marca, el catálogo, la moneda y las reglas de pago y envío se definen para cada tienda.
- 🛠️ **Las mejoras comunes vuelven a la base.** Podemos aplicar esas mejoras a las tiendas que las necesiten y mantener los cambios específicos en la copia de cada cliente.

---

## 🗂️ Estructura

| Carpeta | Qué contiene |
| --- | --- |
| `backend/` | Laravel, panel administrativo, API, migraciones y pruebas. |
| `frontend/` | Tienda en Astro con catálogo, carrito, cuenta y pedidos. |

## 🧰 ¿Qué trae la base?

- 🔐 **Panel protegido.** Solo las cuentas administradoras pueden acceder a `/cms` y gestionar el catálogo y las cuentas de clientes.
- 🔑 **API con Sanctum.** `POST /api/login` emite un token Bearer y `POST /api/logout` revoca el token de la solicitud.
- 📦 **Catálogo JSON.** `GET /api/products` y `GET /api/categories` ofrecen consultas paginadas y detalle por ID. El catálogo público solo muestra productos activos.
- 🛒 **Pedidos e inventario.** Cada ítem está asociado a un producto. Los pedidos usan estados compartidos con el panel y repetir una cancelación no vuelve a devolver existencias.

## 🗺️ Roadmap del Tuxito 🐧

- [x] Proteger el panel y definir permisos de administrador y cliente.
- [x] Corregir las migraciones para instalar desde cero.
- [x] Completar la autenticación con Sanctum y las consultas JSON de productos y categorías.
- [x] Completar y probar el flujo de pedidos y sus cambios de inventario.

## 🐳 Levantar ambos proyectos con Podman

Con Podman y un proveedor de Compose instalado, corre desde la raíz del monorepo:

```bash
podman compose up -d
```

- **Tienda Astro** en `http://localhost:4321`.
- **Laravel** en `http://localhost:8000`. La API usa `/api` y el panel está en `/cms`.

Laravel aplica las migraciones al arrancar. La base SQLite local y la clave de aplicación se conservan en el volumen `local-data`. El catálogo empieza vacío. Para habilitar una cuenta local que ya registraste, corre `podman compose exec backend php artisan cms:promote-admin tu-correo@ejemplo.com`.

Si cambias el código, vuelve a compilar las imágenes con `podman compose up -d --build`. Para detener los servicios conservando la base, usa `podman compose down`.

## 🐣 Levantar la tienda

1. En `backend/`, con las dependencias y el entorno local configurados, corre `php artisan migrate` y `php artisan serve --host=127.0.0.1`.
2. En `frontend/`, corre `pnpm install`. Copia `.env.example` a `.env` si necesitas cambiar `PUBLIC_API_URL`.
3. En `frontend/`, corre `pnpm dev --background`. Usa la URL indicada por Astro. Para compilar el sitio estático, corre `pnpm build`.

`PUBLIC_API_URL` debe apuntar a la URL de Laravel con el sufijo `/api`. Por omisión usa `http://127.0.0.1:8000/api`. Para desplegar, define esa variable antes de compilar el frontend. El navegador consulta la API directamente, así que Laravel debe permitir el origen de la tienda si frontend y backend usan dominios distintos.

### 🎨 Personalizar una tienda

Elige un tema y copia su configuración completa desde [`PLANTILLAS.md`](PLANTILLAS.md).

Edita [`frontend/src/store.config.ts`](frontend/src/store.config.ts) para cambiar el nombre, textos, moneda, colores y fuentes. En `products.layout` usa `grid` o `list`. También puedes cambiar el recorte de las fotos y mostrar u ocultar la descripción de las fichas. Los estilos viven en [`frontend/src/styles/store.css`](frontend/src/styles/store.css).

El carrito se conserva en el navegador y el cierre de compra registra un pedido pendiente en Laravel. El flujo actual no cobra en línea. Configura la moneda para que coincida con los precios del catálogo de esa instancia.

## 🔐 Acceso del dueño al catálogo

El registro público crea cuentas de cliente. Laravel comprueba el formato del correo y que no esté registrado. El flujo actual no verifica la existencia del buzón. Para un administrador, crea primero la cuenta y ejecuta desde `backend/`:

```bash
php artisan cms:promote-admin tu-correo@ejemplo.com
```

Ejecuta el comando con la conexión de la tienda que quieres administrar. Después entra por `/login` en Laravel y abre `/cms`. El formulario permite agregar productos y editar categoría, descripción, precio, stock, foto y visibilidad. Desmarca **Visible en la tienda** para retirar un producto del catálogo público mientras conservas su registro.

### 📋 Pedidos, promociones e inventario

En `/cms`, abre **Pedidos, promociones e inventario**. Busca pedidos por número, cliente o correo. Desde el detalle puedes ver los ítems y avanzar por los estados permitidos. Cancelar devuelve el stock de los ítems restantes.

Crea cupones porcentuales en **Promociones**. Puedes definir fechas de inicio y fin en la zona horaria que indica el panel. El comprador introduce el código al confirmar el pedido. Laravel valida la vigencia y calcula el descuento sobre el subtotal.

**Inventario** muestra productos activos con cinco unidades o menos y los últimos 50 movimientos. El historial empieza al instalar la migración y registra altas, ajustes, compras, artículos retirados y cancelaciones.

## 🔌 Rutas de la API

Las peticiones usan `Accept: application/json` y, si llevan cuerpo JSON, `Content-Type: application/json`. Las rutas protegidas usan `Authorization: Bearer <token>`. Los listados de catálogo usan `?page=N` y devuelven los registros en `data`.

| Método | Ruta | Acceso | Qué hace |
| --- | --- | --- | --- |
| POST | `/api/register` | Público | Crea una cuenta con `name`, `email`, `password` y `password_confirmation`. |
| POST | `/api/login` | Público | Recibe `email` y `password`, y `code` si hay doble factor. Devuelve un token Bearer. `device_name` es opcional. |
| GET | `/api/user` | Cuenta | Devuelve el perfil autenticado. |
| POST | `/api/logout` | Cuenta | Revoca el token actual y devuelve `204`. |
| GET | `/api/categories` | Público | Lista categorías con paginación. |
| GET | `/api/categories/{category}` | Público | Consulta una categoría por ID. |
| POST | `/api/categories` | Admin | Crea una categoría con `name`. |
| PUT | `/api/categories/{category}` | Admin | Actualiza el nombre de la categoría. |
| DELETE | `/api/categories/{category}` | Admin | Elimina la categoría. |
| GET | `/api/products` | Público | Lista productos activos con paginación e incluye su categoría. |
| GET | `/api/products/{product}` | Público | Consulta un producto activo por ID. |
| POST | `/api/products` | Admin | Crea un producto con `name`, `price` y `stock`. |
| PUT | `/api/products/{product}` | Admin | Actualiza producto, precio, stock y otros campos de la ficha. |
| DELETE | `/api/products/{product}` | Admin | Elimina el producto. |
| GET | `/api/orders` | Cuenta | Lista los pedidos propios con sus ítems y productos. |
| POST | `/api/orders` | Cuenta | Crea un pedido con `shipping_address` e `items` con `product_id` y `quantity`. Acepta `coupon_code` opcional. |
| GET | `/api/orders/{order}` | Dueño | Devuelve el pedido y sus ítems. |
| PUT | `/api/orders/{order}` | Admin | Cambia el `status` según las transiciones permitidas. |
| GET | `/api/orders/{order}/items` | Dueño | Lista los ítems del pedido. |
| GET | `/api/order-items/{orderItem}` | Dueño | Consulta un ítem y su producto. |
| DELETE | `/api/order-items/{orderItem}` | Dueño | Quita un ítem de un pedido pendiente y devuelve su stock. |

Las escrituras administrativas de catálogo todavía devuelven redirecciones. La gestión de clientes está en el panel web de Laravel bajo `/cms`.

---

## 🗄️ Migraciones

Desde `backend/`, con las dependencias de PHP instaladas y la conexión de desarrollo configurada en `.env`:

```bash
php artisan migrate
php artisan migrate:status
```

Para habilitar el panel para una cuenta existente:

```bash
php artisan cms:promote-admin tu-correo@ejemplo.com
```

## 🧪 Pruebas

La suite usa SQLite en memoria según `phpunit.xml`. Habilita la extensión `pdo_sqlite` de PHP y ejecuta desde `backend/`:

```bash
APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL='' php artisan test
```

La última validación aplicó las 17 migraciones desde cero en SQLite y completó 47 pruebas con 195 aserciones.
